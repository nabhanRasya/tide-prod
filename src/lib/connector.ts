export type ConnectorMood = 'senang' | 'biasa' | 'sedih' | 'kesal';
export type ConnectorFlow = 'Flek' | 'Sedikit' | 'Sedang' | 'Banyak';
export type ConnectorSymptom =
  | 'Kram'
  | 'Sakit kepala'
  | 'Kembung'
  | 'Jerawat'
  | 'Lelah'
  | 'Nyeri payudara';

export const CONNECTOR_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const CONNECTOR_MOODS: ConnectorMood[] = ['senang', 'biasa', 'sedih', 'kesal'];
export const CONNECTOR_FLOWS: ConnectorFlow[] = ['Flek', 'Sedikit', 'Sedang', 'Banyak'];
export const CONNECTOR_SYMPTOMS: ConnectorSymptom[] = [
  'Kram',
  'Sakit kepala',
  'Kembung',
  'Jerawat',
  'Lelah',
  'Nyeri payudara',
];

export type ConnectorPeriod = {
  start: string;
  end: string | null;
};

export type ConnectorDailyLog = {
  mood?: ConnectorMood;
  flow?: ConnectorFlow;
  symptoms?: ConnectorSymptom[];
  sleepHours?: number;
  energy?: number;
  pain?: number;
  waterMl?: number;
  note?: string;
};

export type ConnectorSettings = {
  name: string;
  cycleLength: number;
  periodLength: number;
};

export type ConnectorSnapshot = {
  today: string;
  settings: ConnectorSettings;
  periods: ConnectorPeriod[];
  logs: Record<string, ConnectorDailyLog>;
};

/** Perubahan dari AI yang menunggu diterapkan oleh aplikasi Tide. */
export type ConnectorChange = {
  id: string;
  kind: 'log' | 'start_period' | 'end_period';
  date: string;
  payload: ConnectorDailyLog | Record<string, never>;
  createdAt: string;
};

/** Menerapkan antrean perubahan ke data berbentuk data aplikasi (periods + logs). */
export function applyConnectorChanges<T extends {periods?: any[]; logs?: Record<string, any>}>(
  data: T,
  changes: ConnectorChange[],
): T & {periods: any[]; logs: Record<string, any>} {
  const periods = Array.isArray(data.periods) ? data.periods.map((p) => ({...p})) : [];
  const logs: Record<string, any> = {...(data.logs || {})};
  for (const ch of changes) {
    if (!ch || !CONNECTOR_DATE_RE.test(ch.date)) continue;
    if (ch.kind === 'log') {
      const clean = sanitizeDailyLog(ch.payload);
      if (!clean) continue;
      const {pain, symptoms, ...rest} = clean;
      const prev = logs[ch.date] || {};
      logs[ch.date] = {
        ...prev,
        ...rest,
        // Aplikasi menyimpan nyeri sebagai painLevel.
        ...(pain !== undefined ? {painLevel: pain} : {}),
        ...(symptoms ? {symptoms: Array.from(new Set([...(prev.symptoms || []), ...symptoms]))} : {}),
      };
    } else if (ch.kind === 'start_period') {
      if (!periods.some((p) => p.start === ch.date)) periods.push({start: ch.date, end: null});
      periods.sort((a, b) => a.start.localeCompare(b.start));
    } else if (ch.kind === 'end_period') {
      const open = [...periods].reverse().find((p) => !p.end && p.start <= ch.date);
      if (open) open.end = ch.date;
    }
  }
  return {...data, periods, logs};
}

export type ConnectorToolDef = {
  name: string;
  description: string;
  annotations?: {readOnlyHint?: boolean; destructiveHint?: boolean; openWorldHint?: boolean};
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required: string[];
    additionalProperties?: boolean;
  };
};

export const CONNECTOR_TOOLS: ConnectorToolDef[] = [
  {
    name: 'get_cycle_summary',
    annotations: {readOnlyHint: true},
    description:
      'Get the user cycle summary including latest period dates, predicted next period estimate, cycle length settings, and today log snapshot.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: 'list_recent_logs',
    annotations: {readOnlyHint: true},
    description:
      'List recent daily logs (mood, menstrual flow, symptoms, sleep hours, energy, pain level, hydration ml, and notes).',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          description: 'Number of most recent days to return (default 14).',
        },
      },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: 'log_daily_entry',
    annotations: {readOnlyHint: false, destructiveHint: false},
    description:
      'Save a daily check-in entry in Tide (mood, flow, symptoms, sleep, energy, pain, water ml, or note).',
    inputSchema: {
      type: 'object',
      properties: {
        date: {type: 'string', description: 'Date in YYYY-MM-DD format.'},
        mood: {type: 'string', enum: CONNECTOR_MOODS},
        flow: {type: 'string', enum: CONNECTOR_FLOWS},
        symptoms: {
          type: 'array',
          items: {type: 'string', enum: CONNECTOR_SYMPTOMS},
        },
        sleepHours: {type: 'number', minimum: 0.5, maximum: 16},
        energy: {type: 'integer', minimum: 1, maximum: 5},
        pain: {type: 'integer', minimum: 0, maximum: 5},
        waterMl: {type: 'integer', minimum: 50, maximum: 5000},
        note: {type: 'string', maxLength: 300},
      },
      required: ['date'],
      additionalProperties: false,
    },
  },
  {
    name: 'start_period',
    annotations: {readOnlyHint: false, destructiveHint: false},
    description: 'Mark the start date of a menstrual period in Tide.',
    inputSchema: {
      type: 'object',
      properties: {
        date: {type: 'string', description: 'Start date in YYYY-MM-DD format.'},
      },
      required: ['date'],
      additionalProperties: false,
    },
  },
  {
    name: 'end_period',
    annotations: {readOnlyHint: false, destructiveHint: false},
    description: 'Mark the end date of the active menstrual period in Tide.',
    inputSchema: {
      type: 'object',
      properties: {
        date: {type: 'string', description: 'End date in YYYY-MM-DD format.'},
      },
      required: ['date'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_health_web',
    annotations: {readOnlyHint: true, openWorldHint: true},
    description:
      'Search trusted public health and wellness web sources via Tide server search and return concise summaries with source URLs.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {type: 'string', maxLength: 200, description: 'Search query string.'},
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
];

export function cleanConnectorText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function sanitizeDailyLog(raw: unknown): ConnectorDailyLog | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const out: ConnectorDailyLog = {};

  if (typeof r.mood === 'string' && CONNECTOR_MOODS.includes(r.mood as ConnectorMood)) {
    out.mood = r.mood as ConnectorMood;
  }
  if (typeof r.flow === 'string' && CONNECTOR_FLOWS.includes(r.flow as ConnectorFlow)) {
    out.flow = r.flow as ConnectorFlow;
  }
  if (Array.isArray(r.symptoms)) {
    const valid = Array.from(
      new Set(
        r.symptoms.filter(
          (s): s is ConnectorSymptom =>
            typeof s === 'string' && CONNECTOR_SYMPTOMS.includes(s as ConnectorSymptom),
        ),
      ),
    );
    if (valid.length > 0) out.symptoms = valid;
  }
  const sleep = Number(r.sleepHours);
  if (Number.isFinite(sleep) && sleep >= 0.5 && sleep <= 16) {
    out.sleepHours = Math.round(sleep * 2) / 2;
  }
  const energy = Number(r.energy);
  if (Number.isInteger(energy) && energy >= 1 && energy <= 5) {
    out.energy = energy;
  }
  const rawPain = r.pain ?? r.painLevel;
  const pain = rawPain === null || rawPain === undefined ? NaN : Number(rawPain);
  if (Number.isInteger(pain) && pain >= 0 && pain <= 5) {
    out.pain = pain;
  }
  const water = Number(r.waterMl);
  if (Number.isFinite(water) && water >= 50 && water <= 5000) {
    out.waterMl = Math.round(water);
  }
  const note = cleanConnectorText(r.note, 300);
  if (note) out.note = note;

  return Object.keys(out).length > 0 ? out : null;
}

export function todayInTimeZone(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function sanitizeConnectorSnapshot(raw: unknown): ConnectorSnapshot {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, any>) : {};
  const today =
    typeof r.today === 'string' && CONNECTOR_DATE_RE.test(r.today)
      ? r.today
      : new Date().toISOString().slice(0, 10);

  const rawSettings = r.settings && typeof r.settings === 'object' ? r.settings : {};
  const cycleRaw = Number(rawSettings.cycleLength ?? rawSettings.cycle);
  const periodRaw = Number(rawSettings.periodLength ?? rawSettings.period);
  const settings: ConnectorSettings = {
    name: cleanConnectorText(rawSettings.name, 40) || 'Pengguna Tide',
    cycleLength: Number.isFinite(cycleRaw) ? Math.min(45, Math.max(20, Math.round(cycleRaw))) : 28,
    periodLength: Number.isFinite(periodRaw) ? Math.min(10, Math.max(2, Math.round(periodRaw))) : 5,
  };

  const periods: ConnectorPeriod[] = Array.isArray(r.periods)
    ? r.periods
        .filter((p: any) => p && typeof p.start === 'string' && CONNECTOR_DATE_RE.test(p.start))
        .map((p: any) => ({
          start: p.start,
          end: typeof p.end === 'string' && CONNECTOR_DATE_RE.test(p.end) ? p.end : null,
        }))
        .sort((a, b) => a.start.localeCompare(b.start))
        .slice(-24)
    : [];

  const logs: Record<string, ConnectorDailyLog> = {};
  if (r.logs && typeof r.logs === 'object' && !Array.isArray(r.logs)) {
    const entries = Object.entries(r.logs).filter(([k]) => CONNECTOR_DATE_RE.test(k));
    entries.sort(([a], [b]) => b.localeCompare(a));
    for (const [date, val] of entries.slice(0, 60)) {
      const cleaned = sanitizeDailyLog(val);
      if (cleaned) logs[date] = cleaned;
    }
  }

  return {today, settings, periods, logs};
}

export function computeCycleSummary(snapshot: ConnectorSnapshot) {
  const latest = snapshot.periods[snapshot.periods.length - 1] || null;
  let predictedNextPeriod: string | null = null;
  if (latest?.start) {
    const [y, m, d] = latest.start.split('-').map(Number);
    const nextMs = Date.UTC(y, m - 1, d) + snapshot.settings.cycleLength * 86400000;
    predictedNextPeriod = new Date(nextMs).toISOString().slice(0, 10);
  }
  return {
    today: snapshot.today,
    userName: snapshot.settings.name,
    cycleLengthDays: snapshot.settings.cycleLength,
    periodLengthDays: snapshot.settings.periodLength,
    latestPeriod: latest,
    predictedNextPeriod,
    totalLoggedDays: Object.keys(snapshot.logs).length,
    todayLog: snapshot.logs[snapshot.today] || null,
  };
}

export function buildMcpTools() {
  return CONNECTOR_TOOLS.map((t) => ({...t}));
}

export const MCP_PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

export type McpCallHandler = (
  name: string,
  args: Record<string, unknown>,
) => Promise<{isError?: boolean; data: unknown}>;

export async function handleMcpJsonRpc(
  payload: unknown,
  onToolCall: McpCallHandler,
): Promise<{status: number; body: Record<string, unknown> | null}> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      status: 400,
      body: {jsonrpc: '2.0', id: null, error: {code: -32600, message: 'Invalid Request'}},
    };
  }
  const req = payload as Record<string, any>;
  const id = req.id ?? null;
  const method = typeof req.method === 'string' ? req.method : '';

  if (req.jsonrpc !== '2.0' || !method) {
    return {
      status: 400,
      body: {jsonrpc: '2.0', id, error: {code: -32600, message: 'Invalid JSON-RPC 2.0 request'}},
    };
  }

  // Semua notifikasi (tanpa id) cukup diterima, tidak dibalas.
  if (method.startsWith('notifications/')) {
    return {status: 202, body: null};
  }

  if (method === 'initialize') {
    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSIONS.includes(req.params?.protocolVersion)
            ? req.params.protocolVersion
            : MCP_PROTOCOL_VERSIONS[0],
          capabilities: {tools: {listChanged: false}},
          serverInfo: {name: 'tide-connector', version: '1.0.0'},
        },
      },
    };
  }

  if (method === 'ping') {
    return {status: 200, body: {jsonrpc: '2.0', id, result: {}}};
  }

  if (method === 'tools/list') {
    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {tools: buildMcpTools()},
      },
    };
  }

  if (method === 'tools/call') {
    const toolName = typeof req.params?.name === 'string' ? req.params.name : '';
    const args =
      req.params?.arguments &&
      typeof req.params.arguments === 'object' &&
      !Array.isArray(req.params.arguments)
        ? (req.params.arguments as Record<string, unknown>)
        : {};
    if (!CONNECTOR_TOOLS.some((t) => t.name === toolName)) {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          error: {code: -32602, message: `Unknown tool: ${toolName}`},
        },
      };
    }
    const result = await onToolCall(toolName, args);
    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {
          isError: Boolean(result.isError),
          content: [{type: 'text', text: JSON.stringify(result.data)}],
        },
      },
    };
  }

  return {
    status: 200,
    body: {
      jsonrpc: '2.0',
      id,
      error: {code: -32601, message: `Method not found: ${method}`},
    },
  };
}
