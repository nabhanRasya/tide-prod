import assert from 'node:assert/strict';
import test from 'node:test';
import {parseInlineMarkdown, parseMarkdownBlocks, sanitizeMarkdownUrl} from './markdown';

test('parseInlineMarkdown handles bold, italic, bold+italic, strike, code, and safe links', () => {
  const nodes = parseInlineMarkdown(
    'Halo **penting**, *lembut*, ***sangat***, ~~batal~~, `500 ml`, [sumber](https://example.com/a) dan [bahaya](javascript:alert(1)).',
  );
  assert.ok(nodes.some((n) => n.type === 'strong' && n.children[0]?.type === 'text' && n.children[0].value === 'penting'));
  assert.ok(nodes.some((n) => n.type === 'em' && n.children[0]?.type === 'text' && n.children[0].value === 'lembut'));
  assert.ok(nodes.some((n) => n.type === 'strong' && n.children[0]?.type === 'em'));
  assert.ok(nodes.some((n) => n.type === 'strike'));
  assert.ok(nodes.some((n) => n.type === 'code' && n.value === '500 ml'));
  assert.ok(nodes.some((n) => n.type === 'link' && n.href === 'https://example.com/a'));
  assert.ok(!nodes.some((n) => n.type === 'link' && n.href.startsWith('javascript:')));
});

test('parseInlineMarkdown keeps snake_case and unclosed markers safe without crashing', () => {
  const nodes = parseInlineMarkdown('nama_variabel dan **belum tutup');
  assert.equal(nodes.length, 1);
  assert.equal(nodes[0].type, 'text');
  assert.equal(nodes[0].value, 'nama_variabel dan **belum tutup');
});

test('parseMarkdownBlocks parses headings, lists, blockquotes, code blocks, hr, and tables', () => {
  const md = [
    '## Tips Meredakan Kram',
    '',
    'Coba langkah **sederhana** ini:',
    '- Kompres hangat 15 menit',
    '- Minum air hangat',
    '',
    '1. Istirahat cukup',
    '2. Peregangan ringan',
    '',
    '> Segera ke dokter bila nyeri sangat berat.',
    '',
    '---',
    '',
    '| Waktu | Saran |',
    '| --- | --- |',
    '| Pagi | Air hangat |',
    '',
    '```txt',
    'catatan 1',
    '```',
  ].join('\n');

  const blocks = parseMarkdownBlocks(md);
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['heading', 'paragraph', 'ul', 'ol', 'blockquote', 'hr', 'table', 'codeblock'],
  );
  const tbl = blocks[6];
  assert.equal(tbl.type, 'table');
  assert.equal(tbl.headers.length, 2);
  assert.equal(tbl.rows.length, 1);
});

test('sanitizeMarkdownUrl only allows http and https URLs', () => {
  assert.equal(sanitizeMarkdownUrl('https://who.int/info'), 'https://who.int/info');
  assert.equal(sanitizeMarkdownUrl('http://example.com'), 'http://example.com/');
  assert.equal(sanitizeMarkdownUrl('javascript:void(0)'), null);
  assert.equal(sanitizeMarkdownUrl('data:text/html,hi'), null);
});
