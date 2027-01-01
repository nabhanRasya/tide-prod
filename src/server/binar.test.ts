import assert from 'node:assert/strict';
import test from 'node:test';
import {GroqKeyPool} from './groqKeyPool';
import {isImageDataUrl, parseReading, readImage, visionTargets} from './medicalVision';
import {openSearch, parseMedlinePlus} from './openSearch';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const groq = {apiKey: 'k', baseUrl: 'https://groq.test/v1'};

test('hanya data URL gambar yang diterima', () => {
  assert.ok(isImageDataUrl(PNG));
  assert.ok(!isImageDataUrl('https://contoh.com/a.png'));
  assert.ok(!isImageDataUrl('data:image/svg+xml;base64,AAAA'));
  assert.ok(!isImageDataUrl(`data:image/png;base64,${'A'.repeat(3_100_000)}`));
});

test('vision memakai Groq qwen/qwen3.8-27b dan failover API key saat 429', async () => {
  const targets = visionTargets({}, groq);
  assert.deepEqual(targets.map((t) => t.model), ['qwen/qwen3.8-27b']);
  assert.deepEqual(targets[0].extra, {reasoning_effort: 'none'});

  const pool = new GroqKeyPool({
    staticKeys: [
      {label: 'k1', key: 'gsk_vision_first_key_11111'},
      {label: 'k2', key: 'gsk_vision_second_key_22222'},
    ],
  });
  const usedAuth: string[] = [];
  const reading = await readImage(
    targets,
    PNG,
    'ini apa?',
    (async (_url: any, init?: RequestInit) => {
      const auth = String((init?.headers as Record<string, string>)?.Authorization || '');
      usedAuth.push(auth);
      if (usedAuth.length === 1) {
        return new Response('rate limit', {status: 429, headers: {'retry-after': '15'}});
      }
      return Response.json({
        choices: [{message: {content: '{"deskripsi":"Strip obat","kata_kunci":"ibuprofen","medis":true,"darurat":false}'}}],
      });
    }) as typeof fetch,
    {groqPool: pool},
  );
  assert.equal(reading.description, 'Strip obat');
  assert.equal(reading.searchQuery, 'ibuprofen');
  assert.equal(usedAuth.length, 2);
  assert.notEqual(usedAuth[0], usedAuth[1]);
});

test('jawaban non-JSON dan blok berpikir tetap terbaca', () => {
  assert.equal(parseReading('<think>hmm</think>Terlihat pembalut.')?.description, 'Terlihat pembalut.');
  assert.equal(parseReading('<think>belum selesai'), null);
});

test('MedlinePlus diurai dan pencarian tahan bila satu sumber gagal', async () => {
  const xml = '<list><document rank="0" url="https://medlineplus.gov/periodpain.html"><content name="title">&lt;span class="qt0"&gt;Period&lt;/span&gt; Pain</content><content name="FullSummary">&lt;p&gt;Cramps are common.&lt;/p&gt;</content></document></list>';
  assert.deepEqual(parseMedlinePlus(xml)[0], {
    title: 'Period Pain',
    url: 'https://medlineplus.gov/periodpain.html',
    domain: 'medlineplus.gov',
    snippet: 'Cramps are common.',
  });
  const results = await openSearch('nyeri haid', 'period pain', (async (url: any) => {
    if (String(url).includes('wikipedia')) throw new Error('mati');
    return new Response(xml);
  }) as typeof fetch);
  assert.equal(results.length, 1);
});
