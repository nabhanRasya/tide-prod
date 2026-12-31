export interface SeoPayload {
  title: string;
  description: string;
  lang: 'id' | 'en';
  canonicalPath?: string;
  ogImage?: string;
  robots?: string;
}

/**
 * Strips trailing slashes except root and normalizes a canonical URL from origin + pathname.
 */
export function resolveCanonicalUrl(origin: string, pathname = '/'): string {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  const rawPath = (pathname || '/').split('?')[0].split('#')[0].trim();
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const finalPath = normalizedPath.length > 1 ? normalizedPath.replace(/\/+$/, '') : '/';
  return cleanOrigin ? `${cleanOrigin}${finalPath}` : finalPath;
}

/**
 * Resolves a relative asset path (e.g. `/og-tide.jpg`) into an absolute URL when origin is known.
 */
export function buildAbsoluteAssetUrl(origin: string, assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return cleanOrigin ? `${cleanOrigin}${normalized}` : normalized;
}

/**
 * Generates robots.txt allowing public pages and pointing crawlers to sitemap.xml.
 */
export function buildRobotsTxt(origin: string): string {
  const sitemapUrl = resolveCanonicalUrl(origin, '/sitemap.xml');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Allow: /privasi.html',
    'Allow: /ketentuan.html',
    'Disallow: /api/',
    '',
  ];
  if (/^https?:\/\//i.test(sitemapUrl)) {
    lines.push(`Sitemap: ${sitemapUrl}`);
  }
  return `${lines.join('\n')}\n`;
}

/**
 * Generates sitemap.xml with clean priority, lastmod, and Indonesian/English hreflang hints.
 */
export function buildSitemapXml(origin: string, lastmod = new Date().toISOString().slice(0, 10)): string {
  const safeLastmod = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : '2026-12-30';
  const home = resolveCanonicalUrl(origin, '/');
  const privacy = resolveCanonicalUrl(origin, '/privasi.html');
  const terms = resolveCanonicalUrl(origin, '/ketentuan.html');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    '  <url>',
    `    <loc>${home}</loc>`,
    `    <lastmod>${safeLastmod}</lastmod>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    `    <xhtml:link rel="alternate" hreflang="id" href="${home}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${home}" />`,
    '  </url>',
    '  <url>',
    `    <loc>${privacy}</loc>`,
    `    <lastmod>${safeLastmod}</lastmod>`,
    '    <changefreq>monthly</changefreq>',
    '    <priority>0.5</priority>',
    '  </url>',
    '  <url>',
    `    <loc>${terms}</loc>`,
    `    <lastmod>${safeLastmod}</lastmod>`,
    '    <changefreq>monthly</changefreq>',
    '    <priority>0.5</priority>',
    '  </url>',
    '</urlset>',
    '',
  ].join('\n');
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function upsertLink(rel: string, href: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Synchronizes document title, meta description, OpenGraph, Twitter Card, canonical URL, and html[lang].
 */
export function applyDocumentSeo(payload: SeoPayload): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  const prevTitle = document.title;
  const prevLang = document.documentElement.lang;
  const prevDesc = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? '';
  const prevOgTitle = document.head.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.content ?? '';
  const prevOgDesc = document.head.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.content ?? '';
  const prevOgLocale = document.head.querySelector<HTMLMetaElement>('meta[property="og:locale"]')?.content ?? '';
  const prevTwTitle = document.head.querySelector<HTMLMetaElement>('meta[name="twitter:title"]')?.content ?? '';
  const prevTwDesc = document.head.querySelector<HTMLMetaElement>('meta[name="twitter:description"]')?.content ?? '';
  const prevRobots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content ?? '';

  const canonicalUrl = resolveCanonicalUrl(window.location.origin, payload.canonicalPath ?? '/');
  const ogImageUrl = buildAbsoluteAssetUrl(window.location.origin, payload.ogImage ?? '/og-tide.jpg');

  document.title = payload.title;
  document.documentElement.lang = payload.lang;
  upsertMeta('name', 'description', payload.description);
  upsertMeta('property', 'og:title', payload.title);
  upsertMeta('property', 'og:description', payload.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:locale', payload.lang === 'en' ? 'en_US' : 'id_ID');
  upsertMeta('name', 'twitter:title', payload.title);
  upsertMeta('name', 'twitter:description', payload.description);
  upsertMeta('name', 'twitter:image', ogImageUrl);
  upsertLink('canonical', canonicalUrl);
  if (payload.robots) {
    upsertMeta('name', 'robots', payload.robots);
  }

  return () => {
    document.title = prevTitle;
    document.documentElement.lang = prevLang || 'id';
    if (prevDesc) upsertMeta('name', 'description', prevDesc);
    if (prevOgTitle) upsertMeta('property', 'og:title', prevOgTitle);
    if (prevOgDesc) upsertMeta('property', 'og:description', prevOgDesc);
    if (prevOgLocale) upsertMeta('property', 'og:locale', prevOgLocale);
    if (prevTwTitle) upsertMeta('name', 'twitter:title', prevTwTitle);
    if (prevTwDesc) upsertMeta('name', 'twitter:description', prevTwDesc);
    if (prevRobots) upsertMeta('name', 'robots', prevRobots);
  };
}
