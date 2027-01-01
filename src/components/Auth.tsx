import React, {useState} from 'react';
import {formatAuthError, ProviderButton} from './AuthButtons';
import {type InfoPageId} from './InfoPages';
import {inputStyle, NumberRow, PrimaryButton, Segmented} from './Sheet';
import {C} from './theme';

function Screen({children}: {children: React.ReactNode}) {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center px-6 py-10"
      style={{backgroundColor: C.paper}}
    >
      <main className="bk-fade-in flex w-full max-w-[380px] flex-col">
        <span
          className="font-display text-[22px] font-extrabold tracking-[-0.03em] select-none"
          style={{color: C.ink}}
        >
          tide
        </span>
        {children}
      </main>
    </div>
  );
}

function Title({title, sub}: {title: string; sub: string}) {
  return (
    <header className="mt-8 mb-7">
      <h1
        className="font-display m-0 text-[30px] font-bold leading-[1.15] tracking-[-0.03em]"
        style={{color: C.ink}}
      >
        {title}
      </h1>
      <p className="mt-2 mb-0 text-[14.5px]" style={{color: C.soft}}>
        {sub}
      </p>
    </header>
  );
}

const linkStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  padding: '6px 4px',
  color: C.soft,
  fontSize: 13,
  fontWeight: 600,
};

export function SignIn({
  onStart,
  onGoogleSignIn,
  onAppleSignIn,
  onReplayOnboarding,
  onOpenInfo,
}: {
  onStart: (name: string) => void;
  onGoogleSignIn?: () => Promise<void>;
  onAppleSignIn?: () => Promise<void>;
  onReplayOnboarding?: () => void;
  onOpenInfo?: (page: InfoPageId) => void;
}) {
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setMsg('Isi nama panggilanmu dulu.');
      return;
    }
    onStart(name.trim());
  };

  const handleProvider = async (provider: 'google' | 'apple') => {
    if (busy) return;
    setBusy(provider);
    setMsg('');
    try {
      if (provider === 'google') await onGoogleSignIn?.();
      else await onAppleSignIn?.();
    } catch (err) {
      setMsg(formatAuthError(err, provider));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <Title title="Selamat datang" sub="Masuk untuk sinkronisasi, atau mulai tanpa akun." />

      <div className="flex flex-col gap-2.5">
        {onGoogleSignIn && (
          <ProviderButton
            provider="google"
            busy={busy !== null}
            label={busy === 'google' ? 'Menghubungkan…' : 'Lanjut dengan Google'}
            onPress={() => void handleProvider('google')}
          />
        )}
        {onAppleSignIn && (
          <ProviderButton
            provider="apple"
            busy={busy !== null}
            label={busy === 'apple' ? 'Menghubungkan…' : 'Lanjut dengan Apple'}
            onPress={() => void handleProvider('apple')}
          />
        )}
      </div>

      <div className="my-5 flex items-center gap-3 text-[12px]" style={{color: C.soft}}>
        <span className="h-px flex-1" style={{backgroundColor: C.line}} />
        atau
        <span className="h-px flex-1" style={{backgroundColor: C.line}} />
      </div>

      <form onSubmit={submit} className="flex flex-col gap-2.5">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setMsg('');
          }}
          maxLength={30}
          placeholder="Nama panggilan"
          aria-label="Nama panggilan"
          style={inputStyle}
        />
        <PrimaryButton type="submit" disabled={busy !== null}>
          Mulai tanpa akun
        </PrimaryButton>
      </form>

      <p role="alert" className="mt-3 mb-0 min-h-[20px] text-center text-[13px] font-semibold" style={{color: C.danger}}>
        {msg}
      </p>

      <footer className="mt-4 flex flex-wrap items-center justify-center gap-x-3">
        {onReplayOnboarding && (
          <button type="button" onClick={onReplayOnboarding} style={linkStyle}>
            Panduan
          </button>
        )}
        {onOpenInfo &&
          (
            [
              ['terms', 'Syarat'],
              ['privacy', 'Privasi'],
              ['help', 'Bantuan'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" onClick={() => onOpenInfo(id)} style={linkStyle}>
              {label}
            </button>
          ))}
      </footer>
    </Screen>
  );
}

export function QuickSetup({
  name,
  today,
  initialCycle = 28,
  initialPeriod = 5,
  initialMode = 'light',
  showNameInput = false,
  onSwitchToSignIn,
  onThemeChange,
  onComplete,
  onSkip,
}: {
  name: string;
  today: string;
  initialCycle?: number;
  initialPeriod?: number;
  initialMode?: string;
  showNameInput?: boolean;
  onSwitchToSignIn?: () => void;
  onThemeChange: (patch: {colorMode?: 'light' | 'dark'}) => void;
  onComplete: (opts: {
    name?: string;
    lastStart?: string;
    cycle: number;
    period: number;
    colorMode: 'light' | 'dark';
  }) => void;
  onSkip: () => void;
}) {
  const [localName, setLocalName] = useState(name || '');
  const [lastStart, setLastStart] = useState('');
  const [cycle, setCycle] = useState(initialCycle);
  const [period, setPeriod] = useState(initialPeriod);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(initialMode === 'dark' ? 'dark' : 'light');
  const shownName = (showNameInput ? localName : name).trim();

  const label = (text: string, htmlFor: string) => (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold" style={{color: C.soft}}>
      {text}
    </label>
  );

  return (
    <Screen>
      <Title
        title={shownName ? `Atur cepat, ${shownName}` : 'Atur cepat'}
        sub="Semua bisa diubah lagi nanti di Pengaturan."
      />

      <div className="flex flex-col gap-4">
        {showNameInput && (
          <div>
            {label('Nama panggilan (opsional)', 'qs-name')}
            <input
              id="qs-name"
              value={localName}
              maxLength={30}
              onChange={(e) => setLocalName(e.target.value)}
              style={inputStyle}
            />
          </div>
        )}
        <div>
          {label('Hari pertama haid terakhir (opsional)', 'qs-last-start')}
          <input
            id="qs-last-start"
            type="date"
            max={today}
            value={lastStart}
            onChange={(e) => setLastStart(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div style={{borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`}} className="py-1">
          <NumberRow label="Panjang siklus" value={cycle} min={21} max={45} onChange={setCycle} />
          <NumberRow label="Lama haid" value={period} min={2} max={10} onChange={setPeriod} />
        </div>
        <Segmented
          label="Tampilan"
          value={colorMode}
          onChange={(mode) => {
            setColorMode(mode);
            onThemeChange({colorMode: mode});
          }}
          options={[
            {id: 'light', label: 'Terang'},
            {id: 'dark', label: 'Gelap'},
          ]}
        />
      </div>

      <PrimaryButton
        className="mt-7"
        onClick={() =>
          onComplete({
            ...(showNameInput && localName.trim() ? {name: localName.trim()} : {}),
            lastStart: lastStart || undefined,
            cycle,
            period,
            colorMode,
          })
        }
      >
        Simpan dan mulai
      </PrimaryButton>
      <div className="mt-2 flex flex-col items-center">
        <button type="button" onClick={onSkip} style={linkStyle}>
          Lewati dulu
        </button>
        {onSwitchToSignIn && (
          <button type="button" onClick={onSwitchToSignIn} style={{...linkStyle, color: C.ink}}>
            Sudah punya akun? Masuk
          </button>
        )}
      </div>
    </Screen>
  );
}
