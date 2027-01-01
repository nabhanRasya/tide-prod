import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  GroqKeyPool,
  parseGroqDurationMs,
  parseGroqKeysJson,
  resolveSafeKeysFilePath,
} from './groqKeyPool';

test('parse durations and reject path traversal outside root', () => {
  assert.equal(parseGroqDurationMs('2.5s'), 2500);
  assert.equal(parseGroqDurationMs('1m30s'), 90_000);
  assert.equal(parseGroqDurationMs('250ms'), 250);
  assert.equal(resolveSafeKeysFilePath('/repo/app', '../secret.json'), null);
  assert.equal(resolveSafeKeysFilePath('/repo/app', '/etc/passwd'), null);
  assert.equal(resolveSafeKeysFilePath('/repo/app', 'groq-keys.json'), '/repo/app/groq-keys.json');
});

test('loads keys from JSON file and skips disabled or placeholder entries', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tide-keys-'));
  try {
    const file = path.join(dir, 'groq-keys.json');
    fs.writeFileSync(
      file,
      JSON.stringify({
        keys: [
          {label: 'utama', key: 'gsk_valid_primary_key_111111', enabled: true},
          {label: 'cadangan', key: 'gsk_valid_backup_key_222222', enabled: true},
          {label: 'mati', key: 'gsk_disabled_key_333333333', enabled: false},
          {label: 'placeholder', key: 'GANTI_DENGAN_GROQ_API_KEY_1', enabled: true},
        ],
      }),
    );

    const parsed = parseGroqKeysJson(JSON.parse(fs.readFileSync(file, 'utf-8')));
    assert.deepEqual(
      parsed.map((k) => k.label),
      ['utama', 'cadangan'],
    );

    const pool = new GroqKeyPool({rootDir: dir, env: {}});
    const summary = pool.getSummary();
    assert.equal(summary.totalKeys, 2);
    assert.equal(summary.healthyKeys, 2);
    assert.equal(summary.activeFile, 'groq-keys.json');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('fails over on 429 and prefers the recovered fullest key afterwards', async () => {
  let now = 1_000_000;
  const pool = new GroqKeyPool({
    now: () => now,
    staticKeys: [
      {label: 'k1', key: 'gsk_first_key_alpha_111111'},
      {label: 'k2', key: 'gsk_second_key_beta_222222'},
      {label: 'k3', key: 'gsk_third_key_gamma_333333'},
    ],
  });

  // 1st call: k1 returns 429 (reset in 10s), automatically rotates to k2 which is almost empty (2/100)
  const used1: string[] = [];
  const out1 = await pool.run(async (apiKey, label) => {
    used1.push(label);
    if (label === 'k1') {
      return {
        response: new Response('rate limit reached', {
          status: 429,
          headers: {
            'retry-after': '10',
            'x-ratelimit-limit-requests': '100',
            'x-ratelimit-remaining-requests': '0',
            'x-ratelimit-reset-requests': '10s',
          },
        }),
        parse: async () => apiKey,
      };
    }
    return {
      response: Response.json(
        {ok: true},
        {
          headers: {
            'x-ratelimit-limit-requests': '100',
            'x-ratelimit-remaining-requests': '10',
            'x-ratelimit-reset-requests': '60s',
          },
        },
      ),
      parse: async () => label,
    };
  });
  assert.deepEqual(used1, ['k1', 'k2']);
  assert.equal(out1, 'k2');

  // 2nd call immediately: k1 cooling down, k2 at 10%, k3 is unknown/full (100%) -> should pick k3
  const orderBeforeRecovery = pool.getOrderedCandidates(now).map((s) => s.entry.label);
  assert.equal(orderBeforeRecovery[0], 'k3');

  // Simulate k3 also dropping to 40%
  pool.recordSuccess('gsk_third_key_gamma_333333', {
    'x-ratelimit-limit-requests': '100',
    'x-ratelimit-remaining-requests': '40',
    'x-ratelimit-reset-requests': '60s',
  }, now);

  // Advance clock 11s: k1 has recovered (100/100), k3 is 40%, k2 is 10% -> must pick k1!
  now += 11_000;
  const orderAfterRecovery = pool.getOrderedCandidates(now).map((s) => s.entry.label);
  assert.deepEqual(orderAfterRecovery, ['k1', 'k3', 'k2']);
  const summary = pool.getSummary(now);
  assert.equal(summary.healthyKeys, 3);
  assert.equal(summary.coolingDownKeys, 0);
});

test('rotates past invalid 401 key without retrying it immediately', async () => {
  const now = 2_000_000;
  const pool = new GroqKeyPool({
    now: () => now,
    staticKeys: [
      {label: 'rusak', key: 'gsk_broken_key_000000000'},
      {label: 'sehat', key: 'gsk_healthy_key_11111111'},
    ],
  });

  const tried: string[] = [];
  const res = await pool.run(async (_key, label) => {
    tried.push(label);
    if (label === 'rusak') {
      return {response: new Response('invalid api key', {status: 401}), parse: async () => ''};
    }
    return {response: Response.json({ok: true}), parse: async () => label};
  });

  assert.deepEqual(tried, ['rusak', 'sehat']);
  assert.equal(res, 'sehat');
  assert.equal(pool.getSummary(now).authFailedKeys, 1);
  assert.equal(pool.getOrderedCandidates(now)[0].entry.label, 'sehat');
});
