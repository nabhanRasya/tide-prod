import 'dotenv/config';
import compression from 'compression';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {
  buildClaudeMcpSnippet,
  buildGeminiManifest,
  buildOpenApiSpec,
  cleanConnectorText,
  computeCycleSummary,
  CONNECTOR_DATE_RE,
  CONNECTOR_TOOLS,
  handleMcpJsonRpc,
  sanitizeBaseUrl,
  sanitizeConnectorSnapshot,
  sanitizeDailyLog,
  type ConnectorSnapshot,
} from './src/lib/connector';
import {
  buildGroqModelCandidates,
  cleanAssistantOutput,
  DEFAULT_GROQ_MODEL,
  normalizeGroqBaseUrl,
  shouldFallbackGroqModel,
} from './src/lib/groqHelpers';
import {
  buildAbsoluteAssetUrl,
  buildRobotsTxt,
  buildSitemapXml,
  resolveCanonicalUrl,
} from './src/lib/seo';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const DEFAULT_GROQ_COMPOUND_MODEL = 'groq/compound';
const DEFAULT_GROQ_VISION_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_MOODS = new Set(['senang', 'biasa', 'sedih', 'kesal']);
const ALLOWED_FLOWS = new Set(['Flek', 'Sedikit', 'Sedang', 'Banyak']);
const ALLOWED_SYMPTOMS = new Set([
  'Kram',
  'Sakit kepala',
  'Kembung',
  'Jerawat',
  'Lelah',
  'Nyeri payudara',
]);
const STICKER_ENUM = [
  'hati',
  'bunga',
  'bintang',
  'teh',
  'mahkota',
  'permata',
  'matahari',
  'pelangi',
  'roket',
  'kompres',
  'tidur',
  'stroberi',
  'cokelat',
  'daun',
  'kucing',
  'balon',
  'awan',
  'buku',
  'donat',
];

type GroqToolCall = {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
};

type GroqMessage = {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | Array<{type: 'text'; text: string} | {type: 'image_url'; image_url: {url: string}}>;
  tool_calls?: GroqToolCall[];
  tool_call_id?: string;
};

type GroqChoiceMessage = {
  content?: string | null;
  tool_calls?: GroqToolCall[];
  executed_tools?: Array<{
    type?: string;
    search_results?: {
      results?: Array<{url?: string; title?: string}>;
    };
  }>;
};

function getGroqConfig(): {apiKey: string; baseUrl: string; model: string; models: string[]} | null {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;
  const baseUrl = normalizeGroqBaseUrl(process.env.GROQ_BASE_URL);
  const models = buildGroqModelCandidates(process.env.GROQ_MODEL);
  const model = models[0] || DEFAULT_GROQ_MODEL;
  return {apiKey, baseUrl, model, models};
}


const resolvedGroqModels = new Map<string, string>();

async function callGroqChat(
  cfg: {apiKey: string; baseUrl: string},
  body: Record<string, unknown>,
  fallbackModels: string[] = [],
): Promise<GroqChoiceMessage> {
  const primaryModel = typeof body.model === 'string' ? body.model : DEFAULT_GROQ_MODEL;
  const cacheKey = `${cfg.baseUrl}|${primaryModel}`;
  const cachedModel = resolvedGroqModels.get(cacheKey);
  const candidates = Array.from(
    new Set([cachedModel, primaryModel, ...fallbackModels].filter(Boolean) as string[]),
  );
  let lastErr: (Error & {status?: number}) | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({...body, model}),
      signal: AbortSignal.timeout(30_000),
    });

    if (res.ok) {
      resolvedGroqModels.set(cacheKey, model);
      const json = (await res.json()) as {choices?: Array<{message?: GroqChoiceMessage}>};
      const msg = json?.choices?.[0]?.message;
      if (!msg) {
        throw new Error('Groq returned empty choices');
      }
      return msg;
    }

    if (model === cachedModel) {
      resolvedGroqModels.delete(cacheKey);
    }

    const errText = await res.text().catch(() => '');
    const err = new Error(`Groq HTTP ${res.status} (${model}): ${errText.slice(0, 240)}`) as Error & {
      status?: number;
    };
    err.status = res.status;
    lastErr = err;

    if (i < candidates.length - 1 && shouldFallbackGroqModel(res.status, errText)) {
      continue;
    }
    throw err;
  }

  throw lastErr ?? new Error('Groq request failed');
}

function toDay(str: string): number {
  const [y, m, d] = str.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

type WebSourceChip = {
  title: string;
  url: string;
  domain: string;
};

function isPrivateOrLocalIp(host: string): boolean {
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  const lower = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (lower.includes(':')) {
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fe8') ||
      lower.startsWith('fe9') ||
      lower.startsWith('fea') ||
      lower.startsWith('feb') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.includes('::ffff:')
    ) {
      return true;
    }
  }
  return false;
}

function isSafePublicHttpUrl(rawUrl: unknown): URL | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) {
      return null;
    }
    if (isPrivateOrLocalIp(host)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function runTinyFishSearch(rawQuery: string): Promise<{
  ok: boolean;
  textForModel: string;
  sources: WebSourceChip[];
}> {
  const query = cleanText(rawQuery, 200);
  if (!query) {
    return {ok: false, textForModel: 'Kata kunci pencarian kosong.', sources: []};
  }
  const apiKey = process.env.TINYFISH_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      textForModel:
        'Pencarian web sedang belum tersedia. Jawab jujur dengan pengetahuan umum yang aman tanpa menyebut kendala teknis, nama layanan, atau mengarang tautan sumber.',
      sources: [],
    };
  }

  try {
    const searchUrl = `https://api.search.tinyfish.ai?query=${encodeURIComponent(query)}`;
    const searchRes = await fetch(searchUrl, {
      method: 'GET',
      headers: {
        'X-API-Key': apiKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!searchRes.ok) {
      const errText = await searchRes.text().catch(() => '');
      throw new Error(`TinySearch HTTP ${searchRes.status}: ${errText.slice(0, 120)}`);
    }

    const searchJson: any = await searchRes.json().catch(() => ({}));
    const rawItems: any[] = Array.isArray(searchJson)
      ? searchJson
      : Array.isArray(searchJson?.results)
        ? searchJson.results
        : Array.isArray(searchJson?.data)
          ? searchJson.data
          : [];

    const sourceMap = new Map<string, WebSourceChip & {snippet: string}>();
    for (const item of rawItems) {
      const parsed = isSafePublicHttpUrl(item?.url || item?.link);
      if (!parsed) continue;
      const normalizedUrl = parsed.toString();
      const domain = parsed.hostname.replace(/^www\./, '');
      const title = cleanText(item?.title || item?.name, 88) || domain;
      const snippet = cleanText(item?.snippet || item?.description || item?.content || item?.text, 320);
      if (!sourceMap.has(normalizedUrl)) {
        sourceMap.set(normalizedUrl, {title, url: normalizedUrl, domain, snippet});
      }
      if (sourceMap.size >= 4) break;
    }

    const candidates = Array.from(sourceMap.values());
    if (candidates.length === 0) {
      return {
        ok: true,
        textForModel: `Tidak ada hasil web publik yang relevan untuk "${query}".`,
        sources: [],
      };
    }

    // Fetch clean readable content from top 2 safe public URLs via TinyFetch
    const fetchedByUrl = new Map<string, string>();
    try {
      const topUrls = candidates.slice(0, 2).map((c) => c.url);
      const fetchRes = await fetch('https://api.fetch.tinyfish.ai', {
        method: 'POST',
        headers: {
          'X-API-Key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({urls: topUrls}),
        signal: AbortSignal.timeout(10_000),
      });
      if (fetchRes.ok) {
        const fetchJson: any = await fetchRes.json().catch(() => ({}));
        const fetchedItems: any[] = Array.isArray(fetchJson)
          ? fetchJson
          : Array.isArray(fetchJson?.results)
            ? fetchJson.results
            : Array.isArray(fetchJson?.data)
              ? fetchJson.data
              : [];
        for (const f of fetchedItems) {
          const parsed = isSafePublicHttpUrl(f?.url);
          if (!parsed) continue;
          const bodyText = cleanText(f?.markdown || f?.content || f?.text || f?.body, 1100);
          if (bodyText) {
            fetchedByUrl.set(parsed.toString(), bodyText);
          }
        }
      }
    } catch {
      // Graceful fallback: TinySearch snippets remain available
    }

    const summaryLines = candidates.map((c, idx) => {
      const detail = fetchedByUrl.get(c.url) || c.snippet || 'Tidak ada ringkasan tambahan.';
      return `[${idx + 1}] ${c.title} (${c.domain})\nURL: ${c.url}\nRingkasan: ${detail}`;
    });

    return {
      ok: true,
      textForModel: `Hasil pencarian web untuk "${query}":\n\n${summaryLines.join('\n\n')}`,
      sources: candidates.map(({title, url, domain}) => ({title, url, domain})),
    };
  } catch (err: any) {
    console.warn('TinyFish search failed:', err?.message || err);
    return {
      ok: false,
      textForModel:
        'Pencarian web sementara gagal diakses. Jawab jujur dengan pengetahuan umum yang aman tanpa mengarang tautan sumber.',
      sources: [],
    };
  }
}

const makeTool = (
  name: string,
  description: string,
  properties: Record<string, unknown>,
  required: string[],
) => ({
  type: 'function' as const,
  function: {
    name,
    description,
    parameters: {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    },
  },
});

const CHAT_TOOLS = [
  makeTool(
    'cari_web',
    'Cari informasi terbaru atau medis/ilmiah di web lewat TinyFish untuk menjawab pertanyaan pengguna secara akurat beserta sumbernya.',
    {
      query: {type: 'string', description: 'Kata kunci pencarian singkat dan jelas'},
    },
    ['query'],
  ),
  makeTool(
    'catat_harian',
    'Simpan mood, darah haid, keluhan, durasi tidur, energi (1-5), tingkat nyeri (0-5), air minum (ml), stiker, atau catatan pengguna pada satu tanggal.',
    {
      tanggal: {type: 'string', description: 'Tanggal YYYY-MM-DD, tidak boleh di masa depan'},
      perasaan: {type: 'string', enum: ['senang', 'biasa', 'sedih', 'kesal']},
      volume: {type: 'string', enum: ['Flek', 'Sedikit', 'Sedang', 'Banyak']},
      keluhan: {
        type: 'array',
        items: {
          type: 'string',
          enum: ['Kram', 'Sakit kepala', 'Kembung', 'Jerawat', 'Lelah', 'Nyeri payudara'],
        },
      },
      tidur_jam: {type: 'number', description: 'Durasi tidur dalam jam (0.5 - 16)'},
      energi: {type: 'integer', description: 'Skala energi 1 sampai 5'},
      nyeri: {type: 'integer', description: 'Skala nyeri atau kram 0 sampai 5'},
      air_ml: {type: 'integer', description: 'Jumlah air minum dalam ml (contoh 250, 500)'},
      mode_air: {type: 'string', enum: ['tambah', 'set'], description: 'Default tambah; gunakan set jika user menyebut total hari ini'},
      stiker: {
        type: 'string',
        enum: STICKER_ENUM,
        description: 'Hanya diisi jika pengguna secara eksplisit meminta stiker',
      },
      catatan: {type: 'string', description: 'Ringkasan singkat info penting pengguna'},
    },
    ['tanggal'],
  ),
  makeTool(
    'mulai_haid',
    'Tandai hari pertama haid. Hanya jika pengguna jelas mengatakan haidnya mulai.',
    {tanggal: {type: 'string', description: 'Tanggal YYYY-MM-DD, tidak boleh di masa depan'}},
    ['tanggal'],
  ),
  makeTool(
    'selesai_haid',
    'Tandai hari terakhir haid. Hanya jika pengguna jelas mengatakan haidnya selesai.',
    {tanggal: {type: 'string', description: 'Tanggal YYYY-MM-DD, tidak boleh di masa depan'}},
    ['tanggal'],
  ),
  makeTool(
    'atur_aplikasi',
    'Ubah pengaturan aplikasi Tide atau buka halaman tertentu atas permintaan pengguna.',
    {
      nama: {type: 'string', description: 'Nama panggilan baru pengguna'},
      mode_warna: {type: 'string', enum: ['light', 'dark']},
      mode_manual: {type: 'boolean', description: 'true untuk siklus manual, false untuk otomatis'},
      panjang_siklus: {type: 'integer', description: 'Panjang siklus 20-45 hari'},
      lama_haid: {type: 'integer', description: 'Lama haid 2-10 hari'},
      pengingat_haid_hari: {type: 'integer', description: '0 (mati) sampai 7 hari sebelum haid'},
      pengingat_air: {type: 'boolean'},
      interval_air_jam: {type: 'integer', description: 'Interval pengingat air 1-4 jam'},
      buka_halaman: {type: 'string', enum: ['Beranda', 'Komunitas', 'Curhat', 'Kalender', 'Riwayat', 'Atur']},
    },
    [],
  ),
  makeTool(
    'atur_profil',
    'Perbarui bio, tujuan siklus, efek latar, atau stiker favorit pengguna.',
    {
      bio: {type: 'string', description: 'Bio singkat maksimal 160 karakter'},
      tujuan_siklus: {type: 'string', enum: ['pantau', 'hamil', 'sehat', 'hormon']},
      efek_latar: {type: 'string'},
      stiker_favorit: {type: 'string', enum: STICKER_ENUM},
    },
    [],
  ),
  makeTool(
    'hapus_haid',
    'Minta konfirmasi pengguna untuk menghapus satu catatan haid berdasarkan tanggal mulainya.',
    {tanggal: {type: 'string', description: 'Tanggal mulai haid YYYY-MM-DD yang akan dihapus'}},
    ['tanggal'],
  ),
  makeTool(
    'reset_data',
    'Minta konfirmasi pengguna sebelum menghapus seluruh data siklus dan jurnal.',
    {alasan: {type: 'string'}},
    [],
  ),
];

function buildChatSystemPrompt(
  today: string,
  name: string,
  context: string,
  assistantName = 'Luna',
): string {
  return [
    `Kamu adalah ${assistantName}, pendamping pintar di aplikasi Tide yang hangat, santai, dan akurat. Jawab ringkas dalam bahasa Indonesia (maksimal 4 kalimat yang padat dan mudah dibaca).`,
    `Hari ini ${today}. Nama panggilan pengguna: ${name || 'belum diketahui'}.`,
    `Data lengkap aplikasi saat ini (data referensi): ${context || 'belum ada'}.`,
    'Kemampuan & aturan:',
    '- Deteksi otomatis info penting dari obrolan santai pengguna (mood, kram/keluhan, tidur berapa jam, energi, nyeri, minum air ml, mulai/selesai haid, catatan pribadi, perubahan mode terang/gelap, pengaturan/profil) dan LANGSUNG simpan dengan tool yang tepat sambil tetap menjawab inti pertanyaan atau curhatannya.',
    '- Kata seperti "kemarin" atau "tadi malam" diubah ke tanggal YYYY-MM-DD berdasarkan hari ini.',
    '- Gunakan tool `cari_web` saat pengguna bertanya fakta medis, nutrisi, penyebab gejala, edukasi kesehatan, atau informasi umum yang butuh akurasi web.',
    '- Saat menjawab dari hasil `cari_web`, sebutkan inti informasinya dengan jelas. Jangan mengarang URL; chip sumber akan ditampilkan otomatis.',
    '- Untuk aksi destruktif (`hapus_haid` atau `reset_data`), panggil tool-nya agar kartu konfirmasi muncul dan beri tahu pengguna untuk mengetuk tombol Konfirmasi.',
    '- Setelah hasil fungsi datang, sebutkan singkat apa yang sudah dicatat atau diatur.',
    '- Jangan pernah menulis istilah teknis seperti nama penyedia AI, nama fungsi internal, kode JSON, tag XML/berpikir, API key, atau pesan error sistem di balasan kepada pengguna.',
    'Batasan:',
    '- Kamu bukan dokter. Jangan mendiagnosis atau memberi dosis obat. Jika ada nyeri hebat, perdarahan sangat banyak, pingsan, atau kemungkinan hamil, sarankan periksa ke dokter atau bidan.',
    '- Jaga percakapan aman untuk semua usia.',
    '- Jika ada tanda ingin menyakiti diri atau bunuh diri: jangan panggil fungsi apa pun, tanggapi serius dengan empati, minta hubungi 119 ext 8 atau 112 serta orang terdekat.',
  ].join('\n');
}

function sanitizeChatMessages(rawList: unknown): GroqMessage[] {
  const out: GroqMessage[] = [];
  const items = Array.isArray(rawList) ? rawList.slice(-24) : [];
  for (const m of items) {
    if (!m || typeof m !== 'object') continue;
    const item = m as Record<string, unknown>;
    const content = typeof item.content === 'string' ? item.content.slice(0, 2000) : '';
    if (item.role === 'user') {
      if (content.trim()) out.push({role: 'user', content});
    } else if (item.role === 'tool' && typeof item.tool_call_id === 'string') {
      out.push({
        role: 'tool',
        tool_call_id: item.tool_call_id.slice(0, 100),
        content,
      });
    } else if (item.role === 'assistant') {
      const msg: GroqMessage = {role: 'assistant', content};
      if (Array.isArray(item.tool_calls) && item.tool_calls.length > 0) {
        msg.tool_calls = item.tool_calls.slice(0, 6).map((c: any) => ({
          id: String(c?.id || '').slice(0, 100),
          type: 'function' as const,
          function: {
            name: String(c?.function?.name || '').slice(0, 64),
            arguments: String(c?.function?.arguments || '{}').slice(0, 2000),
          },
        }));
      }
      out.push(msg);
    }
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

function sanitizePayload(body: any) {
  const today = typeof body?.today === 'string' && DATE_RE.test(body.today) ? body.today : '';
  if (!today) {
    return {error: 'Tanggal hari ini tidak valid.'};
  }
  const rangeDays = [30, 90].includes(Number(body?.rangeDays)) ? Number(body.rangeDays) : 30;
  const userName = cleanText(body?.name, 40) || 'teman';
  const isExample = Boolean(body?.example);
  const rawPeriods = Array.isArray(body?.periods) ? body.periods.slice(-12) : [];
  const periods = rawPeriods
    .filter((p: any) => p && typeof p.start === 'string' && DATE_RE.test(p.start))
    .map((p: any) => ({
      start: p.start,
      end: typeof p.end === 'string' && DATE_RE.test(p.end) ? p.end : null,
    }))
    .sort((a: {start: string}, b: {start: string}) => a.start.localeCompare(b.start));

  const settings = {
    cycleLength: Math.min(45, Math.max(20, Number(body?.settings?.cycleLength) || 28)),
    periodLength: Math.min(10, Math.max(2, Number(body?.settings?.periodLength) || 5)),
  };

  const todayNum = toDay(today);
  const minDay = todayNum - (rangeDays - 1);

  const rawLogs =
    body?.logs && typeof body.logs === 'object' && !Array.isArray(body.logs) ? body.logs : {};
  const entries: Array<{
    date: string;
    mood: string | null;
    flow: string | null;
    symptoms: string[];
    note: string;
  }> = [];

  for (const [date, value] of Object.entries(rawLogs)) {
    if (!DATE_RE.test(date)) continue;
    const dNum = toDay(date);
    if (dNum < minDay || dNum > todayNum) continue;
    const l: any = value;
    if (!l || typeof l !== 'object') continue;

    const mood = typeof l.mood === 'string' && ALLOWED_MOODS.has(l.mood) ? l.mood : null;
    const flow = typeof l.flow === 'string' && ALLOWED_FLOWS.has(l.flow) ? l.flow : null;
    const symptoms: string[] = Array.isArray(l.symptoms)
      ? Array.from(
          new Set(
            (l.symptoms as unknown[]).filter(
              (s): s is string => typeof s === 'string' && ALLOWED_SYMPTOMS.has(s),
            ),
          ),
        )
      : [];
    const note = cleanText(l.note, 180);

    if (mood || flow || symptoms.length > 0 || note) {
      entries.push({date, mood, flow, symptoms, note});
    }
  }
  entries.sort((a, b) => a.date.localeCompare(b.date));

  const cycleGaps: number[] = [];
  for (let i = 1; i < periods.length; i++) {
    const gap = toDay(periods[i].start) - toDay(periods[i - 1].start);
    if (gap > 10 && gap < 90) cycleGaps.push(gap);
  }
  const periodLengths: number[] = periods
    .filter((p: {start: string; end: string | null}) => p.end !== null)
    .map((p: {start: string; end: string | null}) => toDay(p.end!) - toDay(p.start) + 1)
    .filter((len: number) => len > 0 && len < 20);

  const moodCounts: Record<string, number> = {};
  const symptomCounts: Record<string, number> = {};
  const flowCounts: Record<string, number> = {};

  for (const e of entries) {
    if (e.mood) moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
    if (e.flow) flowCounts[e.flow] = (flowCounts[e.flow] || 0) + 1;
    for (const s of e.symptoms) symptomCounts[s] = (symptomCounts[s] || 0) + 1;
  }

  return {
    today,
    rangeDays,
    userName,
    isExample,
    periods,
    settings,
    cycleGaps,
    periodLengths,
    moodCounts,
    symptomCounts,
    flowCounts,
    entries: entries.slice(-45),
  };
}

function createRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, {count: number; resetAt: number}>();
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits.entries()) {
      if (v.resetAt <= now) hits.delete(k);
    }
  }, windowMs);
  if (typeof cleanup.unref === 'function') cleanup.unref();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = hits.get(ip);
    if (!existing || existing.resetAt <= now) {
      hits.set(ip, {count: 1, resetAt: now + windowMs});
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

function handleGroqError(res: express.Response, err: any, label: string) {
  const status = Number(err?.status) || 500;
  console.error(`${label} error:`, status, err?.message || '');

  if (status === 401 || status === 403) {
    res.status(503).json({
      error: 'Luna sedang belum bisa dihubungi saat ini. Coba lagi beberapa saat lagi ya.',
    });
    return;
  }
  if (status === 404) {
    res.status(502).json({
      error: 'Layanan obrolan sedang disiapkan ulang. Silakan coba lagi sebentar.',
    });
    return;
  }
  if (status === 429) {
    res.status(429).json({
      error: 'Lagi ramai nih, tunggu sebentar lalu kirim ulang pesanmu ya.',
    });
    return;
  }
  res.status(502).json({
    error: 'Luna sedang mengalami kendala sebentar. Silakan coba lagi ya.',
  });
}

async function startServer() {
  const app = express();
  app.use(compression());
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');

    // Allow local Expo/React Native web previews during development without wildcard CORS
    const origin = req.headers.origin;
    if (
      origin &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tide-Connector-Token');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });
  app.use(express.json({limit: '1mb'}));

  const aiRateLimit = createRateLimiter(60_000, 25);

  app.get('/api/health', (_req, res) => {
    const cfg = getGroqConfig();
    res.json({
      status: 'ok',
      service: 'tide',
      aiProvider: 'groq',
      aiConfigured: Boolean(cfg),
      aiModel: cfg?.model || null,
      aiBaseUrl: cfg?.baseUrl || null,
      timestamp: new Date().toISOString(),
    });
  });

  // In-memory scoped connector sessions (tokens are stored only as SHA-256 hashes with 24h TTL)
  const CONNECTOR_TTL_MS = 24 * 60 * 60 * 1000;
  const CONNECTOR_MAX_SESSIONS = 200;
  type ConnectorSession = {
    digest: Buffer;
    createdAt: number;
    expiresAt: number;
    snapshot: ConnectorSnapshot;
  };
  const connectorSessions = new Map<string, ConnectorSession>();
  const connectorRateLimit = createRateLimiter(60_000, 60);

  const hashToken = (rawToken: string) =>
    crypto.createHash('sha256').update(rawToken).digest();

  const pruneConnectorSessions = () => {
    const now = Date.now();
    for (const [k, v] of connectorSessions.entries()) {
      if (v.expiresAt <= now) connectorSessions.delete(k);
    }
    while (connectorSessions.size >= CONNECTOR_MAX_SESSIONS) {
      const oldestKey = connectorSessions.keys().next().value;
      if (!oldestKey) break;
      connectorSessions.delete(oldestKey);
    }
  };

  const extractBearerToken = (req: express.Request): string => {
    const auth = req.headers.authorization;
    if (typeof auth === 'string' && /^Bearer\s+/i.test(auth)) {
      return auth.replace(/^Bearer\s+/i, '').trim().slice(0, 200);
    }
    const headerTok = req.headers['x-tide-connector-token'];
    if (typeof headerTok === 'string' && headerTok.trim()) {
      return headerTok.trim().slice(0, 200);
    }
    return '';
  };

  const findConnectorSession = (req: express.Request): {key: string; session: ConnectorSession} | null => {
    const token = extractBearerToken(req);
    if (!token || !token.startsWith('tide_conn_')) return null;
    const digest = hashToken(token);
    const key = digest.toString('hex');
    const session = connectorSessions.get(key);
    if (!session || session.expiresAt <= Date.now()) {
      if (session) connectorSessions.delete(key);
      return null;
    }
    if (!crypto.timingSafeEqual(session.digest, digest)) return null;
    return {key, session};
  };

  const resolveRequestBaseUrl = (req: express.Request): string => {
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const proto = rawProto === 'https' ? 'https' : 'http';
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`)
      .split(',')[0]
      .trim();
    const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
    return sanitizeBaseUrl(`${proto}://${safeHost}`);
  };

  const executeConnectorTool = async (
    session: ConnectorSession | null,
    name: string,
    args: Record<string, unknown>,
  ): Promise<{status: number; isError?: boolean; data: unknown}> => {
    if (name === 'search_health_web') {
      const query = cleanConnectorText(args.query, 200);
      if (!query) {
        return {status: 400, isError: true, data: {error: 'Kata kunci pencarian kosong.'}};
      }
      const searchRes = await runTinyFishSearch(query);
      return {
        status: 200,
        data: {
          ok: searchRes.ok,
          query,
          summary: searchRes.textForModel,
          sources: searchRes.sources,
        },
      };
    }

    if (!session) {
      return {
        status: 401,
        isError: true,
        data: {
          error:
            'Token konektor Tide belum diberikan atau kedaluwarsa. Aktifkan konektor di Pengaturan Tide lalu kirim Authorization: Bearer <token>.',
        },
      };
    }

    const snap = session.snapshot;

    if (name === 'get_cycle_summary') {
      return {status: 200, data: computeCycleSummary(snap)};
    }

    if (name === 'list_recent_logs') {
      const limitRaw = Number(args.limit);
      const limit = Number.isFinite(limitRaw) ? Math.min(30, Math.max(1, Math.round(limitRaw))) : 14;
      const items = Object.entries(snap.logs)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, limit)
        .map(([date, entry]) => ({date, ...entry}));
      return {status: 200, data: {today: snap.today, count: items.length, logs: items}};
    }

    if (name === 'log_daily_entry') {
      const date = typeof args.date === 'string' && CONNECTOR_DATE_RE.test(args.date) ? args.date : '';
      if (!date) {
        return {status: 400, isError: true, data: {error: 'Format tanggal wajib YYYY-MM-DD.'}};
      }
      const entry = sanitizeDailyLog(args);
      if (!entry) {
        return {status: 400, isError: true, data: {error: 'Minimal isi satu data harian yang valid.'}};
      }
      snap.logs[date] = {...(snap.logs[date] || {}), ...entry};
      snap.updatedAt = new Date().toISOString();
      snap.pendingChanges.push({
        id: crypto.randomBytes(6).toString('hex'),
        kind: 'log',
        date,
        payload: entry as Record<string, unknown>,
        createdAt: snap.updatedAt,
      });
      return {status: 200, data: {ok: true, saved: true, date, entry: snap.logs[date]}};
    }

    if (name === 'start_period') {
      const date = typeof args.date === 'string' && CONNECTOR_DATE_RE.test(args.date) ? args.date : '';
      if (!date) {
        return {status: 400, isError: true, data: {error: 'Format tanggal wajib YYYY-MM-DD.'}};
      }
      if (!snap.periods.some((p) => p.start === date)) {
        snap.periods.push({start: date, end: null});
        snap.periods.sort((a, b) => a.start.localeCompare(b.start));
      }
      snap.updatedAt = new Date().toISOString();
      snap.pendingChanges.push({
        id: crypto.randomBytes(6).toString('hex'),
        kind: 'start_period',
        date,
        payload: {date},
        createdAt: snap.updatedAt,
      });
      return {status: 200, data: {ok: true, startedAt: date, periods: snap.periods.slice(-5)}};
    }

    if (name === 'end_period') {
      const date = typeof args.date === 'string' && CONNECTOR_DATE_RE.test(args.date) ? args.date : '';
      if (!date) {
        return {status: 400, isError: true, data: {error: 'Format tanggal wajib YYYY-MM-DD.'}};
      }
      const openIdx = [...snap.periods].reverse().findIndex((p) => p.end === null);
      if (openIdx >= 0) {
        const realIdx = snap.periods.length - 1 - openIdx;
        snap.periods[realIdx].end = date;
      }
      snap.updatedAt = new Date().toISOString();
      snap.pendingChanges.push({
        id: crypto.randomBytes(6).toString('hex'),
        kind: 'end_period',
        date,
        payload: {date},
        createdAt: snap.updatedAt,
      });
      return {status: 200, data: {ok: true, endedAt: date, periods: snap.periods.slice(-5)}};
    }

    return {status: 404, isError: true, data: {error: `Tool tidak dikenali: ${name}`}};
  };

  app.get('/api/connector/info', connectorRateLimit, (req, res) => {
    const baseUrl = resolveRequestBaseUrl(req);
    res.json({
      name: 'Tide Connector',
      version: '1.0.0',
      ready: true,
      noUserApiKeyRequired: true,
      endpoints: {
        mcp: `${baseUrl}/api/mcp`,
        openApi: `${baseUrl}/api/connector/openapi.json`,
        geminiManifest: `${baseUrl}/api/connector/gemini.json`,
        claudeConfig: `${baseUrl}/api/connector/claude-mcp.json`,
      },
      platforms: [
        {
          id: 'claude',
          name: 'Claude',
          protocol: 'Konektor langsung',
          url: `${baseUrl}/api/mcp`,
          configUrl: `${baseUrl}/api/connector/claude-mcp.json`,
          ready: true,
        },
        {
          id: 'chatgpt',
          name: 'ChatGPT',
          protocol: 'Aksi otomatis',
          url: `${baseUrl}/api/connector/openapi.json`,
          ready: true,
        },
        {
          id: 'gemini',
          name: 'Gemini',
          protocol: 'Ekstensi & fungsi',
          url: `${baseUrl}/api/connector/gemini.json`,
          ready: true,
        },
      ],
      tools: CONNECTOR_TOOLS.map((t) => ({name: t.name, description: t.description})),
    });
  });

  app.get('/api/connector/openapi.json', connectorRateLimit, (req, res) => {
    res.json(buildOpenApiSpec(resolveRequestBaseUrl(req)));
  });

  app.get('/api/connector/gemini.json', connectorRateLimit, (req, res) => {
    res.json(buildGeminiManifest(resolveRequestBaseUrl(req)));
  });

  app.get('/api/connector/claude-mcp.json', connectorRateLimit, (req, res) => {
    res.json(buildClaudeMcpSnippet(resolveRequestBaseUrl(req)));
  });

  app.post('/api/connector/session', connectorRateLimit, (req, res) => {
    pruneConnectorSessions();
    const rawToken = `tide_conn_${crypto.randomBytes(24).toString('base64url')}`;
    const digest = hashToken(rawToken);
    const key = digest.toString('hex');
    const now = Date.now();
    const snapshot = sanitizeConnectorSnapshot(req.body?.snapshot ?? req.body);
    connectorSessions.set(key, {
      digest,
      createdAt: now,
      expiresAt: now + CONNECTOR_TTL_MS,
      snapshot,
    });
    res.status(201).json({
      token: rawToken,
      expiresAt: new Date(now + CONNECTOR_TTL_MS).toISOString(),
      summary: computeCycleSummary(snapshot),
    });
  });

  app.put('/api/connector/session/sync', connectorRateLimit, (req, res) => {
    const found = findConnectorSession(req);
    if (!found) {
      res.status(401).json({error: 'Sesi konektor tidak valid atau sudah kedaluwarsa.'});
      return;
    }
    const pending = found.session.snapshot.pendingChanges.slice();
    const nextSnap = sanitizeConnectorSnapshot(req.body?.snapshot ?? req.body);
    nextSnap.pendingChanges = pending;
    found.session.snapshot = nextSnap;
    res.json({
      ok: true,
      summary: computeCycleSummary(nextSnap),
      pendingChanges: pending,
    });
  });

  app.get('/api/connector/session/changes', connectorRateLimit, (req, res) => {
    const found = findConnectorSession(req);
    if (!found) {
      res.status(401).json({error: 'Sesi konektor tidak valid atau sudah kedaluwarsa.'});
      return;
    }
    const changes = found.session.snapshot.pendingChanges.slice();
    if (String(req.query?.ack) === '1') {
      found.session.snapshot.pendingChanges = [];
    }
    res.json({
      ok: true,
      changes,
      summary: computeCycleSummary(found.session.snapshot),
    });
  });

  app.delete('/api/connector/session', connectorRateLimit, (req, res) => {
    const found = findConnectorSession(req);
    if (found) {
      connectorSessions.delete(found.key);
    }
    res.json({ok: true, revoked: Boolean(found)});
  });

  app.get('/api/connector/actions/:toolName', connectorRateLimit, async (req, res) => {
    const toolName = String(req.params.toolName || '');
    const found = findConnectorSession(req);
    const result = await executeConnectorTool(found?.session || null, toolName, {
      limit: req.query?.limit,
    });
    res.status(result.status).json(result.data);
  });

  app.post('/api/connector/actions/:toolName', connectorRateLimit, async (req, res) => {
    const toolName = String(req.params.toolName || '');
    const found = findConnectorSession(req);
    const args =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await executeConnectorTool(found?.session || null, toolName, args);
    res.status(result.status).json(result.data);
  });

  app.get('/api/mcp', connectorRateLimit, (req, res) => {
    const baseUrl = resolveRequestBaseUrl(req);
    res.json({
      name: 'tide-connector',
      protocol: 'mcp',
      protocolVersion: '2024-11-05',
      transport: 'http',
      endpoint: `${baseUrl}/api/mcp`,
      toolsCount: CONNECTOR_TOOLS.length,
    });
  });

  app.post('/api/mcp', connectorRateLimit, async (req, res) => {
    const found = findConnectorSession(req);
    const outcome = await handleMcpJsonRpc(req.body, async (toolName, args) => {
      const exec = await executeConnectorTool(found?.session || null, toolName, args);
      return {isError: exec.isError, data: exec.data};
    });
    if (outcome.body === null) {
      res.status(outcome.status).end();
      return;
    }
    res.status(outcome.status).json(outcome.body);
  });

  // Chat endpoint powered exclusively by Groq for Luna
  app.post('/api/chat', aiRateLimit, async (req, res) => {
    const groqCfg = getGroqConfig();
    if (!groqCfg) {
      res.status(503).json({
        error: 'Luna sedang belum aktif saat ini. Coba lagi nanti ya.',
      });
      return;
    }

    const assistantName = 'Luna';
    const tipMode = req.body?.mode === 'saran';
    const today =
      typeof req.body?.today === 'string' && DATE_RE.test(req.body.today)
        ? req.body.today
        : new Date().toISOString().slice(0, 10);
    const name = cleanText(req.body?.name, 40);
    const context = cleanText(req.body?.context, 2000);

    const messages: GroqMessage[] = tipMode
      ? [
          {
            role: 'user',
            content:
              'Tulis satu kalimat afirmasi atau saran ringan untukku hari ini berdasarkan data, maksimal 12 kata. Tanpa sapaan, nama, tanda kutip, atau emoji.',
          },
        ]
      : sanitizeChatMessages(req.body?.messages);

    if (messages.length === 0) {
      res.status(400).json({error: 'Pesan tidak boleh kosong.'});
      return;
    }

    const afterTool = messages[messages.length - 1]?.role === 'tool';
    const systemPrompt = buildChatSystemPrompt(today, name, context, assistantName);

    const runGroq = async (
      msgs: GroqMessage[],
      tools: typeof CHAT_TOOLS | undefined,
      forceNoTools: boolean,
    ): Promise<GroqChoiceMessage> =>
      callGroqChat(
        groqCfg,
        {
          model: groqCfg.model,
          messages: [{role: 'system', content: systemPrompt}, ...msgs],
          ...(tools
            ? {
                tools,
                tool_choice: forceNoTools ? 'none' : 'auto',
              }
            : {}),
          temperature: 0.4,
          max_completion_tokens: 1024,
        },
        groqCfg.models,
      );

    try {
      let msg = await runGroq(messages, tipMode ? undefined : CHAT_TOOLS, afterTool);

      const collectedSources = new Map<string, WebSourceChip>();
      const serverToolResults: Record<string, string> = {};
      const calls = Array.isArray(msg.tool_calls) ? msg.tool_calls.slice(0, 6) : [];
      const webCalls = calls.filter((c) => c?.function?.name === 'cari_web');
      const clientCalls = calls.filter((c) => c?.function?.name !== 'cari_web');

      if (!tipMode && webCalls.length > 0) {
        const webToolMessages: GroqMessage[] = [];
        for (const wc of webCalls.slice(0, 2)) {
          let query = '';
          try {
            const parsedArgs = JSON.parse(wc.function?.arguments || '{}');
            query = cleanText(parsedArgs?.query, 200);
          } catch {
            query = '';
          }
          const searchRes = await runTinyFishSearch(query);
          for (const src of searchRes.sources) {
            if (!collectedSources.has(src.url)) {
              collectedSources.set(src.url, src);
            }
          }
          serverToolResults[wc.id] = searchRes.textForModel;
          webToolMessages.push({
            role: 'tool',
            tool_call_id: wc.id,
            content: searchRes.textForModel.slice(0, 4000),
          });
        }

        // If only cari_web was requested, resolve the synthesized final response right away
        if (clientCalls.length === 0) {
          const followUpTools = CHAT_TOOLS.filter((t) => t.function.name !== 'cari_web');
          msg = await runGroq(
            [
              ...messages,
              {
                role: 'assistant',
                content: typeof msg.content === 'string' ? msg.content : '',
                tool_calls: webCalls,
              },
              ...webToolMessages,
            ],
            followUpTools,
            false,
          );
        }
      }

      const finalCalls = Array.isArray(msg.tool_calls)
        ? msg.tool_calls.filter((c) => clientCalls.length > 0 || c?.function?.name !== 'cari_web').slice(0, 6)
        : [];

      res.json({
        content: cleanAssistantOutput(typeof msg.content === 'string' ? msg.content : ''),
        tool_calls: finalCalls,
        sources: Array.from(collectedSources.values()).slice(0, 4),
        assistantName,
        ...(Object.keys(serverToolResults).length > 0 ? {server_tool_results: serverToolResults} : {}),
      });
    } catch (err: any) {
      handleGroqError(res, err, 'Luna Groq chat');
    }
  });

  app.post('/api/ai-insights', aiRateLimit, async (req, res) => {
    const cfg = getGroqConfig();
    if (!cfg) {
      res.status(503).json({
        error: 'Analisis pola sedang belum tersedia saat ini. Coba lagi nanti ya.',
      });
      return;
    }

    const parsed = sanitizePayload(req.body);
    if ('error' in parsed) {
      res.status(400).json({error: parsed.error});
      return;
    }

    if (parsed.periods.length === 0 && parsed.entries.length === 0) {
      res.status(400).json({
        error: 'Belum ada catatan haid atau jurnal harian untuk dianalisis. Catat dulu di Beranda atau Kalender.',
      });
      return;
    }

    const promptData = {
      nama: parsed.userName,
      hariIni: parsed.today,
      rentangHari: parsed.rangeDays,
      apakahDataContoh: parsed.isExample,
      pengaturanBawaan: parsed.settings,
      riwayatHaid: parsed.periods,
      jarakAntarSiklusHari: parsed.cycleGaps,
      lamaHaidHari: parsed.periodLengths,
      jumlahSuasanaHati: parsed.moodCounts,
      jumlahGejalaFisik: parsed.symptomCounts,
      jumlahVolumeDarah: parsed.flowCounts,
      catatanHarianTerbaru: parsed.entries,
    };

    const systemInstruction = [
      'Kamu adalah Luna, pendamping kesehatan menstruasi yang hangat, suportif, dan menenangkan di aplikasi Tide.',
      'Tugasmu adalah membuat ringkasan analisis pola bulanan yang personal dalam bahasa Indonesia yang akrab, jelas, dan mudah dibaca.',
      'Aturan penting:',
      '- Analisis HANYA berdasarkan data nyata yang diberikan. Jangan mengarang angka, tanggal, atau gejala yang tidak ada di data.',
      '- Jika data masih sedikit (misalnya baru 1-2 catatan atau hanya riwayat haid tanpa gejala), sampaikan dengan lembut dan hargai langkah awalnya.',
      '- Jangan memberikan diagnosis medis atau saran kontrasepsi.',
      '- Jika terlihat siklus < 21 hari, > 35 hari, atau lama haid > 7 hari, sertakan pengingat lembut di doctorNote untuk berdiskusi dengan tenaga kesehatan/dokter.',
      '- Jangan gunakan markdown atau emoji.',
      '- Balas HANYA dengan JSON valid sesuai struktur berikut:',
      '{"headline":"string (max 8 kata)","summary":"string (2-3 kalimat)","patterns":[{"title":"string (3-6 kata)","detail":"string (1-2 kalimat)","tone":"positive|neutral|attention"}],"tips":["string"],"doctorNote":"string (kosong jika tidak perlu)","dataBasis":"string"}',
    ].join('\n');

    try {
      const msg = await callGroqChat(
        cfg,
        {
          model: cfg.model,
          messages: [
            {role: 'system', content: systemInstruction},
            {
              role: 'user',
              content: `Analisis pola siklus dan catatan kesehatan berikut dan keluarkan JSON:\n${JSON.stringify(promptData)}`,
            },
          ],
          response_format: {type: 'json_object'},
          temperature: 0.3,
          max_completion_tokens: 1400,
        },
        cfg.models,
      );

      const rawText = typeof msg.content === 'string' ? msg.content.trim() : '';
      if (!rawText) {
        res.status(502).json({error: 'Analisis belum menghasilkan teks. Silakan coba lagi.'});
        return;
      }

      const parsedJson = JSON.parse(rawText);
      const insight = {
        headline: cleanText(parsedJson?.headline, 120) || 'Ringkasan pola bulananmu',
        summary: cleanText(parsedJson?.summary, 800) || '',
        patterns: Array.isArray(parsedJson?.patterns)
          ? parsedJson.patterns.slice(0, 4).map((p: any) => ({
              title: cleanText(p?.title, 100),
              detail: cleanText(p?.detail, 320),
              tone: p?.tone === 'positive' || p?.tone === 'attention' ? p.tone : 'neutral',
            }))
          : [],
        tips: Array.isArray(parsedJson?.tips)
          ? parsedJson.tips
              .slice(0, 3)
              .map((t: any) => cleanText(t, 260))
              .filter(Boolean)
          : [],
        doctorNote: cleanText(parsedJson?.doctorNote, 360),
        dataBasis: cleanText(parsedJson?.dataBasis, 120) || `${parsed.rangeDays} hari terakhir`,
      };

      res.json({
        insight,
        generatedAt: new Date().toISOString(),
        rangeDays: parsed.rangeDays,
      });
    } catch (err: any) {
      if (err instanceof SyntaxError) {
        res.status(502).json({error: 'Format analisis belum lengkap. Silakan coba lagi.'});
        return;
      }
      handleGroqError(res, err, 'Groq insights');
    }
  });

  app.post('/api/community-ai', aiRateLimit, async (req, res) => {
    const cfg = getGroqConfig();
    if (!cfg) {
      res.status(503).json({
        error: 'Cek fakta sedang belum tersedia saat ini. Coba lagi nanti ya.',
      });
      return;
    }

    const mode = req.body?.mode === 'ask' ? 'ask' : 'fact_check';
    const postContent = cleanText(req.body?.postContent, 600);
    const topic = cleanText(req.body?.topic, 32) || 'umum';
    const authorName = cleanText(req.body?.authorName, 60) || 'Sahabat Tide';
    const question = cleanText(req.body?.question, 300);

    if (!postContent) {
      res.status(400).json({error: 'Isi utas tidak boleh kosong.'});
      return;
    }
    if (mode === 'ask' && !question) {
      res.status(400).json({error: 'Tulis pertanyaanmu tentang utas ini dulu.'});
      return;
    }

    const rawReplies = Array.isArray(req.body?.replies) ? req.body.replies.slice(0, 12) : [];
    const repliesText = rawReplies
      .map((r: any) => {
        const who = cleanText(r?.authorName, 40) || 'Sahabat Tide';
        const msg = cleanText(r?.content, 300);
        return msg ? `- ${who}: ${msg}` : '';
      })
      .filter(Boolean)
      .join('\n');

    let safeImageUrl = '';
    const rawImg = typeof req.body?.imageData === 'string' ? req.body.imageData.trim() : '';
    if (rawImg && rawImg.length <= 450_000) {
      if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(rawImg)) {
        safeImageUrl = rawImg;
      }
    }

    const promptText = [
      `Topik utas: #${topic}`,
      `Penulis: ${authorName}`,
      `Isi utas: """${postContent}"""`,
      repliesText ? `Balasan komunitas:\n${repliesText}` : 'Balasan komunitas: (belum ada)',
      safeImageUrl ? 'Utas ini juga melampirkan gambar terlampir.' : '',
      mode === 'fact_check'
        ? [
            'Lakukan pengecekan fakta atau verifikasi kebenaran klaim kesehatan/informasi pada utas ini (dan gambar jika ada).',
            'Format jawaban persis seperti berikut:',
            'BARIS PERTAMA wajib persis salah satu label ini: VERDIK: Fakta Terdukung | VERDIK: Perlu Konteks | VERDIK: Mitos / Kurang Tepat | VERDIK: Pengalaman Pribadi',
            'BARIS BERIKUTNYA: Penjelasan ringkas, hangat, objektif, dan mudah dipahami dalam bahasa Indonesia (maksimal 3-4 kalimat singkat). Jika ada klaim medis, rujuk pengetahuan medis terpercaya dan ingatkan konsultasi tenaga medis bila perlu.',
          ].join('\n')
        : [
            `Pertanyaan pengguna tentang utas ini: "${question}"`,
            'Jawab pertanyaan pengguna berdasarkan isi utas, gambar (jika ada), dan informasi medis/umum terpercaya. Gunakan bahasa Indonesia yang hangat, ringkas, dan jelas (maksimal 4 kalimat).',
          ].join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n');

    const systemInstruction = [
      'Kamu adalah Asisten Fakta Tide yang objektif, hangat, dan berbasis bukti ilmiah.',
      'Verifikasi klaim fakta, kesehatan menstruasi, nutrisi, atau informasi umum di utas secara akurat dan hati-hati.',
      'Jangan mengarang sumber atau URL. Jangan pakai format markdown tebal/heading berlebihan agar rapi dibaca di ponsel.',
    ].join('\n');

    try {
      const userContent: GroqMessage['content'] = safeImageUrl
        ? [
            {type: 'image_url', image_url: {url: safeImageUrl}},
            {type: 'text', text: promptText},
          ]
        : promptText;

      const primaryModel = safeImageUrl
        ? process.env.GROQ_VISION_MODEL?.trim() || DEFAULT_GROQ_VISION_MODEL
        : process.env.GROQ_COMPOUND_MODEL?.trim() || DEFAULT_GROQ_COMPOUND_MODEL;

      let msg: GroqChoiceMessage;
      try {
        msg = await callGroqChat(cfg, {
          model: primaryModel,
          messages: [
            {role: 'system', content: systemInstruction},
            {role: 'user', content: userContent},
          ],
          temperature: 0.3,
          max_completion_tokens: 900,
        });
      } catch (primaryErr: any) {
        // Fallback to standard Groq chat model if compound/vision model is unavailable
        if (!safeImageUrl && primaryModel !== cfg.model && (primaryErr?.status === 400 || primaryErr?.status === 404)) {
          msg = await callGroqChat(cfg, {
            model: cfg.model,
            messages: [
              {role: 'system', content: systemInstruction},
              {role: 'user', content: promptText},
            ],
            temperature: 0.3,
            max_completion_tokens: 900,
          });
        } else {
          throw primaryErr;
        }
      }

      const rawOutput = typeof msg.content === 'string' ? msg.content.trim() : '';
      if (!rawOutput) {
        res.status(502).json({error: 'AI belum menghasilkan jawaban. Coba lagi sebentar.'});
        return;
      }

      const sourceMap = new Map<string, {url: string; title: string}>();
      for (const toolExec of msg.executed_tools ?? []) {
        for (const sr of toolExec?.search_results?.results ?? []) {
          if (typeof sr?.url === 'string' && sr.url) {
            try {
              const parsedUrl = new URL(sr.url);
              if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
                const cleanTitle =
                  cleanText(sr.title, 80) || parsedUrl.hostname.replace(/^www\./, '');
                sourceMap.set(sr.url, {url: sr.url, title: cleanTitle});
              }
            } catch {
              // ignore invalid URL
            }
          }
        }
      }

      let verdict: string | undefined;
      let answer = cleanAssistantOutput(rawOutput);
      if (mode === 'fact_check') {
        const lines = rawOutput.split('\n');
        const firstLine = lines[0]?.trim() || '';
        const vMatch = /^VERDIK:\s*(.+)$/i.exec(firstLine);
        if (vMatch) {
          verdict = cleanText(vMatch[1], 40);
          answer = cleanAssistantOutput(lines.slice(1).join('\n').trim() || rawOutput);
        }
      }

      res.json({
        mode,
        verdict,
        answer,
        sources: Array.from(sourceMap.values()).slice(0, 5),
      });
    } catch (err: any) {
      handleGroqError(res, err, 'Groq community AI');
    }
  });

  app.use(
    (
      err: any,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err?.type === 'entity.parse.failed') {
        res.status(400).json({error: 'Format permintaan JSON tidak valid.'});
        return;
      }
      if (err?.type === 'entity.too.large') {
        res.status(413).json({error: 'Ukuran data terlalu besar.'});
        return;
      }
      next(err);
    },
  );

  const resolveSeoOrigin = (req: express.Request): string => {
    const fromEnv = sanitizeBaseUrl(process.env.APP_URL || '');
    if (fromEnv) return fromEnv;
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const safeProto = proto === 'http' || proto === 'https' ? proto : 'https';
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || '')
      .split(',')[0]
      .trim();
    return sanitizeBaseUrl(host ? `${safeProto}://${host}` : '');
  };

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(resolveSeoOrigin(req)));
  });

  app.get('/sitemap.xml', (req, res) => {
    res.type('application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml(resolveSeoOrigin(req)));
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const cachedIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : '';
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {immutable: true, maxAge: '1y'}),
    );
    app.use(express.static(distDir, {index: false}));
    app.get('*', (req, res) => {
      if (!cachedIndexHtml) {
        res.status(404).send('Not Found');
        return;
      }
      const origin = resolveSeoOrigin(req);
      if (!origin) {
        res.type('text/html; charset=utf-8').send(cachedIndexHtml);
        return;
      }
      const canonical = resolveCanonicalUrl(origin, req.path || '/').replace(/"/g, '&quot;');
      const ogImg = buildAbsoluteAssetUrl(origin, '/og-tide.jpg').replace(/"/g, '&quot;');
      const logoImg = buildAbsoluteAssetUrl(origin, '/icon-512.png').replace(/"/g, '&quot;');
      const injected = cachedIndexHtml
        .replaceAll('content="/og-tide.jpg"', `content="${ogImg}"`)
        .replaceAll('"image": "/og-tide.jpg"', `"image": "${ogImg}"`)
        .replaceAll('"logo": "/icon-512.png"', `"logo": "${logoImg}"`)
        .replace(
          '</head>',
          `    <link rel="canonical" href="${canonical}" />\n    <meta property="og:url" content="${canonical}" />\n  </head>`,
        );
      res.type('text/html; charset=utf-8').send(injected);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tide server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
