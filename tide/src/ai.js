import { API_URL } from './config';

async function postJson(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `Permintaan AI gagal (${res.status}).`);
  }
  return json;
}

export async function askBinarChat({ messages, today, name, context, mode }) {
  return postJson('/api/chat', {
    messages,
    today,
    name,
    context,
    ...(mode ? { mode } : {}),
  });
}

export async function fetchConnectorInfo() {
  const res = await fetch(`${API_URL}/api/connector/info`);
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

export async function fetchAiInsights({ today, rangeDays, name, example, periods, logs, settings }) {
  return postJson('/api/ai-insights', {
    today,
    rangeDays,
    name,
    example,
    periods,
    logs,
    settings,
  });
}
