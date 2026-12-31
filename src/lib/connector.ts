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
  manual: boolean;
  colorMode: 'light' | 'dark';
  remindDays: number;
  waterRemind: boolean;
  waterIntervalHours: number;
};

export type ConnectorSnapshot = {
  today: string;
  updatedAt: string;
  settings: ConnectorSettings;
  periods: ConnectorPeriod[];
  logs: Record<string, ConnectorDailyLog>;
  pendingChanges: Array<{
    id: string;
    kind: 'log' | 'start_period' | 'end_period' | 'settings';
    date?: string;
    payload: Record<string, unknown>;
    createdAt: string;
  }>;
};

export type ConnectorToolDef = {
  name: string;
  description: string;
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

export function sanitizeBaseUrl(raw: string): string {
  const fallback = 'http://localhost:3000';
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return fallback;
    if (parsed.username || parsed.password) return fallback;
    return parsed.origin;
  } catch {
    return fallback;
  }
}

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
  const pain = Number(r.pain);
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
    manual: Boolean(rawSettings.manual),
    colorMode: rawSettings.colorMode === 'dark' ? 'dark' : 'light',
    remindDays: Number.isFinite(Number(rawSettings.remindDays))
      ? Math.min(7, Math.max(0, Math.round(Number(rawSettings.remindDays))))
      : 0,
    waterRemind: Boolean(rawSettings.waterRemind),
    waterIntervalHours: Number.isFinite(Number(rawSettings.waterIntervalHours))
      ? Math.min(4, Math.max(1, Math.round(Number(rawSettings.waterIntervalHours))))
      : 2,
  };

  const periods: ConnectorPeriod[] = Array.isArray(r.periods)
    ? r.periods
        .slice(-24)
        .filter((p: any) => p && typeof p.start === 'string' && CONNECTOR_DATE_RE.test(p.start))
        .map((p: any) => ({
          start: p.start,
          end: typeof p.end === 'string' && CONNECTOR_DATE_RE.test(p.end) ? p.end : null,
        }))
        .sort((a, b) => a.start.localeCompare(b.start))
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

  return {
    today,
    updatedAt: new Date().toISOString(),
    settings,
    periods,
    logs,
    pendingChanges: [],
  };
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
    updatedAt: snapshot.updatedAt,
    pendingChangesCount: snapshot.pendingChanges.length,
  };
}

export function buildMcpTools() {
  return CONNECTOR_TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  }));
}

export function buildOpenApiSpec(rawBaseUrl: string) {
  const baseUrl = sanitizeBaseUrl(rawBaseUrl);
  return {
    openapi: '3.1.0',
    info: {
      title: 'Tide Cycle & Wellness Connector',
      description:
        'Connect ChatGPT Actions or Gemini Extensions to Tide to check cycle summaries, inspect recent daily logs, record check-ins, and search trusted health info.',
      version: '1.0.0',
    },
    servers: [{url: baseUrl}],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Paste the personal connector token generated in Tide Settings.',
        },
      },
    },
    security: [{bearerAuth: []}],
    paths: {
      '/api/connector/actions/get_cycle_summary': {
        get: {
          operationId: 'getCycleSummary',
          summary: 'Get cycle summary and next period prediction',
          responses: {
            '200': {description: 'Cycle summary JSON'},
            '401': {description: 'Missing or invalid connector token'},
          },
        },
      },
      '/api/connector/actions/list_recent_logs': {
        get: {
          operationId: 'listRecentLogs',
          summary: 'List recent daily logs',
          parameters: [
            {
              name: 'limit',
              in: 'query',
              schema: {type: 'integer', minimum: 1, maximum: 30, default: 14},
            },
          ],
          responses: {'200': {description: 'Recent daily logs'}},
        },
      },
      '/api/connector/actions/log_daily_entry': {
        post: {
          operationId: 'logDailyEntry',
          summary: 'Save a daily check-in entry',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: CONNECTOR_TOOLS.find((t) => t.name === 'log_daily_entry')!.inputSchema,
              },
            },
          },
          responses: {'200': {description: 'Saved entry confirmation'}},
        },
      },
      '/api/connector/actions/start_period': {
        post: {
          operationId: 'startPeriod',
          summary: 'Mark period start date',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: CONNECTOR_TOOLS.find((t) => t.name === 'start_period')!.inputSchema,
              },
            },
          },
          responses: {'200': {description: 'Period started'}},
        },
      },
      '/api/connector/actions/end_period': {
        post: {
          operationId: 'endPeriod',
          summary: 'Mark period end date',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: CONNECTOR_TOOLS.find((t) => t.name === 'end_period')!.inputSchema,
              },
            },
          },
          responses: {'200': {description: 'Period ended'}},
        },
      },
      '/api/connector/actions/search_health_web': {
        post: {
          operationId: 'searchHealthWeb',
          summary: 'Search public menstrual health info with sources',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: CONNECTOR_TOOLS.find((t) => t.name === 'search_health_web')!.inputSchema,
              },
            },
          },
          responses: {'200': {description: 'Search results and source URLs'}},
        },
      },
    },
  };
}

export function buildGeminiManifest(rawBaseUrl: string) {
  const baseUrl = sanitizeBaseUrl(rawBaseUrl);
  return {
    name: 'Tide Connector',
    platform: 'gemini',
    description:
      'Use Tide directly inside Gemini Extensions or Gems with OpenAPI or function calling.',
    openApiUrl: `${baseUrl}/api/connector/openapi.json`,
    mcpUrl: `${baseUrl}/api/mcp`,
    functionDeclarations: CONNECTOR_TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: {
        type: 'object',
        properties: t.inputSchema.properties,
        required: t.inputSchema.required,
      },
    })),
    setupSteps: [
      'Open Gemini (Gems / Extensions / AI Studio) and import the OpenAPI URL or function declarations.',
      'Add the Bearer token from Tide Settings -> Konektor AI so Gemini can read and update your cycle privately.',
    ],
  };
}

export function buildClaudeMcpSnippet(rawBaseUrl: string) {
  const baseUrl = sanitizeBaseUrl(rawBaseUrl);
  return {
    mcpServers: {
      tide: {
        type: 'http',
        url: `${baseUrl}/api/mcp`,
        headers: {
          Authorization: 'Bearer <TOKEN_KONEKTOR_TIDE>',
        },
      },
    },
  };
}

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

  if (method === 'notifications/initialized') {
    return {status: 202, body: null};
  }

  if (method === 'initialize') {
    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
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
