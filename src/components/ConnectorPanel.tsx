import React, {useEffect, useState} from 'react';
import {todayStr} from '../lib/cycle';
import {shareText} from '../lib/web';
import {BText, Button, C} from './theme';

type ConnectorPlatform = {
  id: 'claude' | 'chatgpt' | 'gemini';
  name: string;
  protocol: string;
  url: string;
  configUrl?: string;
  ready: boolean;
};

type ConnectorChange = {
  id: string;
  kind: 'log' | 'start_period' | 'end_period' | 'settings';
  date?: string;
  payload: Record<string, unknown>;
  createdAt: string;
};

const PLATFORM_GUIDES: Record<ConnectorPlatform['id'], string[]> = {
  claude: [
    'Buka menu konektor di aplikasi Claude.',
    'Tempel tautan di atas dan masukkan kode akses Tide jika ingin membaca data pribadimu.',
  ],
  chatgpt: [
    'Buka ChatGPT, pilih buat asisten lalu impor dari tautan.',
    'Tempel tautan di atas dan masukkan kode akses Tide untuk akses pribadi.',
  ],
  gemini: [
    'Buka menu ekstensi atau asisten kustom di Gemini.',
    'Masukkan tautan di atas dan gunakan kode akses Tide untuk akses pribadi.',
  ],
};

function buildSafeSnapshot(data: any) {
  const s = data?.settings || {};
  return {
    today: todayStr(),
    settings: {
      name: s.name || '',
      cycleLength: s.cycle || 28,
      periodLength: s.period || 5,
      manual: Boolean(s.manual),
      colorMode: s.colorMode === 'dark' ? 'dark' : 'light',
      remindDays: Number(s.remindDays) || 0,
      waterRemind: Boolean(s.waterRemind),
      waterIntervalHours: Number(s.waterIntervalHours) || 2,
    },
    periods: Array.isArray(data?.periods)
      ? data.periods.slice(-24).map((p: any) => ({start: p.start, end: p.end || null}))
      : [],
    logs: data?.logs && typeof data.logs === 'object' ? data.logs : {},
  };
}

export function ConnectorPanel({
  data,
  onApplyChanges,
}: {
  data: any;
  onApplyChanges?: (changes: ConnectorChange[]) => number;
}) {
  const [platforms, setPlatforms] = useState<ConnectorPlatform[]>([]);
  const [claudeConfigUrl, setClaudeConfigUrl] = useState('');
  const [openGuide, setOpenGuide] = useState<ConnectorPlatform['id'] | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [token, setToken] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

  useEffect(() => {
    let active = true;
    fetch('/api/connector/info')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        if (Array.isArray(json.platforms)) setPlatforms(json.platforms);
        if (typeof json.endpoints?.claudeConfig === 'string') {
          setClaudeConfigUrl(json.endpoints.claudeConfig);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fallbackOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const list: ConnectorPlatform[] =
    platforms.length > 0
      ? platforms
      : [
          {id: 'claude', name: 'Claude', protocol: 'Konektor langsung', url: `${fallbackOrigin}/api/mcp`, ready: true},
          {id: 'chatgpt', name: 'ChatGPT', protocol: 'Aksi otomatis', url: `${fallbackOrigin}/api/connector/openapi.json`, ready: true},
          {id: 'gemini', name: 'Gemini', protocol: 'Ekstensi & fungsi', url: `${fallbackOrigin}/api/connector/gemini.json`, ready: true},
        ];

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1800);
  };

  const copyValue = async (key: string, value: string) => {
    await shareText(value);
    markCopied(key);
  };

  const copyClaudeSnippet = async () => {
    try {
      const target = claudeConfigUrl || `${fallbackOrigin}/api/connector/claude-mcp.json`;
      const res = await fetch(target);
      const json = await res.json();
      if (token && json?.mcpServers?.tide?.headers) {
        json.mcpServers.tide.headers.Authorization = `Bearer ${token}`;
      }
      await copyValue('claude-json', JSON.stringify(json, null, 2));
    } catch {
      setStatusMsg('Gagal menyalin pengaturan Claude.');
    }
  };

  const activateConnector = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/connector/session', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({snapshot: buildSafeSnapshot(data)}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.token) {
        throw new Error(json?.error || 'Gagal mengaktifkan konektor pribadi.');
      }
      setToken(String(json.token));
      setExpiresAt(String(json.expiresAt || ''));
      setStatusMsg('Konektor aktif dan data siklus aman disinkronkan.');
    } catch (err: any) {
      setStatusMsg(err?.message || 'Gagal mengaktifkan konektor.');
    } finally {
      setBusy(false);
    }
  };

  const pullChanges = async () => {
    if (!token) return;
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/connector/session/changes?ack=1', {
        headers: {Authorization: `Bearer ${token}`},
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || 'Sesi konektor berakhir. Aktifkan ulang.');
      }
      const changes: ConnectorChange[] = Array.isArray(json?.changes) ? json.changes : [];
      if (changes.length === 0) {
        // Also refresh server snapshot so external AI sees latest local logs
        await fetch('/api/connector/session/sync', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({snapshot: buildSafeSnapshot(data)}),
        }).catch(() => {});
        setStatusMsg('Belum ada perubahan baru dari AI eksternal. Data Tide sudah disinkronkan.');
      } else {
        const applied = onApplyChanges ? onApplyChanges(changes) : 0;
        setStatusMsg(`${applied || changes.length} pembaruan dari konektor berhasil diterapkan.`);
      }
    } catch (err: any) {
      setStatusMsg(err?.message || 'Gagal menarik pembaruan.');
    } finally {
      setBusy(false);
    }
  };

  const revokeConnector = async () => {
    if (!token) return;
    setBusy(true);
    try {
      await fetch('/api/connector/session', {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
    } finally {
      setToken('');
      setExpiresAt('');
      setBusy(false);
      setStatusMsg('Kode akses konektor dicabut.');
    }
  };

  const maskedToken = token
    ? `${token.slice(0, 14)}••••••${token.slice(-4)}`
    : '';

  return (
    <div className="mt-3">
      <div className="mt-1 grid grid-cols-1 items-stretch gap-2.5 md:grid-cols-3">
        {list.map((item) => {
          const isGuideOpen = openGuide === item.id;
          return (
            <div
              key={item.id}
              className="flex h-full flex-col gap-2 rounded-xl p-3"
              style={{
                border: `1px solid ${C.line}`,
                backgroundColor: C.paper,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <BText size={14} weight={700} color={C.ink} style={{display: 'block'}}>
                    {item.name}
                  </BText>
                  <BText size={11.5} color={C.soft} style={{display: 'block'}}>
                    {item.protocol}
                  </BText>
                </div>
                <BText size={11} weight={700} color={C.leaf} style={{flexShrink: 0}}>
                  Siap
                </BText>
              </div>

              <div
                className="bk-scroll-x-clean overflow-x-auto rounded-lg px-2.5 py-1.5 font-mono text-[11px]"
                style={{
                  backgroundColor: C.card,
                  border: `1px solid ${C.line}`,
                  color: C.soft,
                  whiteSpace: 'nowrap',
                }}
                title={item.url}
              >
                {item.url}
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-0.5">
                <Button
                  label={copiedKey === item.id ? 'Tersalin!' : 'Salin URL'}
                  size="sm"
                  fill={copiedKey === item.id ? C.mint : C.card}
                  color={copiedKey === item.id ? C.leaf : C.ink}
                  onPress={() => void copyValue(item.id, item.url)}
                />
                {item.id === 'claude' && (
                  <Button
                    label={copiedKey === 'claude-json' ? 'Tersalin!' : 'Salin pengaturan'}
                    size="sm"
                    fill={C.card}
                    color={C.ink}
                    onPress={() => void copyClaudeSnippet()}
                  />
                )}
                <button
                  type="button"
                  onClick={() => setOpenGuide(isGuideOpen ? null : item.id)}
                  className="bk-press ml-auto border-none bg-transparent px-1.5 py-1 text-[12px] font-semibold"
                  style={{color: C.violet}}
                >
                  {isGuideOpen ? 'Tutup' : 'Panduan'}
                </button>
              </div>

              {isGuideOpen && (
                <div
                  className="rounded-lg p-2.5"
                  style={{backgroundColor: C.lilac, display: 'flex', flexDirection: 'column', gap: 4}}
                >
                  {PLATFORM_GUIDES[item.id].map((line, i) => (
                    <BText key={line} size={11.5} color={C.ink} style={{lineHeight: 1.4}}>
                      {i + 1}. {line}
                    </BText>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Optional one-click session token for private cycle read/write */}
      <div
        className="mt-3 flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between"
        style={{
          backgroundColor: token ? C.mint : C.paper,
          border: `1px solid ${C.line}`,
        }}
      >
        <div className="min-w-0 flex-1">
          <BText size={13} weight={700} color={C.ink} style={{display: 'block'}}>
            {token ? 'Kode akses aktif' : 'Akses data siklus pribadi (opsional)'}
          </BText>
          <BText size={12} color={C.soft} style={{display: 'block', marginTop: 1}}>
            {token
              ? `${maskedToken}${expiresAt ? ` · berlaku 24 jam` : ''}`
              : 'Buat kode sementara sekali klik agar Claude, ChatGPT, atau Gemini dapat membaca & mencatat siklusmu dengan aman.'}
          </BText>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!token ? (
            <Button
              label={busy ? 'Membuat…' : 'Aktifkan konektor'}
              size="sm"
              fill={C.lilac}
              color={C.violet}
              disabled={busy}
              onPress={() => void activateConnector()}
            />
          ) : (
            <>
              <Button
                label={copiedKey === 'token' ? 'Tersalin!' : 'Salin kode'}
                size="sm"
                fill={C.card}
                color={C.ink}
                onPress={() => void copyValue('token', token)}
              />
              <Button
                label="Tarik pembaruan"
                size="sm"
                fill={C.card}
                color={C.leaf}
                disabled={busy}
                onPress={() => void pullChanges()}
              />
              <Button
                label="Putuskan"
                size="sm"
                fill={C.blush}
                color={C.berry}
                disabled={busy}
                onPress={() => void revokeConnector()}
              />
            </>
          )}
        </div>
      </div>

      {!!statusMsg && (
        <BText size={12} color={C.soft} style={{display: 'block', marginTop: 6}}>
          {statusMsg}
        </BText>
      )}
    </div>
  );
}
