import test from 'node:test';
import assert from 'node:assert/strict';
import {buildAbsoluteAssetUrl, buildRobotsTxt, buildSitemapXml, resolveCanonicalUrl} from './seo';

test('resolveCanonicalUrl strips query, hash, and duplicate trailing slashes', () => {
  assert.equal(resolveCanonicalUrl('https://tideapp.id/', '/?view=landing#faq'), 'https://tideapp.id/');
  assert.equal(resolveCanonicalUrl('https://tideapp.id', '/privasi.html/'), 'https://tideapp.id/privasi.html');
  assert.equal(resolveCanonicalUrl('https://tideapp.id', 'ketentuan.html'), 'https://tideapp.id/ketentuan.html');
});

test('buildAbsoluteAssetUrl prefixes relative paths with origin and keeps absolute URLs', () => {
  assert.equal(buildAbsoluteAssetUrl('https://tideapp.id/', '/og-tide.jpg'), 'https://tideapp.id/og-tide.jpg');
  assert.equal(
    buildAbsoluteAssetUrl('https://tideapp.id', 'https://cdn.example.com/card.jpg'),
    'https://cdn.example.com/card.jpg',
  );
});

test('buildRobotsTxt disallows api and references absolute sitemap URL', () => {
  const txt = buildRobotsTxt('https://tideapp.id');
  assert.ok(txt.includes('Allow: /'));
  assert.ok(txt.includes('Disallow: /api/'));
  assert.ok(txt.includes('Sitemap: https://tideapp.id/sitemap.xml'));
});

test('buildSitemapXml emits valid URL entries with lastmod and hreflang', () => {
  const xml = buildSitemapXml('https://tideapp.id', '2026-12-30');
  assert.ok(xml.includes('<loc>https://tideapp.id/</loc>'));
  assert.ok(xml.includes('<loc>https://tideapp.id/privasi.html</loc>'));
  assert.ok(xml.includes('<loc>https://tideapp.id/ketentuan.html</loc>'));
  assert.ok(xml.includes('<lastmod>2026-12-30</lastmod>'));
  assert.ok(xml.includes('hreflang="id"'));
});
