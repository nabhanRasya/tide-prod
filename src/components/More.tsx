import React, {useState} from 'react';
import {DoctorReport} from './DoctorReport';
import {Mascot} from './doodles';
import {BText, Button, C, Glyph, Rough, Sketch} from './theme';

const rowStyle: React.CSSProperties = {display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center'};

function Box({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  secureTextEntry = false,
  readOnly = false,
  maxLength,
  ariaLabel,
  style,
  inputStyle,
  autoFocus = false,
  inputMode,
}: {
  value: string;
  onChangeText?: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  ariaLabel?: string;
  style?: React.CSSProperties;
  inputStyle?: React.CSSProperties;
  autoFocus?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  return (
    <div style={{position: 'relative', ...style}}>
      <Rough fill={C.card} stroke={C.line} width={1} radius={13} />
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChangeText?.(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          maxLength={maxLength}
          aria-label={ariaLabel}
          style={{
            position: 'relative',
            width: '100%',
            padding: '12px 12px',
            background: 'transparent',
            border: 'none',
            fontSize: 14.5,
            lineHeight: 1.5,
            color: C.ink,
            resize: 'vertical',
            outline: 'none',
            ...inputStyle,
          }}
        />
      ) : (
        <input
          type={secureTextEntry ? 'password' : 'text'}
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChangeText?.(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          maxLength={maxLength}
          aria-label={ariaLabel}
          autoFocus={autoFocus}
          style={{
            position: 'relative',
            width: '100%',
            minHeight: 44,
            padding: '12px 12px',
            background: 'transparent',
            border: 'none',
            fontSize: 15,
            color: C.ink,
            outline: 'none',
            ...inputStyle,
          }}
        />
      )}
    </div>
  );
}

function ResetButton({onReset, label = 'Hapus semua data'}: {onReset: () => void; label?: string}) {
  const [sure, setSure] = useState(false);
  return (
    <div style={rowStyle}>
      <Button
        label={sure ? 'Ketuk lagi untuk menghapus semua' : label}
        color={C.danger}
        fill={sure ? C.blush : C.card}
        size="sm"
        onPress={() => {
          if (sure) onReset();
          setSure(!sure);
        }}
      />
      {sure && (
        <Button label="Batal" size="sm" onPress={() => setSure(false)} />
      )}
    </div>
  );
}

export function Extras({data, today}: {data: any; today: string}) {
  return <DoctorReport data={data} today={today} />;
}

export function Lock({
  pin,
  onOpen,
  onForget,
}: {
  pin: string | null;
  onOpen: () => void;
  onForget: () => void;
}) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);

  return (
    <div
      className="bk-paper-dots"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Sketch pad={28} style={{width: '100%', maxWidth: 420}}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            textAlign: 'center',
          }}
        >
          <Mascot phase="kunci" size={116} />
          <BText title variant="title2" weight={700}>
            Tide terkunci
          </BText>
          <Box
            value={text}
            autoFocus
            inputMode="numeric"
            secureTextEntry
            placeholder="PIN 4 angka"
            ariaLabel="Masukkan PIN"
            style={{width: 190}}
            inputStyle={{textAlign: 'center', letterSpacing: '0.28em', minHeight: 46}}
            onChangeText={(t) => {
              const v = t.replace(/\D/g, '').slice(0, 4);
              setText(v);
              setBad(false);
              if (v.length === 4) {
                if (v === pin) onOpen();
                else {
                  setBad(true);
                  setText('');
                }
              }
            }}
          />
          {bad && (
            <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
              <Glyph name="alert" size={16} color={C.danger} />
              <BText variant="footnote" weight={600} color={C.danger}>PIN salah.</BText>
            </div>
          )}
          <BText variant="footnote" color={C.soft}>
            Lupa PIN? Satu-satunya jalan adalah menghapus semua data.
          </BText>
          <ResetButton onReset={onForget} />
        </div>
      </Sketch>
    </div>
  );
}
