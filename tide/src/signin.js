import React, { useState } from 'react';
import { Platform, Pressable, SafeAreaView, View } from 'react-native';
import { TideLogo } from './doodles';
import { formatAuthError, signInWithApple, signInWithEmail, signInWithGoogle, signUpWithEmail } from './firebase';
import { KeyboardAwareScrollView } from './keyboard';
import { Ambient, BText, Box, Button, C, Glyph, RoughLine } from './theme';

export function SignIn({ onStart, onReplayOnboarding, onOpenInfo }) {
  const [name, setName] = useState('');
  const [emailMode, setEmailMode] = useState('none'); // 'none' | 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState('');

  const submitName = () => {
    if (!name.trim()) {
      setMsg('Isi nama panggilanmu dulu.');
      return;
    }
    onStart(name.trim());
  };

  const handleProvider = async (provider) => {
    if (busy) return;
    setBusy(provider);
    setMsg('');
    try {
      if (provider === 'google') await signInWithGoogle();
      else await signInWithApple();
    } catch (err) {
      setMsg(formatAuthError(err, provider));
    } finally {
      setBusy(null);
    }
  };

  const handleEmailAuth = async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setMsg('Isi email dan kata sandi terlebih dahulu.');
      return;
    }
    setBusy('email');
    setMsg('');
    try {
      if (emailMode === 'register') {
        await signUpWithEmail(email, password, name.trim());
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setMsg(formatAuthError(err, 'email'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
      <Ambient dark={C.paper === '#15121F'} />
      <KeyboardAwareScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}
      >
        <View style={{ width: '100%', maxWidth: 380 }}>
            <View style={{ gap: 10 }}>
<<<<<<< HEAD
              <View style={{ alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <TideLogo size={26} />
                <BText size={15.5} color={C.soft} style={{ textAlign: 'center' }}>
                  Kenali siklusmu, satu bulan demi satu bulan.
=======
              <View style={{ alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
                <TideLogo size={26} />
                <BText title size={26} weight={800} style={{ marginTop: 14 }}>
                  Selamat datang
                </BText>
                <BText size={15.5} color={C.soft}>
                  Masuk untuk sinkronisasi, atau mulai tanpa akun.
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
                </BText>
              </View>

              {Platform.OS === 'web' && (
                <View style={{ gap: 8 }}>
                  <Button
                    label={busy === 'google' ? 'Menghubungkan…' : 'Lanjut dengan Google'}
                    fill={C.card}
                    color={C.ink}
                    disabled={busy !== null}
                    onPress={() => void handleProvider('google')}
                  />
                  <Button
                    label={busy === 'apple' ? 'Menghubungkan…' : 'Lanjut dengan Apple'}
                    fill="#1F1B2E"
                    color="#FFFFFF"
                    disabled={busy !== null}
                    onPress={() => void handleProvider('apple')}
                  />
                </View>
              )}

              {emailMode === 'none' ? (
                <Pressable
                  onPress={() => { setEmailMode('login'); setMsg(''); }}
                  style={{
                    alignItems: 'center',
                    paddingVertical: 9,
                    borderRadius: 999,
                    backgroundColor: C.lilac,
                    borderWidth: 1.5,
                    borderColor: `${C.violet}33`,
                  }}
                >
                  <BText size={14.5} weight={800} color={C.violet}>
                    Masuk atau daftar dengan Email
                  </BText>
                </Pressable>
              ) : (
                <View style={{ gap: 8, backgroundColor: C.paper, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <BText size={15} weight={800} color={C.violet}>
                      {emailMode === 'register' ? 'Buat akun Tide' : 'Masuk dengan Email'}
                    </BText>
                    <Pressable onPress={() => setEmailMode('none')}>
                      <Glyph name="close" size={16} color={C.soft} />
                    </Pressable>
                  </View>
                  <Box
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                  <Box
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Kata sandi (min. 6 karakter)"
                    secureTextEntry
                  />
                  <Button
                    label={busy === 'email' ? 'Memproses…' : emailMode === 'register' ? 'Daftar akun' : 'Masuk'}
                    fill={C.berry}
                    color="#FFFFFF"
                    disabled={busy !== null}
                    onPress={() => void handleEmailAuth()}
                  />
                  <Pressable onPress={() => { setEmailMode(emailMode === 'login' ? 'register' : 'login'); setMsg(''); }}>
                    <BText size={13.5} color={C.violet} weight={700} style={{ textAlign: 'center', paddingTop: 2 }}>
                      {emailMode === 'login' ? 'Belum punya akun? Daftar di sini' : 'Sudah punya akun? Masuk di sini'}
                    </BText>
                  </Pressable>
                </View>
              )}

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 }}>
                <RoughLine style={{ flex: 1 }} />
                <BText size={13.5} color={C.soft}>atau</BText>
                <RoughLine style={{ flex: 1 }} />
              </View>

              <View style={{ gap: 10 }}>
                <Box
                  value={name}
                  onChangeText={(v) => {
                    setName(v);
                    if (msg) setMsg('');
                  }}
                  maxLength={30}
                  placeholder="Nama panggilan"
                  onSubmitEditing={submitName}
                />
                <Button
                  label="Mulai tanpa akun"
                  fill={C.berry}
                  color={C.onBerry}
                  size="lg"
                  disabled={busy !== null}
                  onPress={submitName}
                />
              </View>

              {!!msg && (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 2 }}>
                  <Glyph name="alert" size={16} color={C.berry} />
                  <BText size={14.5} color={C.berry} style={{ flexShrink: 1 }}>{msg}</BText>
                </View>
              )}
              {onReplayOnboarding && (
                <Pressable onPress={onReplayOnboarding} style={{ alignItems: 'center', paddingTop: 6 }}>
                  <BText size={13} weight={600} color={C.soft}>
                    Panduan
                  </BText>
                </Pressable>
              )}
              {onOpenInfo && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    paddingTop: 10,
                    marginTop: 4,
                    borderTopWidth: 1,
                    borderTopColor: C.line,
                  }}
                >
                  {[
                    ['terms', 'Syarat'],
                    ['privacy', 'Privasi'],
                    ['help', 'Bantuan'],
                  ].map(([id, label], idx) => (
                    <React.Fragment key={id}>
                      {idx > 0 && <BText size={12} color={C.line}>·</BText>}
                      <Pressable onPress={() => onOpenInfo(id)} hitSlop={8}>
                        <BText size={12.5} weight={600} color={C.soft}>{label}</BText>
                      </Pressable>
                    </React.Fragment>
                  ))}
                </View>
              )}
            </View>
          </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
