// Konektor AI: OAuth 2.1 (PKCE + Dynamic Client Registration) dan server MCP (Streamable HTTP).
//
// Tanpa database tambahan: kode, token, dan client_id adalah data terenkripsi (AES-256-GCM)
// dengan CONNECTOR_SECRET. Data dibaca lewat Firestore REST memakai identitas pengguna itu
// sendiri, sehingga firestore.rules tetap berlaku dan tidak perlu service account.
import crypto from 'crypto';
import express from 'express';
import {
  applyConnectorChanges,
  cleanConnectorText,
  computeCycleSummary,
  CONNECTOR_DATE_RE,
  CONNECTOR_TOOLS,
  handleMcpJsonRpc,
  sanitizeConnectorSnapshot,
  sanitizeDailyLog,
  todayInTimeZone,
  type ConnectorChange,
} from '../lib/connector';

export type ConnectorOptions = {
  secret: string;
  appUrl: string;
  firebase: {apiKey: string; projectId: string; firestoreDatabaseId: string};
  extraRedirectHosts?: string[];
  search: (query: string) => Promise<unknown>;
  fetchImpl?: typeof fetch;
};

type Grant = {
  uid: string;
  rt: string; // refresh token Firebase
  scope: string;
  tz: string;
  cid: string; // hash client_id
  gat: number; // waktu pengguna memberi izin (ms)
};

const SCOPES = ['tide.read', 'tide.write'];
const WRITE_TOOLS = new Set(['log_daily_entry', 'start_period', 'end_period']);
const DEFAULT_REDIRECT_HOSTS = ['claude.ai', 'claude.com', 'chatgpt.com', 'localhost', '127.0.0.1'];
const ACCESS_TTL = 60 * 60 * 1000;
const REFRESH_TTL = 30 * 24 * 60 * 60 * 1000;
const CODE_TTL = 2 * 60 * 1000;
const REQUEST_TTL = 15 * 60 * 1000;
const MAX_PENDING = 200;

class AuthError extends Error {}

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('base64url');

export function configuredBaseUrl(raw: string | undefined): string {
  try {
    const u = new URL(String(raw || '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.origin : '';
  } catch {
    return '';
  }
}

function makeSealer(secret: string) {
  const key = Buffer.from(crypto.hkdfSync('sha256', secret, 'tide', 'connector-v1', 32));
  return {
    seal(type: string, data: object, ttlMs?: number): string {
      const iv = crypto.randomBytes(12);
      const c = crypto.createCipheriv('aes-256-gcm', key, iv);
      c.setAAD(Buffer.from(type));
      const body = JSON.stringify({...data, exp: ttlMs ? Date.now() + ttlMs : 0});
      const enc = Buffer.concat([c.update(body, 'utf8'), c.final()]);
      return `tide_${type}_${Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url')}`;
    },
    open<T>(type: string, token: unknown): T | null {
      const prefix = `tide_${type}_`;
      if (typeof token !== 'string' || !token.startsWith(prefix) || token.length > 8000) return null;
      try {
        const raw = Buffer.from(token.slice(prefix.length), 'base64url');
        const d = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12), {authTagLength: 16});
        d.setAAD(Buffer.from(type));
        d.setAuthTag(raw.subarray(12, 28));
        const out = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'));
        return out.exp && out.exp < Date.now() ? null : (out as T);
      } catch {
        return null;
      }
    },
  };
}

// ---- Firestore REST ---------------------------------------------------------

function toValue(v: unknown): any {
  if (v === null || v === undefined) return {nullValue: null};
  if (typeof v === 'boolean') return {booleanValue: v};
  if (typeof v === 'number') return Number.isInteger(v) ? {integerValue: String(v)} : {doubleValue: v};
  if (typeof v === 'string') return {stringValue: v};
  if (Array.isArray(v)) return {arrayValue: {values: v.map(toValue)}};
  return {mapValue: {fields: toFields(v as Record<string, unknown>)}};
}
const toFields = (o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toValue(v)]));

function fromValue(v: any): any {
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  if ('mapValue' in v) return fromFields(v.mapValue.fields || {});
  return null;
}
const fromFields = (f: Record<string, any>): Record<string, any> =>
  Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromValue(v)]));

type Inbox = {
  revokedAt: number; // diisi aplikasi (jam server Firestore); server hanya membaca
  changes: ConnectorChange[];
  links: Record<string, number>;
};

export function createConnector(opts: ConnectorOptions) {
  const enabled = opts.secret.length >= 32;
  const sealer = makeSealer(opts.secret || 'disabled');
  const http = opts.fetchImpl ?? fetch;
  const appUrl = configuredBaseUrl(opts.appUrl);
  const redirectHosts = new Set([...DEFAULT_REDIRECT_HOSTS, ...(opts.extraRedirectHosts || [])]);
  const usedCodes = new Map<string, number>();
  const idTokens = new Map<string, {idToken: string; uid: string; rt: string; exp: number}>();

  const baseUrl = (req: express.Request) => appUrl || `${req.protocol}://${req.get('host')}`;

  async function exchangeFirebase(refreshToken: string) {
    const cacheKey = sha(refreshToken);
    const hit = idTokens.get(cacheKey);
    if (hit && hit.exp > Date.now()) return hit;
    const res = await http(
      `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(opts.firebase.apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          // Untuk API key Firebase yang dibatasi per domain.
          ...(appUrl ? {Referer: `${appUrl}/`} : {}),
        },
        body: new URLSearchParams({grant_type: 'refresh_token', refresh_token: refreshToken}).toString(),
        signal: AbortSignal.timeout(8000),
      },
    );
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.id_token) {
      // 400 = token dicabut/akun nonaktif. Selain itu kemungkinan gangguan atau salah konfigurasi.
      if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(json?.error?.message || '')) {
        throw new AuthError('Sesi Tide berakhir.');
      }
      throw new Error(`Firebase token exchange gagal (${res.status})`);
    }
    const out = {
      idToken: String(json.id_token),
      uid: String(json.user_id),
      rt: String(json.refresh_token || refreshToken),
      exp: Date.now() + 45 * 60 * 1000,
    };
    if (idTokens.size > 500) idTokens.clear();
    idTokens.set(cacheKey, out);
    return out;
  }

  const docUrl = (path: string) =>
    `https://firestore.googleapis.com/v1/projects/${opts.firebase.projectId}/databases/${opts.firebase.firestoreDatabaseId}/documents/${path}`;

  async function getDoc(path: string, idToken: string) {
    const res = await http(docUrl(path), {
      headers: {Authorization: `Bearer ${idToken}`},
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Firestore GET ${res.status} (cek firestore.rules sudah di-deploy)`);
    const json: any = await res.json();
    return {data: fromFields(json.fields || {}), updateTime: String(json.updateTime || '')};
  }

  const inboxPath = (uid: string) => `users/${encodeURIComponent(uid)}/private/connector`;

  async function readInbox(uid: string, idToken: string) {
    const doc = await getDoc(inboxPath(uid), idToken);
    const d = doc?.data || {};
    const inbox: Inbox = {
      revokedAt: d.revokedAt ? Date.parse(d.revokedAt) || 0 : 0,
      changes: Array.isArray(d.changes) ? d.changes : [],
      links: d.links && typeof d.links === 'object' ? d.links : {},
    };
    return {inbox, updateTime: doc?.updateTime};
  }

  // Tulis dengan precondition agar dua penulisan bersamaan tidak saling menimpa.
  async function updateInbox(uid: string, idToken: string, mutate: (inbox: Inbox) => void) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const {inbox, updateTime} = await readInbox(uid, idToken);
      mutate(inbox);
      // updateMask: hanya changes & links yang ditulis, revokedAt tidak tersentuh.
      const condition =
        'updateMask.fieldPaths=changes&updateMask.fieldPaths=links&' +
        (updateTime ? `currentDocument.updateTime=${encodeURIComponent(updateTime)}` : 'currentDocument.exists=false');
      const res = await http(`${docUrl(inboxPath(uid))}?${condition}`, {
        method: 'PATCH',
        headers: {Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json'},
        body: JSON.stringify({fields: toFields({changes: inbox.changes, links: inbox.links})}),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return;
      if (res.status !== 409 && res.status !== 400 && res.status !== 412) {
        throw new Error(`Firestore PATCH ${res.status}`);
      }
    }
    throw new Error('Penyimpanan sedang sibuk, coba lagi.');
  }

  /** Validasi token + cek apakah pengguna sudah menekan "Putuskan" di Tide. */
  async function openSession(grant: Grant) {
    const fb = await exchangeFirebase(grant.rt);
    if (fb.uid !== grant.uid) throw new AuthError('Sesi tidak cocok.');
    const {inbox} = await readInbox(fb.uid, fb.idToken);
    if (grant.gat <= inbox.revokedAt) throw new AuthError('Akses sudah diputus.');
    return {fb, inbox};
  }

  type Session = Awaited<ReturnType<typeof openSession>>;

  async function runTool(grant: Grant, session: Session, name: string, args: Record<string, unknown>) {
    const fail = (error: string) => ({isError: true, data: {error}});
    if (name === 'search_health_web') {
      const query = cleanConnectorText(args.query, 200);
      return query ? {data: await opts.search(query)} : fail('Kata kunci pencarian kosong.');
    }
    if (WRITE_TOOLS.has(name) && !grant.scope.split(' ').includes('tide.write')) {
      return fail('Pengguna hanya mengizinkan membaca. Hubungkan ulang dan centang izin mencatat.');
    }
    const state = await getDoc(`users/${encodeURIComponent(grant.uid)}/data/state`, session.fb.idToken);
    const today = todayInTimeZone(grant.tz);
    const merged = applyConnectorChanges(state?.data || {}, session.inbox.changes);
    const snap = sanitizeConnectorSnapshot({...merged, today});

    if (name === 'get_cycle_summary') {
      return {data: {...computeCycleSummary(snap), pendingChangesCount: session.inbox.changes.length}};
    }
    if (name === 'list_recent_logs') {
      const n = Number(args.limit);
      const limit = Number.isFinite(n) ? Math.min(30, Math.max(1, Math.round(n))) : 14;
      const logs = Object.entries(snap.logs)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, limit)
        .map(([date, entry]) => ({date, ...entry}));
      return {data: {today, count: logs.length, logs}};
    }

    const date = typeof args.date === 'string' && CONNECTOR_DATE_RE.test(args.date) ? args.date : '';
    const parsed = date ? new Date(`${date}T00:00:00Z`) : null;
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      return fail('Tanggal wajib valid dengan format YYYY-MM-DD.');
    }
    if (date > today) return fail(`Tanggal tidak boleh setelah hari ini (${today}).`);

    let change: ConnectorChange;
    const meta = {id: crypto.randomBytes(9).toString('hex'), date, createdAt: new Date().toISOString()};
    if (name === 'log_daily_entry') {
      const entry = sanitizeDailyLog(args);
      if (!entry) return fail('Minimal isi satu data harian yang valid.');
      change = {...meta, kind: 'log', payload: entry};
    } else if (name === 'start_period') {
      change = {...meta, kind: 'start_period', payload: {}};
    } else if (name === 'end_period') {
      if (!snap.periods.some((p) => !p.end && p.start <= date)) {
        return fail('Tidak ada haid aktif yang bisa diakhiri pada tanggal itu.');
      }
      change = {...meta, kind: 'end_period', payload: {}};
    } else {
      return fail(`Tool tidak dikenali: ${name}`);
    }
    if (session.inbox.changes.length >= MAX_PENDING) {
      return fail('Antrean perubahan penuh. Minta pengguna membuka aplikasi Tide dulu.');
    }
    await updateInbox(grant.uid, session.fb.idToken, (inbox) => {
      inbox.changes.push(change);
    });
    return {data: {ok: true, date, note: 'Tersimpan. Muncul di aplikasi Tide saat dibuka.'}};
  }

  // ---- OAuth ----------------------------------------------------------------

  function allowedRedirect(uri: unknown): URL | null {
    if (typeof uri !== 'string' || uri.length > 500) return null;
    try {
      const u = new URL(uri);
      const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
      if (u.hash || u.username || u.password) return null;
      if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return null;
      return redirectHosts.has(u.hostname) ? u : null;
    } catch {
      return null;
    }
  }

  // Klien native (mis. Claude Code) memakai port loopback yang berubah-ubah.
  const portless = (uri: string) => uri.replace(/^(http:\/\/(?:localhost|127\.0\.0\.1)):\d+/, '$1');

  type Client = {uris: string[]; name: string; method: string};
  const clientSecretFor = (clientId: string) =>
    crypto.createHmac('sha256', opts.secret).update(`client:${clientId}`).digest('base64url');

  function issueTokens(grant: Grant) {
    const {uid, rt, scope, tz, cid, gat} = grant;
    const g = {uid, rt, scope, tz, cid, gat};
    return {
      token_type: 'Bearer',
      access_token: sealer.seal('at', g, ACCESS_TTL),
      expires_in: ACCESS_TTL / 1000,
      refresh_token: sealer.seal('rt', g, REFRESH_TTL),
      scope,
    };
  }

  function rateLimit(max: number, keyOf: (req: express.Request) => string) {
    const hits = new Map<string, {n: number; reset: number}>();
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const now = Date.now();
      if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
      const key = keyOf(req);
      const h = hits.get(key);
      if (!h || h.reset <= now) hits.set(key, {n: 1, reset: now + 60_000});
      else if (++h.n > max) {
        res.status(429).json({error: 'Terlalu banyak permintaan. Coba lagi sebentar.'});
        return;
      }
      next();
    };
  }

  const router = express.Router();
  const ip = (req: express.Request) => req.ip || 'unknown';
  const oauthLimit = rateLimit(120, ip);
  // Banyak pengguna datang dari IP penyedia AI yang sama, jadi MCP dibatasi per token.
  const mcpLimit = rateLimit(90, (req) => (req.headers.authorization ? sha(req.headers.authorization) : ip(req)));

  // Endpoint berbasis token (tanpa cookie) aman diberi CORS terbuka untuk klien berbasis browser.
  router.use(['/api/mcp', '/oauth/token', '/oauth/register', '/.well-known'], (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Protocol-Version, Mcp-Session-Id');
    res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');
    if (req.method === 'OPTIONS') res.status(204).end();
    else next();
  });

  router.get('/api/connector/info', oauthLimit, (req, res) => {
    const url = `${baseUrl(req)}/api/mcp`;
    res.json({
      name: 'Tide Connector',
      ready: enabled,
      endpoints: {mcp: url},
      platforms: [
        {id: 'claude', name: 'Claude', protocol: 'Konektor kustom (MCP)', url, ready: enabled},
        {id: 'chatgpt', name: 'ChatGPT', protocol: 'Server MCP kustom', url, ready: enabled},
        {id: 'gemini', name: 'Gemini', protocol: 'MCP kustom (eksperimental)', url, ready: enabled},
      ],
      tools: CONNECTOR_TOOLS.map((t) => ({name: t.name, description: t.description})),
    });
  });

  router.use(['/api/mcp', '/oauth', '/.well-known/oauth-protected-resource', '/.well-known/oauth-authorization-server'], (_req, res, next) => {
    if (enabled) next();
    else res.status(503).json({error: 'Konektor AI belum disiapkan (CONNECTOR_SECRET kosong atau < 32 karakter).'});
  });

  router.get(
    ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/api/mcp'],
    (req, res) => {
      const base = baseUrl(req);
      res.json({
        resource: `${base}/api/mcp`,
        authorization_servers: [base],
        scopes_supported: SCOPES,
        bearer_methods_supported: ['header'],
        resource_name: 'Tide',
      });
    },
  );

  router.get('/.well-known/oauth-authorization-server', (req, res) => {
    const base = baseUrl(req);
    res.json({
      issuer: base,
      authorization_endpoint: `${base}/oauth/authorize`,
      token_endpoint: `${base}/oauth/token`,
      registration_endpoint: `${base}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
      scopes_supported: SCOPES,
    });
  });

  const json = express.json({limit: '32kb'});

  router.post('/oauth/register', oauthLimit, json, (req, res) => {
    const uris: unknown[] = Array.isArray(req.body?.redirect_uris) ? req.body.redirect_uris : [];
    if (!uris.length || uris.length > 5 || !uris.every((u) => allowedRedirect(u))) {
      res.status(400).json({
        error: 'invalid_redirect_uri',
        error_description: 'redirect_uri tidak diizinkan. Tambahkan host-nya ke CONNECTOR_REDIRECT_HOSTS.',
      });
      return;
    }
    const requested = String(req.body?.token_endpoint_auth_method || 'none');
    const method = ['client_secret_post', 'client_secret_basic'].includes(requested) ? requested : 'none';
    const name = cleanConnectorText(req.body?.client_name, 60) || 'Aplikasi AI';
    const clientId = sealer.seal('cid', {uris: uris as string[], name, method} satisfies Client);
    res.status(201).json({
      client_id: clientId,
      client_name: name,
      redirect_uris: uris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: method,
      ...(method !== 'none' ? {client_secret: clientSecretFor(clientId), client_secret_expires_at: 0} : {}),
    });
  });

  router.get('/oauth/authorize', oauthLimit, (req, res) => {
    const q = req.query as Record<string, string>;
    const client = sealer.open<Client>('cid', q.client_id);
    const redirect = allowedRedirect(q.redirect_uri);
    if (!client || !redirect || !client.uris.some((u) => portless(u) === portless(q.redirect_uri))) {
      // Jangan redirect ke alamat yang belum tervalidasi.
      res.status(400).type('text/plain').send('Permintaan sambungan tidak valid: client_id atau redirect_uri tidak dikenali.');
      return;
    }
    const back = (error: string) => {
      redirect.searchParams.set('error', error);
      if (q.state) redirect.searchParams.set('state', q.state);
      res.redirect(302, redirect.toString());
    };
    if (q.response_type !== 'code') return back('unsupported_response_type');
    if (q.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(q.code_challenge || '')) {
      return back('invalid_request');
    }
    const asked = String(q.scope || '').split(' ').filter((s) => SCOPES.includes(s));
    const request = sealer.seal(
      'req',
      {
        cid: sha(q.client_id),
        ru: q.redirect_uri,
        cc: q.code_challenge,
        state: String(q.state || '').slice(0, 1000),
        scopes: asked.length ? asked : SCOPES,
        name: client.name,
      },
      REQUEST_TTL,
    );
    res.redirect(302, `/sambungkan?request=${encodeURIComponent(request)}`);
  });

  type AuthRequest = {cid: string; ru: string; cc: string; state: string; scopes: string[]; name: string};

  router.get('/oauth/request', oauthLimit, (req, res) => {
    const r = sealer.open<AuthRequest>('req', req.query.request);
    if (!r) {
      res.status(400).json({error: 'Permintaan kedaluwarsa. Ulangi dari aplikasi AI kamu.'});
      return;
    }
    res.json({clientName: r.name, redirectHost: new URL(r.ru).host, canWrite: r.scopes.includes('tide.write')});
  });

  // Dipanggil halaman izin. Bukti identitas = refresh token Firebase milik pengguna yang login,
  // yang tidak bisa dimiliki situs lain, sehingga tidak bisa dipalsukan lewat CSRF.
  router.post('/oauth/approve', oauthLimit, json, async (req, res) => {
    const r = sealer.open<AuthRequest>('req', req.body?.request);
    const rt = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    if (!r || !rt || rt.length > 3000) {
      res.status(400).json({error: 'Permintaan kedaluwarsa. Ulangi dari aplikasi AI kamu.'});
      return;
    }
    try {
      const fb = await exchangeFirebase(rt);
      const scopes = r.scopes.filter((s) => s !== 'tide.write' || req.body?.allowWrite === true);
      const code = sealer.seal(
        'code',
        {
          uid: fb.uid,
          rt: fb.rt,
          scope: (scopes.length ? scopes : ['tide.read']).join(' '),
          tz: cleanConnectorText(req.body?.timeZone, 60) || 'Asia/Jakarta',
          cid: r.cid,
          ru: r.ru,
          cc: r.cc,
          gat: Date.now(),
        },
        CODE_TTL,
      );
      const redirect = new URL(r.ru);
      redirect.searchParams.set('code', code);
      if (r.state) redirect.searchParams.set('state', r.state);
      res.json({redirectTo: redirect.toString()});
    } catch (err) {
      console.error('Connector approve failed:', (err as Error).message);
      res.status(err instanceof AuthError ? 401 : 502).json({error: 'Gagal memverifikasi akun Tide. Coba masuk ulang.'});
    }
  });

  router.post('/oauth/token', oauthLimit, express.urlencoded({extended: false, limit: '32kb'}), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const b = (req.body || {}) as Record<string, string>;
    const bad = (error = 'invalid_grant', status = 400) => void res.status(status).json({error});

    let clientId = String(b.client_id || '');
    let secret = String(b.client_secret || '');
    const basic = /^Basic\s+(.+)$/i.exec(req.headers.authorization || '');
    if (basic) {
      const [id, ...rest] = Buffer.from(basic[1], 'base64').toString().split(':');
      clientId = decodeURIComponent(id);
      secret = decodeURIComponent(rest.join(':'));
    }
    const client = sealer.open<Client>('cid', clientId);
    if (!client) return bad('invalid_client', 401);
    if (client.method !== 'none') {
      const want = Buffer.from(clientSecretFor(clientId));
      const got = Buffer.from(secret);
      if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return bad('invalid_client', 401);
    }

    try {
      if (b.grant_type === 'authorization_code') {
        const c = sealer.open<Grant & {ru: string; cc: string}>('code', b.code);
        if (!c || c.cid !== sha(clientId) || c.ru !== b.redirect_uri) return bad();
        if (sha(String(b.code_verifier || '')) !== c.cc) return bad();
        const now = Date.now();
        for (const [k, exp] of usedCodes) if (exp < now) usedCodes.delete(k);
        const codeKey = sha(b.code);
        if (usedCodes.has(codeKey)) return bad();
        usedCodes.set(codeKey, now + CODE_TTL);
        const session = await openSession(c);
        const host = new URL(c.ru).hostname;
        const platform = host.startsWith('claude.') ? 'claude' : host === 'chatgpt.com' ? 'chatgpt' : /google/.test(host) ? 'gemini' : 'lainnya';
        await updateInbox(c.uid, session.fb.idToken, (inbox) => {
          inbox.links[platform] = c.gat;
        });
        res.json(issueTokens(c));
        return;
      }
      if (b.grant_type === 'refresh_token') {
        const g = sealer.open<Grant>('rt', b.refresh_token);
        if (!g || g.cid !== sha(clientId)) return bad();
        const session = await openSession(g);
        res.json(issueTokens({...g, rt: session.fb.rt}));
        return;
      }
      bad('unsupported_grant_type');
    } catch (err) {
      if (err instanceof AuthError) return bad();
      console.error('Connector token failed:', (err as Error).message);
      bad('temporarily_unavailable', 503);
    }
  });

  // ---- MCP ------------------------------------------------------------------

  function challenge(req: express.Request, res: express.Response, invalid: boolean) {
    res.setHeader(
      'WWW-Authenticate',
      `Bearer resource_metadata="${baseUrl(req)}/.well-known/oauth-protected-resource/api/mcp", scope="${SCOPES.join(' ')}"${invalid ? ', error="invalid_token"' : ''}`,
    );
    res.status(401).json({error: 'Perlu izin. Hubungkan akun Tide dari aplikasi AI kamu.'});
  }

  router.all('/api/mcp', mcpLimit, json, async (req, res) => {
    const token = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1]?.trim();
    const grant = token ? sealer.open<Grant>('at', token) : null;
    if (!grant) return challenge(req, res, Boolean(token));
    // Server tanpa sesi: tidak ada stream SSE (GET) maupun penghapusan sesi (DELETE).
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      res.status(405).end();
      return;
    }
    try {
      const session = await openSession(grant);
      const outcome = await handleMcpJsonRpc(req.body, (name, args) => runTool(grant, session, name, args));
      if (outcome.body === null) res.status(outcome.status).end();
      else res.status(outcome.status).json(outcome.body);
    } catch (err) {
      if (err instanceof AuthError) return challenge(req, res, true);
      console.error('MCP request failed:', (err as Error).message);
      res.status(502).json({
        jsonrpc: '2.0',
        id: req.body?.id ?? null,
        error: {code: -32603, message: 'Tide sedang tidak bisa mengakses data.'},
      });
    }
  });

  return {router, enabled};
}
