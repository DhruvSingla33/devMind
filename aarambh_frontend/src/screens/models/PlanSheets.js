import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useBreakpoint } from '../../theme/responsive';
import { FONTS, usePalette } from './aarambhPalette';
import { PRICE } from './modelsData';
import { allowTrial, isProUser, turnOnProPreview, usePlanState } from './planStore';
import { Btn, LockIcon, Segmented, Sheet, useToast } from './ui';

const BILLING_OPTIONS = [
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly', save: 'Save 61%' },
];
const DEFAULT_WHY = 'Log in or create a free account to save your progress.';

// One controller for the design's auth, payment and paywall overlays.
// Usage: const plan = usePlanSheets({ onSeePlans }); then render {plan.elements}.
export function usePlanSheets({ onSeePlans, onWallClosed, onTrialModel } = {}) {
  const { user, isAuthenticated } = useAuth();
  const planState = usePlanState();
  const isPro = isProUser(user, planState);
  const [toast, toastEl] = useToast();
  const [billing, setBilling] = useState('year');

  const [auth, setAuth] = useState({ open: false, why: DEFAULT_WHY });
  const afterLogin = useRef(null);
  const [pay, setPay] = useState({ open: false, step: 'main' });
  const [wall, setWall] = useState({ open: false, mode: 'model', name: '', model: null });

  const openAuth = (why, then) => {
    afterLogin.current = then || null;
    setAuth({ open: true, why: why || DEFAULT_WHY });
  };
  const openPay = () => {
    if (!isAuthenticated) {
      openAuth('Create a free account first, then choose your Pro plan.', () => setPay({ open: true, step: 'main' }));
      return;
    }
    if (isPro) {
      toast('You’re already on Pro');
      return;
    }
    setPay({ open: true, step: 'main' });
  };
  const showWall = (model) => setWall({ open: true, mode: 'model', name: model.name, model });
  const showFeatureWall = (name) => setWall({ open: true, mode: 'feature', name, model: null });

  const closeWall = () => {
    const wasModel = wall.mode === 'model';
    setWall((w) => ({ ...w, open: false }));
    if (wasModel) onWallClosed?.();
  };
  const wallPro = () => {
    setWall((w) => ({ ...w, open: false }));
    if (wall.mode === 'feature') openPay();
    else onSeePlans?.();
  };
  const wallTry = () => {
    setWall((w) => ({ ...w, open: false }));
    if (wall.mode === 'feature') {
      allowTrial('ecg-all');
      toast('All ECG conditions unlocked for now');
    } else if (wall.model) {
      allowTrial(wall.model.id);
      onTrialModel?.(wall.model);
    }
  };

  const elements = (
    <>
      <AuthSheet
        visible={auth.open}
        why={auth.why}
        toast={toast}
        onClose={() => setAuth((a) => ({ ...a, open: false }))}
        onDone={(name) => {
          setAuth((a) => ({ ...a, open: false }));
          toast(`Welcome, ${(name || 'there').split(' ')[0]}!`);
          const f = afterLogin.current;
          afterLogin.current = null;
          if (f) f();
        }}
      />
      <PaySheet
        visible={pay.open}
        step={pay.step}
        billing={billing}
        setBilling={setBilling}
        onClose={() => setPay((p) => ({ ...p, open: false }))}
        onPay={() => setPay({ open: true, step: 'preview' })}
        onProPreview={() => {
          turnOnProPreview(PRICE[billing].label);
          setPay((p) => ({ ...p, open: false }));
          toast('Pro preview is on ★');
        }}
      />
      <WallSheet visible={wall.open} mode={wall.mode} name={wall.name} onClose={closeWall} onPro={wallPro} onTry={wallTry} />
      {toastEl}
    </>
  );

  return { isPro, planState, billing, setBilling, openAuth, openPay, showWall, showFeatureWall, toast, elements };
}

function useWide() {
  const { width } = useBreakpoint();
  return (width ?? 0) >= 620;
}

function H2({ children }) {
  const { c } = usePalette();
  return <Text style={[st.h2, { color: c.ink, fontFamily: FONTS.display }]}>{children}</Text>;
}

function Sub({ children }) {
  const { c } = usePalette();
  return <Text style={[st.sub, { color: c.muted, fontFamily: FONTS.body }]}>{children}</Text>;
}

function Small({ children }) {
  const { c } = usePalette();
  return <Text style={[st.small, { color: c.muted, fontFamily: FONTS.body }]}>{children}</Text>;
}

function AuthSheet({ visible, why, onClose, onDone, toast }) {
  const { c } = usePalette();
  const wide = useWide();
  const { requestOtp, confirmOtp, requestGoogleSignIn, isGoogleReady } = useAuth();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const boxes = useRef([]);

  const reset = () => {
    setStep(1);
    setErr('');
    setOtp(['', '', '', '', '', '']);
  };
  const close = () => {
    reset();
    onClose();
  };

  const send = async () => {
    const n = name.trim();
    const p = phone.replace(/\D/g, '');
    if (n.length < 2) return setErr('Please enter your name.');
    if (!/^[6-9]\d{9}$/.test(p)) return setErr('Enter a valid 10‑digit Indian mobile number.');
    setBusy(true);
    setErr('');
    try {
      await requestOtp(p, 'login');
      setOtp(['', '', '', '', '', '']);
      setStep(2);
      setTimeout(() => boxes.current[0]?.focus(), 60);
    } catch (e) {
      setErr(e?.response?.data?.message || 'Could not send the OTP. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await requestOtp(phone.replace(/\D/g, ''), 'login');
      toast('OTP sent again');
    } catch {
      toast('Could not resend the OTP');
    }
  };

  const setDigit = (i, v) => {
    const digits = v.replace(/\D/g, '');
    const next = [...otp];
    if (digits.length > 1) {
      digits.slice(0, 6).split('').forEach((d, j) => {
        if (i + j < 6) next[i + j] = d;
      });
      setOtp(next);
      boxes.current[Math.min(5, i + digits.length)]?.focus();
      return;
    }
    next[i] = digits;
    setOtp(next);
    if (digits && i < 5) boxes.current[i + 1]?.focus();
  };

  const verify = async () => {
    const code = otp.join('');
    if (code.length < 6) return setErr('Enter all 6 digits.');
    setBusy(true);
    setErr('');
    try {
      await confirmOtp(phone.replace(/\D/g, ''), code, 'login', name.trim());
      reset();
      onDone(name.trim());
    } catch (e) {
      setErr(e?.response?.data?.message || 'That OTP is not right. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const p = phone.replace(/\D/g, '');
  const input = [st.input, { borderColor: c.line, backgroundColor: c.bg, color: c.ink, fontFamily: FONTS.body }];

  return (
    <Sheet visible={visible} onClose={close} wide={wide}>
      {step === 1 ? (
        <View>
          <H2>Welcome to Aarambh</H2>
          <Sub>{why}</Sub>
          <Pressable
            onPress={() => (isGoogleReady ? requestGoogleSignIn() : toast('Google sign‑in is not available right now'))}
            style={[st.gbtn, { borderColor: c.line, backgroundColor: c.surface }]}
          >
            <Text style={{ color: '#EA4335', fontWeight: '800', fontSize: 18 }}>G</Text>
            <Text style={{ color: c.ink, fontWeight: '700', fontFamily: FONTS.body }}>Continue with Google</Text>
          </Pressable>
          <View style={st.or}>
            <View style={[st.orLine, { backgroundColor: c.line }]} />
            <Text style={{ color: c.muted, fontSize: 13 }}>or use your phone</Text>
            <View style={[st.orLine, { backgroundColor: c.line }]} />
          </View>
          <Text style={[st.label, { color: c.ink }]}>Your name</Text>
          <TextInput value={name} onChangeText={setName} placeholder="e.g. Mukul Singla" placeholderTextColor={c.muted} autoComplete="name" style={input} />
          <Text style={[st.label, { color: c.ink }]}>Mobile number</Text>
          <View style={[st.phone, { borderColor: c.line, backgroundColor: c.bg }]}>
            <Text style={[st.cc, { color: c.muted, borderRightColor: c.line }]}>+91</Text>
            <TextInput
              value={phone}
              onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
              placeholder="98765 43210"
              placeholderTextColor={c.muted}
              keyboardType="number-pad"
              autoComplete="tel"
              onSubmitEditing={send}
              style={[st.phoneInput, { color: c.ink, fontFamily: FONTS.body }]}
            />
          </View>
          <Text style={[st.err, { color: c.err }]}>{err}</Text>
          <Btn title={busy ? 'Sending…' : 'Send OTP'} full onPress={send} disabled={busy} />
          <Small>By continuing you agree to the Terms and Privacy Policy.</Small>
        </View>
      ) : (
        <View>
          <H2>Enter the OTP</H2>
          <View style={st.row}>
            <Sub>
              Sent to <Text style={{ fontWeight: '700', color: c.ink }}>+91 {p.slice(0, 5)} {p.slice(5)}</Text>.{' '}
            </Sub>
            <Pressable onPress={reset}>
              <Text style={[st.link, { color: c.sun }]}>Change</Text>
            </Pressable>
          </View>
          <View style={st.otp}>
            {otp.map((d, i) => (
              <TextInput
                key={i}
                ref={(r) => (boxes.current[i] = r)}
                value={d}
                onChangeText={(v) => setDigit(i, v)}
                onKeyPress={(e) => {
                  if (e.nativeEvent.key === 'Backspace' && !otp[i] && i > 0) boxes.current[i - 1]?.focus();
                }}
                keyboardType="number-pad"
                maxLength={i === 0 ? 6 : 1}
                accessibilityLabel={`Digit ${i + 1}`}
                style={[st.otpBox, { borderColor: c.line, backgroundColor: c.bg, color: c.ink }]}
              />
            ))}
          </View>
          <Text style={[st.err, { color: c.err }]}>{err}</Text>
          <Btn title={busy ? 'Verifying…' : 'Verify and continue'} full onPress={verify} disabled={busy} />
          <View style={[st.row, { justifyContent: 'center', marginTop: 8 }]}>
            <Text style={{ color: c.muted, fontSize: 13 }}>Didn’t get it? </Text>
            <Pressable onPress={resend}>
              <Text style={[st.link, { color: c.sun }]}>Resend OTP</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Sheet>
  );
}

function PaySheet({ visible, step, billing, setBilling, onClose, onPay, onProPreview }) {
  const { c } = usePalette();
  const wide = useWide();
  const [method, setMethod] = useState('UPI');
  const P = PRICE[billing];
  return (
    <Sheet visible={visible} onClose={onClose} wide={wide}>
      {step === 'main' ? (
        <View>
          <H2>Upgrade to Pro</H2>
          <Sub>Unlock every model and every new release.</Sub>
          <View style={{ marginBottom: 12 }}>
            <Segmented value={billing} onChange={setBilling} options={BILLING_OPTIONS} />
          </View>
          <View style={[st.sum, { backgroundColor: c.surface2 }]}>
            <View style={st.sumRow}>
              <Text style={{ color: c.ink }}>Aarambh Pro, {P.label}</Text>
              <Text style={{ color: c.ink }}>₹{P.p}</Text>
            </View>
            <View style={st.sumRow}>
              <Text style={{ color: c.muted, fontSize: 14 }}>Taxes</Text>
              <Text style={{ color: c.muted, fontSize: 14 }}>Included</Text>
            </View>
            <View style={[st.sumRow, st.tot, { borderTopColor: c.line }]}>
              <Text style={[st.totText, { color: c.ink }]}>Total today</Text>
              <Text style={[st.totText, { color: c.ink }]}>₹{P.p}</Text>
            </View>
          </View>
          <View style={st.paysel}>
            {['UPI', 'Card', 'Netbanking'].map((m) => {
              const on = m === method;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMethod(m)}
                  accessibilityState={{ selected: on }}
                  style={[st.payBtn, { borderColor: on ? c.sun : c.line, backgroundColor: on ? `${c.sun}1A` : c.surface }]}
                >
                  <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14 }}>{m}</Text>
                </Pressable>
              );
            })}
          </View>
          <Btn title={`Pay ₹${P.p} securely`} full onPress={onPay} />
          <Small>Cancel anytime from your account.</Small>
        </View>
      ) : (
        <View>
          <LockIcon star />
          <H2>Payments open at launch</H2>
          <Sub>This is a preview of the checkout. You can switch on a Pro preview to see the full Pro experience on this device.</Sub>
          <Btn title="Turn on Pro preview" full onPress={onProPreview} />
          <Btn title="Maybe later" variant="dark" full onPress={onClose} style={{ marginTop: 8 }} />
        </View>
      )}
    </Sheet>
  );
}

function WallSheet({ visible, mode, name, onClose, onPro, onTry }) {
  const wide = useWide();
  const feature = mode === 'feature';
  return (
    <Sheet visible={visible} onClose={onClose} wide={wide}>
      <LockIcon />
      <H2>
        {name} {feature ? 'is a Pro condition' : 'is a Pro model'}
      </H2>
      <Sub>
        {feature
          ? 'Free in ECG Lab: normal and sinus rhythms, STEMI, NSTEMI and pericarditis. Pro unlocks arrhythmias, heart blocks, bundle branch blocks, WPW, electrolytes and more.'
          : 'Go Pro to unlock it, along with every model we release next.'}
      </Sub>
      <Btn title={feature ? 'Upgrade to Pro' : 'See Pro plans'} full onPress={onPro} />
      <Btn
        title={feature ? 'Try all conditions free during launch' : 'Try it free during launch'}
        variant="dark"
        full
        onPress={onTry}
        style={{ marginTop: 8 }}
      />
    </Sheet>
  );
}

const st = StyleSheet.create({
  h2: { fontSize: 26, fontWeight: '800', marginTop: 4, marginBottom: 4, paddingRight: 40, letterSpacing: -0.5 },
  sub: { fontSize: 15, marginBottom: 16, lineHeight: 22 },
  small: { fontSize: 13, textAlign: 'center', marginTop: 8 },
  gbtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1.5, borderRadius: 14, padding: 12 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 14 },
  orLine: { flex: 1, height: 1 },
  label: { fontSize: 14, fontWeight: '700', marginBottom: 5 },
  input: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, fontSize: 16, marginBottom: 12 },
  phone: { flexDirection: 'row', borderWidth: 1.5, borderRadius: 12, overflow: 'hidden', marginBottom: 12 },
  cc: { paddingVertical: 12, paddingLeft: 14, paddingRight: 10, borderRightWidth: 1, fontSize: 16 },
  phoneInput: { flex: 1, paddingVertical: 12, paddingHorizontal: 14, fontSize: 16 },
  err: { fontSize: 14, minHeight: 20, marginTop: -4, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  link: { fontWeight: '700', paddingVertical: 6 },
  otp: { flexDirection: 'row', gap: 8, justifyContent: 'space-between', marginTop: 6, marginBottom: 14 },
  otpBox: { flex: 1, maxWidth: 52, textAlign: 'center', fontSize: 22, fontWeight: '800', borderWidth: 1.5, borderRadius: 12, paddingVertical: 10 },
  sum: { borderRadius: 16, padding: 14, marginTop: 6, marginBottom: 14 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  tot: { borderTopWidth: 1, marginTop: 6, paddingTop: 10 },
  totText: { fontWeight: '800', fontSize: 18 },
  paysel: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  payBtn: { flex: 1, borderWidth: 1.5, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
});
