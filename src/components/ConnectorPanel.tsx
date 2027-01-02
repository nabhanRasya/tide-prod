import React, {useEffect, useState} from 'react';
import {shareText} from '../lib/web';
import {BText, Button, C} from './theme';

type ConnectorPlatform = {
  id: 'claude' | 'chatgpt' | 'gemini';
  name: string;
  protocol: string;
  url: string;
  ready: boolean;
};

const PLATFORM_GUIDES: Record<ConnectorPlatform['id'], string[]> = {
  claude: [
    'Di Claude, buka pengaturan Konektor lalu pilih tambah konektor kustom.',
    'Tempel tautan di atas dan tekan hubungkan.',
    'Masuk dengan akun Tide, lalu tekan Izinkan.',
  ],
  chatgpt: [
    'Di ChatGPT versi web, buka Plugins, tekan +, pilih tambah server MCP kustom.',
    'Tempel tautan di atas, pilih autentikasi OAuth, lalu pasang pluginnya.',
    'Masuk dengan akun Tide, lalu tekan Izinkan.',
  ],
  gemini: [
    'Fitur konektor kustom Gemini belum tersedia merata dan belum kami uji.',
    'Jika menunya ada, tambahkan tautan di atas. Gemini bisa meminta Client ID dari pengelola Tide.',
  ],
};

export function ConnectorPanel({uid}: {uid: string}) {
  const [platforms, setPlatforms] = useState<ConnectorPlatform[]>([]);
  const [links, setLinks] = useState<Record<string, number>>({});
  const [openGuide, setOpenGuide] = useState<ConnectorPlatform['id'] | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

  useEffect(() => {
    let active = true;
    fetch('/api/connector/info')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('info'))))
      .then((json) => {
        if (active && Array.isArray(json.platforms)) setPlatforms(json.platforms);
      })
      .catch(() => {
        if (active) setStatusMsg('Info konektor belum bisa dimuat. Periksa koneksi internet.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setLinks({});
    if (!uid) return;
    let active = true;
    const refresh = () =>
      import('../lib/connectorCloud')
        .then((api) => api.loadConnectorInbox(uid))
        .then((inbox) => {
          if (active) setLinks(inbox.links);
        })
        .catch(() => {});
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
    };
  }, [uid]);

  const copyValue = async (key: string, value: string) => {
    await shareText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1800);
  };

  const disconnect = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const api = await import('../lib/connectorCloud');
      await api.revokeConnector(uid);
      setLinks({});
      setStatusMsg('Semua akses AI ke akunmu sudah diputus.');
    } catch {
      setStatusMsg('Gagal memutus akses. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const list = platforms;
  const connected = Object.keys(links).length > 0;

  return (
    <div className="mt-3">
      <div className="mt-1 grid grid-cols-1 items-stretch gap-3 md:grid-cols-3">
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
                  <BText variant="footnote" weight={700} color={C.ink} style={{display: 'block'}}>
                    {item.name}
                  </BText>
                  <BText variant="caption2" color={C.soft} style={{display: 'block'}}>
                    {item.protocol}
                  </BText>
                </div>
                <BText
                  variant="caption2"
                  weight={700}
                  color={links[item.id] ? C.leaf : C.soft}
                  style={{flexShrink: 0}}
                >
                  {!item.ready ? 'Belum disiapkan' : links[item.id] ? 'Tersambung' : 'Belum tersambung'}
                </BText>
              </div>

              <div
                className="bk-scroll-x-clean overflow-x-auto rounded-lg px-3 py-1.5 font-mono text-caption2"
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
                <button
                  type="button"
                  onClick={() => setOpenGuide(isGuideOpen ? null : item.id)}
                  className="bk-press ml-auto border-none bg-transparent px-1.5 py-1 text-caption1 font-semibold"
                  style={{color: C.ink}}
                >
                  {isGuideOpen ? 'Tutup' : 'Panduan'}
                </button>
              </div>

              {isGuideOpen && (
                <div
                  className="rounded-lg p-3"
                  style={{backgroundColor: C.line, display: 'flex', flexDirection: 'column', gap: 4}}
                >
                  {PLATFORM_GUIDES[item.id].map((line, i) => (
                    <BText key={line} variant="caption2" color={C.ink} style={{lineHeight: 1.4}}>
                      {i + 1}. {line}
                    </BText>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        className="mt-3 flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between"
        style={{backgroundColor: connected ? C.mint : C.paper, border: `1px solid ${C.line}`}}
      >
        <BText variant="caption1" color={C.soft} style={{display: 'block', flex: 1}}>
          {uid
            ? 'AI hanya bisa mengakses catatanmu setelah kamu izinkan. Memutus akses berlaku untuk semua AI.'
            : 'Masuk dengan akun Google atau Apple dulu agar catatanmu tersinkron dan bisa disambungkan.'}
        </BText>
        {!!uid && (
          <Button
            label={busy ? 'Memutus…' : 'Putuskan semua'}
            size="sm"
            fill={C.blush}
            color={C.danger}
            disabled={busy}
            onPress={() => void disconnect()}
          />
        )}
      </div>

      {!!statusMsg && (
        <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 6}}>
          {statusMsg}
        </BText>
      )}
    </div>
  );
}
