// Menjaga design system: token sinkron dan tidak ada ukuran/font di luar skala.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { outputs } from './gen-tokens.mjs';

const root = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const walk = (d) => readdirSync(new URL(d + '/', root), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const sources = [...walk('src'), ...walk('tide/src'), 'tide/App.js'].filter((f) => /\.(tsx|ts|js)$/.test(f));

test('file token sesuai design/tokens.json', () => {
  for (const [file, content] of Object.entries(outputs)) assert.equal(read(file), content, `${file}: jalankan npm run design:gen`);
});

test('tidak ada ukuran teks atau font di luar design system', () => {
  const banned = /text-\[[0-9.]+(px|rem)\]|Manrope|Urbanist/;
  // Tulisan logo dikecualikan: tetap memakai font dan ukuran aslinya.
  const logo = /font-logo|Urbanist_800ExtraBold|hanya untuk tulisan logo/;
  const bad = sources.filter((f) => read(f).split('\n').some((line) => banned.test(line) && !logo.test(line)));
  assert.deepEqual(bad, []);
});
