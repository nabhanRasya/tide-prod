export type ChatTone = 'hangat' | 'ringkas' | 'informatif';
export type ChatLength = 'singkat' | 'sedang' | 'detail';

export interface ChatSettings {
  assistantName: string;
  tone: ChatTone;
  length: ChatLength;
  includeCycleContext: boolean;
  showQuickPrompts: boolean;
  customInstruction: string;
}

export interface ChatThread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: any[];
}

export const DEFAULT_CHAT_SETTINGS: ChatSettings = {
  assistantName: 'Binar',
  tone: 'hangat',
  length: 'sedang',
  includeCycleContext: true,
  showQuickPrompts: true,
  customInstruction: '',
};

export const CHAT_THREADS_KEY = 'tide_chat_threads_v1';
export const CHAT_SETTINGS_KEY = 'tide_chat_settings_v1';
export const MAX_CHAT_THREADS = 40;
export const MAX_MESSAGES_PER_THREAD = 80;

export function normalizeChatSettings(raw: unknown): ChatSettings {
  if (!raw || typeof raw !== 'object') return {...DEFAULT_CHAT_SETTINGS};
  const s = raw as Record<string, unknown>;
  const name =
    typeof s.assistantName === 'string' && s.assistantName.trim()
      ? s.assistantName.replace(/\s+/g, ' ').trim().slice(0, 24)
      : DEFAULT_CHAT_SETTINGS.assistantName;
  const tone: ChatTone =
    s.tone === 'ringkas' || s.tone === 'informatif' || s.tone === 'hangat'
      ? s.tone
      : DEFAULT_CHAT_SETTINGS.tone;
  const length: ChatLength =
    s.length === 'singkat' || s.length === 'detail' || s.length === 'sedang'
      ? s.length
      : DEFAULT_CHAT_SETTINGS.length;
  const includeCycleContext =
    typeof s.includeCycleContext === 'boolean'
      ? s.includeCycleContext
      : DEFAULT_CHAT_SETTINGS.includeCycleContext;
  const showQuickPrompts =
    typeof s.showQuickPrompts === 'boolean'
      ? s.showQuickPrompts
      : DEFAULT_CHAT_SETTINGS.showQuickPrompts;
  const customInstruction =
    typeof s.customInstruction === 'string'
      ? s.customInstruction.replace(/\s+/g, ' ').trim().slice(0, 300)
      : '';

  return {
    assistantName: name,
    tone,
    length,
    includeCycleContext,
    showQuickPrompts,
    customInstruction,
  };
}

export function deriveThreadTitle(messages: any[], fallback = 'Obrolan baru'): string {
  const firstUser = messages.find(
    (m) => m && m.role === 'user' && !m.hidden && typeof m.content === 'string' && m.content.trim(),
  );
  if (!firstUser) return fallback;
  const cleaned = String(firstUser.content).replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 43).trimEnd()}…`;
}

export function stripImagesForStorage(messages: any[]): any[] {
  return messages.slice(-MAX_MESSAGES_PER_THREAD).map((m) => {
    if (!m || typeof m !== 'object') return m;
    const {image: _img, ...rest} = m;
    return rest;
  });
}

export function createThreadId(now = Date.now()): string {
  return `t_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function upsertThread(
  threads: ChatThread[],
  threadId: string,
  messages: any[],
  now = Date.now(),
): ChatThread[] {
  const visible = messages.filter((m) => m && !m.hidden && (m.role === 'user' || m.role === 'assistant'));
  if (visible.length === 0) return threads;

  const existing = threads.find((t) => t.id === threadId);
  const title = existing?.title && existing.title !== 'Obrolan baru'
    ? existing.title
    : deriveThreadTitle(messages);

  const nextThread: ChatThread = {
    id: threadId,
    title,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    messages: stripImagesForStorage(messages),
  };

  const without = threads.filter((t) => t.id !== threadId);
  return [nextThread, ...without]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_CHAT_THREADS);
}

export function deleteThreadById(threads: ChatThread[], threadId: string): ChatThread[] {
  return threads.filter((t) => t.id !== threadId);
}

export function formatRelativeShort(ts: number, now = Date.now()): string {
  const diffMin = Math.floor((now - ts) / 60_000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Kemarin';
  if (diffDay < 7) return `${diffDay} hari`;
  const d = new Date(ts);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function loadChatSettings(): ChatSettings {
  try {
    const raw = window.localStorage.getItem(CHAT_SETTINGS_KEY);
    if (!raw) return {...DEFAULT_CHAT_SETTINGS};
    return normalizeChatSettings(JSON.parse(raw));
  } catch {
    return {...DEFAULT_CHAT_SETTINGS};
  }
}

export function saveChatSettings(settings: ChatSettings): void {
  try {
    window.localStorage.setItem(CHAT_SETTINGS_KEY, JSON.stringify(normalizeChatSettings(settings)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadChatThreads(): ChatThread[] {
  try {
    const raw = window.localStorage.getItem(CHAT_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (t): t is ChatThread =>
          Boolean(t) &&
          typeof t.id === 'string' &&
          typeof t.title === 'string' &&
          typeof t.updatedAt === 'number' &&
          Array.isArray(t.messages),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_CHAT_THREADS);
  } catch {
    return [];
  }
}

export function saveChatThreads(threads: ChatThread[]): void {
  try {
    window.localStorage.setItem(
      CHAT_THREADS_KEY,
      JSON.stringify(threads.slice(0, MAX_CHAT_THREADS)),
    );
  } catch {
    // If quota exceeded, keep only latest 15 threads
    try {
      window.localStorage.setItem(
        CHAT_THREADS_KEY,
        JSON.stringify(threads.slice(0, 15)),
      );
    } catch {
      // Ignore storage failures
    }
  }
}
