import fs from 'fs';
import path from 'path';

export type GroqKeySource = 'file' | 'env_list' | 'env_single';

export interface GroqKeyEntry {
  id: string;
  label: string;
  key: string;
  source: GroqKeySource;
}

export interface GroqKeyState {
  entry: GroqKeyEntry;
  cooldownUntil: number;
  authFailedUntil: number;
  remainingRequests: number | null;
  limitRequests: number | null;
  resetRequestsAt: number;
  remainingTokens: number | null;
  limitTokens: number | null;
  resetTokensAt: number;
  lastUsedAt: number;
  lastErrorStatus: number | null;
}

export interface GroqKeyPoolSummary {
  totalKeys: number;
  healthyKeys: number;
  coolingDownKeys: number;
  authFailedKeys: number;
  sources: GroqKeySource[];
  activeFile: string | null;
}

const DEFAULT_KEYS_FILENAME = 'groq-keys.json';
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 60_000;
const DAILY_LIMIT_COOLDOWN_MS = 10 * 60_000;
const MAX_COOLDOWN_MS = 30 * 60_000;
const AUTH_ERROR_COOLDOWN_MS = 5 * 60_000;

function isUsableApiKey(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.length < 12) return false;
  if (/^(GANTI_|YOUR_|EXAMPLE|PLACEHOLDER|REPLACE_|TODO)/i.test(trimmed)) return false;
  if (trimmed.startsWith('<') && trimmed.endsWith('>')) return false;
  return true;
}

export function parseGroqDurationMs(raw?: string | null): number {
  if (!raw) return 0;
  const text = raw.trim().toLowerCase();
  if (!text) return 0;

  if (/^\d+(\.\d+)?$/.test(text)) {
    return Math.max(0, Math.round(Number(text) * 1000));
  }

  let totalMs = 0;
  const re = /(\d+(?:\.\d+)?)(ms|h|m|s)/g;
  let matched = false;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    matched = true;
    const val = Number(m[1]);
    const unit = m[2];
    if (unit === 'ms') totalMs += val;
    else if (unit === 's') totalMs += val * 1000;
    else if (unit === 'm') totalMs += val * 60_000;
    else if (unit === 'h') totalMs += val * 3_600_000;
  }
  return matched ? Math.max(0, Math.round(totalMs)) : 0;
}

export function parseRetryAfterMs(raw?: string | null, now = Date.now()): number {
  if (!raw) return 0;
  const text = raw.trim();
  if (!text) return 0;
  if (/^\d+(\.\d+)?$/.test(text)) {
    return Math.max(0, Math.round(Number(text) * 1000));
  }
  const dateMs = Date.parse(text);
  if (Number.isFinite(dateMs)) {
    return Math.max(0, dateMs - now);
  }
  return 0;
}

function parseOptionalCount(raw?: string | null): number | null {
  if (raw == null || raw.trim() === '') return null;
  const num = Number(raw.trim());
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function parseGroqKeysJson(parsed: unknown): Array<{label: string; key: string}> {
  const rawItems: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as any).keys)
      ? (parsed as any).keys
      : [];

  const result: Array<{label: string; key: string}> = [];
  rawItems.forEach((item, idx) => {
    if (typeof item === 'string') {
      if (isUsableApiKey(item)) {
        result.push({label: `json-${idx + 1}`, key: item.trim()});
      }
      return;
    }
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      if (obj.enabled === false) return;
      const rawKey = obj.key ?? obj.apiKey ?? obj.api_key;
      if (!isUsableApiKey(rawKey)) return;
      const rawLabel = typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : `json-${idx + 1}`;
      result.push({label: rawLabel.slice(0, 48), key: rawKey.trim()});
    }
  });
  return result;
}

export function resolveSafeKeysFilePath(rootDir: string, configured?: string): string | null {
  const safeRoot = path.resolve(rootDir);
  const rawName = (configured ?? '').trim() || DEFAULT_KEYS_FILENAME;
  const resolved = path.resolve(safeRoot, rawName);
  if (resolved !== safeRoot && !resolved.startsWith(safeRoot + path.sep)) {
    return null;
  }
  return resolved;
}

export function shouldRotateGroqKey(status: number, errText?: string): boolean {
  if (status === 429 || status === 401 || status === 403) return true;
  if (status >= 500) return true;
  return /rate[_\s-]?limit|quota|insufficient|exceeded|tokens?\s+per|requests?\s+per|invalid[_\s-]?api[_\s-]?key|api[_\s-]?key.*expired/i.test(
    errText || '',
  );
}

function getHeader(headers: Headers | Record<string, string | undefined> | undefined, name: string): string | null {
  if (!headers) return null;
  if (typeof (headers as Headers).get === 'function') {
    return (headers as Headers).get(name);
  }
  const rec = headers as Record<string, string | undefined>;
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(rec)) {
    if (k.toLowerCase() === lower && typeof v === 'string') return v;
  }
  return null;
}

function refreshKeyState(state: GroqKeyState, now: number): void {
  if (state.resetRequestsAt > 0 && now >= state.resetRequestsAt) {
    state.remainingRequests = state.limitRequests;
    state.resetRequestsAt = 0;
  }
  if (state.resetTokensAt > 0 && now >= state.resetTokensAt) {
    state.remainingTokens = state.limitTokens;
    state.resetTokensAt = 0;
  }
  if (state.cooldownUntil > 0 && now >= state.cooldownUntil) {
    state.cooldownUntil = 0;
  }
  if (state.authFailedUntil > 0 && now >= state.authFailedUntil) {
    state.authFailedUntil = 0;
  }
}

export function computeFullnessRatio(state: GroqKeyState): number {
  const ratios: number[] = [];
  if (state.remainingRequests !== null) {
    if (state.remainingRequests <= 0) ratios.push(0);
    else if (state.limitRequests && state.limitRequests > 0) {
      ratios.push(Math.min(1, state.remainingRequests / state.limitRequests));
    }
  }
  if (state.remainingTokens !== null) {
    if (state.remainingTokens <= 0) ratios.push(0);
    else if (state.limitTokens && state.limitTokens > 0) {
      ratios.push(Math.min(1, state.remainingTokens / state.limitTokens));
    }
  }
  if (ratios.length === 0) return 1;
  return Math.min(...ratios);
}

export interface GroqKeyPoolOptions {
  rootDir?: string;
  env?: Record<string, string | undefined>;
  staticKeys?: Array<{label?: string; key: string; source?: GroqKeySource}>;
  now?: () => number;
}

export class GroqKeyPool {
  private readonly rootDir: string;
  private readonly env: Record<string, string | undefined>;
  private readonly staticKeys?: Array<{label?: string; key: string; source?: GroqKeySource}>;
  private readonly nowFn: () => number;
  private states = new Map<string, GroqKeyState>();
  private lastFilePath: string | null = null;
  private lastFileMtime = -1;
  private lastEnvSig = '';
  private activeFile: string | null = null;

  constructor(options: GroqKeyPoolOptions = {}) {
    this.rootDir = options.rootDir ?? process.cwd();
    this.env = options.env ?? process.env;
    this.staticKeys = options.staticKeys;
    this.nowFn = options.now ?? Date.now;
    this.reloadIfChanged();
  }

  private createState(entry: GroqKeyEntry): GroqKeyState {
    return {
      entry,
      cooldownUntil: 0,
      authFailedUntil: 0,
      remainingRequests: null,
      limitRequests: null,
      resetRequestsAt: 0,
      remainingTokens: null,
      limitTokens: null,
      resetTokensAt: 0,
      lastUsedAt: 0,
      lastErrorStatus: null,
    };
  }

  public reloadIfChanged(): void {
    const entries: GroqKeyEntry[] = [];
    const seen = new Set<string>();
    const add = (label: string, key: string, source: GroqKeySource) => {
      if (!isUsableApiKey(key)) return;
      const trimmed = key.trim();
      if (seen.has(trimmed)) return;
      seen.add(trimmed);
      entries.push({
        id: `k${entries.length + 1}`,
        label,
        key: trimmed,
        source,
      });
    };

    if (this.staticKeys) {
      this.staticKeys.forEach((item, idx) => {
        add(item.label?.trim() || `key-${idx + 1}`, item.key, item.source ?? 'env_list');
      });
      this.syncStates(entries);
      return;
    }

    const filePath = resolveSafeKeysFilePath(this.rootDir, this.env.GROQ_KEYS_FILE);
    let fileMtime = -1;
    let fileExists = false;
    if (filePath) {
      try {
        const stat = fs.statSync(filePath);
        if (stat.isFile()) {
          fileExists = true;
          fileMtime = stat.mtimeMs;
        }
      } catch {
        fileExists = false;
      }
    }

    const envSig = `${this.env.GROQ_API_KEYS || ''}\u0000${this.env.GROQ_API_KEY || ''}\u0000${this.env.GROQ_KEYS_FILE || ''}`;
    if (
      this.states.size > 0 &&
      filePath === this.lastFilePath &&
      fileMtime === this.lastFileMtime &&
      envSig === this.lastEnvSig
    ) {
      return;
    }

    this.lastFilePath = filePath;
    this.lastFileMtime = fileMtime;
    this.lastEnvSig = envSig;
    this.activeFile = fileExists && filePath ? path.basename(filePath) : null;

    if (fileExists && filePath) {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        for (const item of parseGroqKeysJson(parsed)) {
          add(item.label, item.key, 'file');
        }
      } catch (err: any) {
        console.warn('Gagal membaca file daftar kunci Groq:', path.basename(filePath), err?.message || 'format JSON tidak valid');
      }
    }

    const rawList = this.env.GROQ_API_KEYS || '';
    if (rawList.trim()) {
      rawList
        .split(/[\s,;]+/)
        .filter(Boolean)
        .forEach((k, idx) => add(`env-${idx + 1}`, k, 'env_list'));
    }

    if (this.env.GROQ_API_KEY?.trim()) {
      add('utama', this.env.GROQ_API_KEY, 'env_single');
    }

    this.syncStates(entries);
  }

  private syncStates(entries: GroqKeyEntry[]): void {
    const next = new Map<string, GroqKeyState>();
    for (const entry of entries) {
      const existing = this.states.get(entry.key);
      if (existing) {
        existing.entry = entry;
        next.set(entry.key, existing);
      } else {
        next.set(entry.key, this.createState(entry));
      }
    }
    this.states = next;
  }

  public getOrderedCandidates(now = this.nowFn()): GroqKeyState[] {
    this.reloadIfChanged();
    const all = Array.from(this.states.values());
    for (const s of all) refreshKeyState(s, now);

    const healthy: GroqKeyState[] = [];
    const cooling: GroqKeyState[] = [];
    const authFailed: GroqKeyState[] = [];

    for (const s of all) {
      if (s.authFailedUntil > now) authFailed.push(s);
      else if (s.cooldownUntil > now) cooling.push(s);
      else healthy.push(s);
    }

    // Check recovered & healthy keys first, preferring the fullest remaining quota
    healthy.sort((a, b) => {
      const diff = computeFullnessRatio(b) - computeFullnessRatio(a);
      if (Math.abs(diff) > 0.001) return diff;
      const aTokens = a.remainingTokens ?? Number.MAX_SAFE_INTEGER;
      const bTokens = b.remainingTokens ?? Number.MAX_SAFE_INTEGER;
      if (aTokens !== bTokens) return bTokens - aTokens;
      const aReqs = a.remainingRequests ?? Number.MAX_SAFE_INTEGER;
      const bReqs = b.remainingRequests ?? Number.MAX_SAFE_INTEGER;
      if (aReqs !== bReqs) return bReqs - aReqs;
      return a.lastUsedAt - b.lastUsedAt;
    });

    // Fallback order if every key is currently cooling down: earliest recovery first
    cooling.sort((a, b) => a.cooldownUntil - b.cooldownUntil || a.lastUsedAt - b.lastUsedAt);
    authFailed.sort((a, b) => a.authFailedUntil - b.authFailedUntil);

    return [...healthy, ...cooling, ...authFailed];
  }

  public recordHeaders(
    apiKey: string,
    headers: Headers | Record<string, string | undefined> | undefined,
    now = this.nowFn(),
  ): void {
    const state = this.states.get(apiKey);
    if (!state || !headers) return;

    const limitReqs = parseOptionalCount(getHeader(headers, 'x-ratelimit-limit-requests'));
    const remReqs = parseOptionalCount(getHeader(headers, 'x-ratelimit-remaining-requests'));
    const resetReqsMs = parseGroqDurationMs(getHeader(headers, 'x-ratelimit-reset-requests'));

    const limitToks = parseOptionalCount(getHeader(headers, 'x-ratelimit-limit-tokens'));
    const remToks = parseOptionalCount(getHeader(headers, 'x-ratelimit-remaining-tokens'));
    const resetToksMs = parseGroqDurationMs(getHeader(headers, 'x-ratelimit-reset-tokens'));

    if (limitReqs !== null) state.limitRequests = limitReqs;
    if (remReqs !== null) state.remainingRequests = remReqs;
    if (resetReqsMs > 0) state.resetRequestsAt = now + resetReqsMs;

    if (limitToks !== null) state.limitTokens = limitToks;
    if (remToks !== null) state.remainingTokens = remToks;
    if (resetToksMs > 0) state.resetTokensAt = now + resetToksMs;

    if (
      (state.remainingRequests === 0 && state.resetRequestsAt > now) ||
      (state.remainingTokens === 0 && state.resetTokensAt > now)
    ) {
      const waitUntil = Math.max(
        state.remainingRequests === 0 ? state.resetRequestsAt : 0,
        state.remainingTokens === 0 ? state.resetTokensAt : 0,
      );
      if (waitUntil > now) {
        state.cooldownUntil = Math.min(now + MAX_COOLDOWN_MS, Math.max(state.cooldownUntil, waitUntil));
      }
    }
  }

  public recordSuccess(
    apiKey: string,
    headers?: Headers | Record<string, string | undefined>,
    now = this.nowFn(),
  ): void {
    const state = this.states.get(apiKey);
    if (!state) return;
    state.lastUsedAt = now;
    state.lastErrorStatus = null;
    state.cooldownUntil = 0;
    state.authFailedUntil = 0;
    this.recordHeaders(apiKey, headers, now);
  }

  public recordFailure(
    apiKey: string,
    status: number,
    errText = '',
    headers?: Headers | Record<string, string | undefined>,
    now = this.nowFn(),
  ): void {
    const state = this.states.get(apiKey);
    if (!state) return;
    state.lastUsedAt = now;
    state.lastErrorStatus = status;
    this.recordHeaders(apiKey, headers, now);

    if (status === 401 || status === 403 || /invalid[_\s-]?api[_\s-]?key/i.test(errText)) {
      state.authFailedUntil = now + AUTH_ERROR_COOLDOWN_MS;
      return;
    }

    if (status === 429 || /rate[_\s-]?limit|quota|exceeded|tokens?\s+per|requests?\s+per/i.test(errText)) {
      const retryMs = parseRetryAfterMs(getHeader(headers, 'retry-after'), now);
      const resetReqsMs = parseGroqDurationMs(getHeader(headers, 'x-ratelimit-reset-requests'));
      const resetToksMs = parseGroqDurationMs(getHeader(headers, 'x-ratelimit-reset-tokens'));
      const isDaily = /\b(tpd|rpd|per day|daily)\b/i.test(errText);
      const derivedMs = Math.max(
        retryMs,
        state.remainingRequests === 0 ? resetReqsMs : 0,
        state.remainingTokens === 0 ? resetToksMs : 0,
      );
      const cooldownMs = Math.min(
        MAX_COOLDOWN_MS,
        Math.max(1_000, derivedMs || (isDaily ? DAILY_LIMIT_COOLDOWN_MS : DEFAULT_RATE_LIMIT_COOLDOWN_MS)),
      );
      state.cooldownUntil = Math.max(state.cooldownUntil, now + cooldownMs);
      if (state.remainingRequests === null && state.remainingTokens === null) {
        state.remainingRequests = 0;
        state.resetRequestsAt = now + cooldownMs;
      }
    }
  }

  public getSummary(now = this.nowFn()): GroqKeyPoolSummary {
    this.reloadIfChanged();
    const all = Array.from(this.states.values());
    let healthyKeys = 0;
    let coolingDownKeys = 0;
    let authFailedKeys = 0;
    const sources = new Set<GroqKeySource>();

    for (const s of all) {
      refreshKeyState(s, now);
      sources.add(s.entry.source);
      if (s.authFailedUntil > now) authFailedKeys += 1;
      else if (s.cooldownUntil > now) coolingDownKeys += 1;
      else healthyKeys += 1;
    }

    return {
      totalKeys: all.length,
      healthyKeys,
      coolingDownKeys,
      authFailedKeys,
      sources: Array.from(sources),
      activeFile: this.activeFile,
    };
  }

  public async run<T>(
    executor: (apiKey: string, label: string) => Promise<{
      response: Response;
      parse: () => Promise<T>;
    }>,
    options?: {shouldRotate?: (status: number, errText: string) => boolean},
  ): Promise<T> {
    const candidates = this.getOrderedCandidates();
    if (candidates.length === 0) {
      const err = new Error('Tidak ada API key Groq yang aktif.') as Error & {status?: number};
      err.status = 503;
      throw err;
    }

    const canRotate = options?.shouldRotate ?? shouldRotateGroqKey;
    let lastError: (Error & {status?: number}) | null = null;

    for (let i = 0; i < candidates.length; i++) {
      const state = candidates[i];
      const {key, label} = state.entry;
      let response: Response;
      let parse: () => Promise<T>;
      try {
        const res = await executor(key, label);
        response = res.response;
        parse = res.parse;
      } catch (err: any) {
        lastError = err;
        if (i < candidates.length - 1 && canRotate(Number(err?.status) || 500, String(err?.message || ''))) {
          continue;
        }
        throw err;
      }

      const now = this.nowFn();
      if (response.ok) {
        this.recordSuccess(key, response.headers, now);
        return await parse();
      }

      const errText = await response.text().catch(() => '');
      this.recordFailure(key, response.status, errText, response.headers, now);
      const err = new Error(`Groq HTTP ${response.status} [${label}]: ${errText.slice(0, 220)}`) as Error & {
        status?: number;
      };
      err.status = response.status;
      lastError = err;

      if (i < candidates.length - 1 && canRotate(response.status, errText)) {
        continue;
      }
      throw err;
    }

    throw lastError ?? new Error('Semua API key Groq gagal diakses.');
  }
}

export function createGroqKeyPool(options: GroqKeyPoolOptions = {}): GroqKeyPool {
  return new GroqKeyPool(options);
}
