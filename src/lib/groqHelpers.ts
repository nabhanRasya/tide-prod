export const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_GROQ_VISION_MODEL = 'qwen/qwen3.8-27b';
export const DEFAULT_GROQ_STT_MODEL = 'whisper-large-v3-turbo';
export const FALLBACK_GROQ_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

function stripOuterQuotes(value?: string): string {
  const trimmed = (value ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeGroqBaseUrl(raw?: string): string {
  const cleaned = stripOuterQuotes(raw).replace(/\/+$/, '');
  if (!cleaned) return DEFAULT_GROQ_BASE_URL;

  try {
    const parsed = new URL(cleaned);
    let pathname = parsed.pathname.replace(/\/+$/, '');
    if (pathname.endsWith('/chat/completions')) {
      pathname = pathname.slice(0, -'/chat/completions'.length);
    }
    if (
      parsed.hostname === 'api.groq.com' &&
      (pathname === '' || pathname === '/' || pathname === '/openai')
    ) {
      pathname = '/openai/v1';
    }
    parsed.pathname = pathname || '/';
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return DEFAULT_GROQ_BASE_URL;
  }
}

export function buildGroqModelCandidates(configured?: string): string[] {
  const primary = stripOuterQuotes(configured);
  const vendorPrefixed =
    primary && !primary.includes('/') && primary.startsWith('gpt-oss-')
      ? [`openai/${primary}`]
      : [];
  const ordered = [primary, ...vendorPrefixed, ...FALLBACK_GROQ_MODELS].filter(Boolean);
  return Array.from(new Set(ordered));
}

export function shouldFallbackGroqModel(status: number, message?: string): boolean {
  if (status === 404) return true;
  if (status === 400) {
    return /model|decommission|not[_\s-]?found|does not exist|unsupported/i.test(message || '');
  }
  return false;
}

/**
 * Strips internal/technical AI output artifacts (reasoning blocks, raw tool calls,
 * fenced JSON/code blobs, and internal env/vendor identifiers) before display to users.
 */
export function cleanAssistantOutput(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  let text = raw;

  // Remove hidden reasoning or tool-call XML-style blocks
  text = text.replace(/<(think|thinking|reasoning|analysis|tool_call|function_call|function[^>]*|scratchpad)>[\s\S]*?<\/\1>/gi, '');
  // Remove stray self-closing or unclosed tags from truncated model output
  text = text.replace(/<\/?(?:think|thinking|reasoning|analysis|tool_call|function_call|scratchpad|function=[^>]*)>/gi, '');

  // Remove fenced code blocks containing JSON or tool payloads
  text = text.replace(/```(?:json|tool|function|xml|yaml)?\s*[\s\S]*?```/gi, (block) => {
    if (/^\s*```(?:json|tool|function)\b/i.test(block) || /"(?:tool_calls?|function|arguments|parameters|cari_web|catat_harian|atur_aplikasi|atur_profil|mulai_haid|selesai_haid|hapus_haid|reset_data)"/i.test(block)) {
      return '';
    }
    return block.replace(/```/g, '').trim();
  });

  // Remove lines that are purely raw JSON tool/object payloads
  text = text
    .split('\n')
    .filter((line) => {
      const t = line.trim();
      if (!t) return true;
      if (/^\{.*"((?:tool_calls?|function|name|arguments|parameters|query|tanggal))"\s*:.*\}$/.test(t)) {
        return false;
      }
      if (/^(?:tool_call|function_call|executed_tools?)\s*:/i.test(t)) {
        return false;
      }
      return true;
    })
    .join('\n');

  // Remove leaked internal env-key names or raw snake_case internal tool identifiers
  text = text.replace(/\b(?:GROQ_API_KEY|GROQ_API_KEYS|GROQ_KEYS_FILE|GROQ_MODEL|GROQ_BASE_URL|GROQ_COMPOUND_MODEL|GROQ_VISION_MODEL|GROQ_STT_MODEL|TINYFISH_API_KEY|GEMINI_API_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY)\b/g, 'pengaturan layanan');
  text = text.replace(/`?(?:cari_web|catat_harian|mulai_haid|selesai_haid|atur_aplikasi|atur_profil|hapus_haid|reset_data)`?/g, '');

  // Clean up redundant whitespace & dangling punctuation left by removed fragments
  text = text.replace(/[ \t]{2,}/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.replace(/\(\s*\)/g, '');
  text = text.replace(/\s+([.,!?])/g, '$1');
  return text.trim();
}

