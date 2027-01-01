// Sumber internet tanpa API key, dipakai bila TinyFish belum diatur atau gagal.
export interface OpenResult {
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

const decode = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&');

const plain = (s: string) => decode(decode(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

export function parseMedlinePlus(xml: string): OpenResult[] {
  const out: OpenResult[] = [];
  for (const [, url, body] of xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    if (!/^https:\/\/([a-z]+\.)?medlineplus\.gov\//.test(url)) continue;
    const field = (name: string) =>
      body.match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`))?.[1] || '';
    out.push({
      title: plain(field('title')).slice(0, 88) || 'MedlinePlus',
      url,
      domain: 'medlineplus.gov',
      snippet: plain(field('FullSummary') || field('snippet')).slice(0, 900),
    });
  }
  return out;
}

export function parseWikipedia(json: any): OpenResult[] {
  return (Array.isArray(json?.query?.search) ? json.query.search : []).map((r: any) => ({
    title: String(r.title).slice(0, 88),
    url: `https://id.wikipedia.org/wiki/${encodeURIComponent(String(r.title).replace(/ /g, '_'))}`,
    domain: 'id.wikipedia.org',
    snippet: plain(String(r.snippet || '')),
  }));
}

export async function openSearch(
  query: string,
  englishQuery = '',
  fetcher: typeof fetch = fetch,
): Promise<OpenResult[]> {
  const get = (url: string) =>
    fetcher(url, {signal: AbortSignal.timeout(8_000), headers: {'User-Agent': 'TideApp/1.0 (halo@tideapp.id)'}}).then(
      (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r;
      },
    );
  const [medline, wiki] = await Promise.allSettled([
    get(
      `https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&retmax=2&term=${encodeURIComponent(englishQuery || query)}`,
    ).then(async (r) => parseMedlinePlus(await r.text())),
    get(
      `https://id.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=2&srsearch=${encodeURIComponent(query)}`,
    ).then(async (r) => parseWikipedia(await r.json())),
  ]);
  return [
    ...(medline.status === 'fulfilled' ? medline.value : []),
    ...(wiki.status === 'fulfilled' ? wiki.value : []),
  ].slice(0, 4);
}
