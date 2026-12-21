import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useBreakpoint } from '../../theme/responsive';
import { createProOrder, startProTrial, verifyPayment } from '../../api/payments.api';
import { extractErrorMessage } from '../../api/client';
import RazorpayCheckout from '../../components/RazorpayCheckout';
import { FONTS, usePalette } from './aarambhPalette';
import { PRICE, COUPONS } from './modelsData';
import { isProUser, setPendingTrial, setPendingUpgrade, trialInfo, TRIAL_ENABLED, usePlanState } from './planStore';
import { Btn, LockIcon, Segmented, Sheet, useToast } from './ui';

const BILLING_OPTIONS = [
  { value: 'month', label: 'Monthly' },
  { value: 'half', label: '6 months' },
  { value: 'year', label: 'Yearly' },
];
const DEFAULT_WHY = 'Log in or create a free account to save your progress.';

// One controller for the design's auth, payment and paywall overlays.
// Usage: const plan = usePlanSheets({ onSeePlans }); then render {plan.elements}.
// `onNeedAuth(mode)` is an optional hook the host screen passes so that any
// "please log in first" moment navigates to the real Login/Signup screens
// (mode is 'signup' when the action implies creating an account, else 'login').
// When it's not provided we fall back to the inline AuthSheet modal.
export function usePlanSheets({ onSeePlans, onWallClosed, onTrialModel, onNeedAuth } = {}) {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const planState = usePlanState();
  const isPro = isProUser(user);
  // True while the user's Pro access comes from the free signup trial (not a
  // payment). Used to keep some premium content locked for trial users even
  // though they are otherwise Pro — see the liver lab's paid-only patients.
  const isTrial = TRIAL_ENABLED && isPro && !!user?.isTrialPlan;
  const [toast, toastEl] = useToast();
  const [billing, setBilling] = useState('year');

  const [auth, setAuth] = useState({ open: false, why: DEFAULT_WHY });
  const afterLogin = useRef(null);
  const [pay, setPay] = useState({ open: false });
  const [order, setOrder] = useState(null); // Razorpay order while Checkout is open
  const [paying, setPaying] = useState(false);
  const [startingTrial, setStartingTrial] = useState(false);
  const [wall, setWall] = useState({ open: false, mode: 'model', name: '', model: null });

  // Eligible for the one-time free trial: signed in, not already Pro, and has
  // never started a trial before (trialStartedAt is set for life once claimed).
  const canStartTrial = TRIAL_ENABLED && isAuthenticated && !isPro && !user?.trialStartedAt;

  // Claim the one-time 1-day Pro trial, then refresh the user so Pro unlocks
  // and the trial banner flips to "active" everywhere.
  const startTrial = async () => {
    if (!isAuthenticated) {
      openAuth('Create a free account first to start your free trial.', null);
      return;
    }
    if (!canStartTrial || startingTrial) return;
    setStartingTrial(true);
    try {
      await startProTrial();
      await refreshUser();
      toast('Your 1-day Pro trial has started 🎉');
    } catch (e) {
      toast(extractErrorMessage(e) || 'Could not start your free trial');
    } finally {
      setStartingTrial(false);
    }
  };

  const openAuth = (why, then, intent) => {
    // Prefer navigating to the full auth screens when the host wired it up.
    // The deferred action (`then`) can't survive a screen change, so the user
    // simply repeats it after logging in (e.g. tap "Get Pro" again). `intent`
    // ('trial' | 'pro') lets the host tailor the Signup screen — e.g. show a
    // "signup to start your free trial" highlight on the trial path.
    if (onNeedAuth) {
      onNeedAuth(then ? 'signup' : 'login', intent);
      return;
    }
    afterLogin.current = then || null;
    setAuth({ open: true, why: why || DEFAULT_WHY });
  };
  const openPay = () => {
    // A genuinely-paid Pro (not the free trial) can't upgrade again.
    if (isAuthenticated && isPro && !trialInfo(user).isTrial) {
      toast('You’re already on Pro');
      return;
    }
    // The pay sheet now opens for EVERYONE — a logged-out visitor can pick a
    // plan and apply a coupon here, and only has to sign up when they tap "Pay"
    // (startProPayment gates auth at that point). This gives the full
    // "apply coupon, see the discount" feel before any login.
    setPay({ open: true, coupon: null });
  };

  // Called on the landing screen's focus after a logged-out visitor signs up
  // mid-checkout: restores the plan + coupon they had and reopens the pay sheet
  // right where they left off, with the coupon already applied.
  const resumeUpgrade = ({ billing: b, coupon } = {}) => {
    if (isAuthenticated && isPro && !trialInfo(user).isTrial) {
      toast('You’re already on Pro');
      return;
    }
    if (b) setBilling(b);
    setPay({ open: true, coupon: coupon || null });
  };

  // Create the order on the server (amount is server-trusted), then open Checkout.
  // couponCode is optional; the backend re-validates it and recomputes the total.
  const startProPayment = async (couponCode) => {
    // Checkout is where we finally require an account. A logged-out visitor who
    // reaches this point has already picked a plan and maybe applied a coupon in
    // the sheet — remember both, send them to sign up, and the landing screen
    // reopens the sheet (coupon pre-applied) once they're back.
    if (!isAuthenticated) {
      setPendingUpgrade({ billing, coupon: couponCode || null });
      // Close this sheet first — otherwise it stays mounted on top and hides the
      // signup screen we're about to navigate to. The pending payload reopens it
      // (coupon pre-applied) once the visitor is back after signing up.
      setPay((p) => ({ ...p, open: false }));
      openAuth('Create your free account to finish checkout.', () => setPay({ open: true, coupon: couponCode || null }), 'pro');
      return;
    }
    setPaying(true);
    try {
      const created = await createProOrder(billing, couponCode);
      setOrder(created);
    } catch (e) {
      setPaying(false);
      const msg = extractErrorMessage(e);
      if (/already on aarambh pro|already purchased/i.test(msg)) {
        await refreshUser();
        setPay({ open: false });
        toast('You’re already on Pro');
      } else {
        toast(msg || 'Could not start the payment');
      }
    }
  };

  const onProSuccess = async (response) => {
    setOrder(null);
    try {
      await verifyPayment({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });
      await refreshUser();
      setPay({ open: false });
      toast('Welcome to Aarambh Pro ★');
    } catch {
      toast('Payment received — Pro will activate shortly');
    } finally {
      setPaying(false);
    }
  };

  const onProDismiss = () => {
    setOrder(null);
    setPaying(false);
  };

  const onProFailure = (msg) => {
    setOrder(null);
    setPaying(false);
    toast(msg || 'Payment failed. Please try again.');
  };
  const showWall = (model) => setWall({ open: true, mode: 'model', name: model.name, model });
  const showFeatureWall = (name, info) => setWall({ open: true, mode: 'feature', name, info: info || null, model: null });

  const closeWall = () => {
    const wasModel = wall.mode === 'model';
    setWall((w) => ({ ...w, open: false }));
    if (wasModel) onWallClosed?.();
  };
  const wallPro = () => {
    setWall((w) => ({ ...w, open: false }));
    // Both walls (a Pro model and a Pro condition inside a lab) now behave the
    // same: head straight for payment. openPay() handles a logged-out visitor
    // by signing them up inline first, then opening the payment sheet.
    openPay();
  };
  const wallTry = () => {
    setWall((w) => ({ ...w, open: false }));
    // "Start free trial": sign the user up (via the real Signup screen), then
    // auto-start the 1-day trial once they're back — and deliberately NOT the
    // payment sheet. We set pendingTrial, never pendingUpgrade, so no payment
    // opens after signup. A visitor who is already signed in and eligible just
    // starts the trial right away.
    if (!isAuthenticated) {
      setPendingTrial();
      openAuth('Create your free account to start your free trial.', () => startTrial(), 'trial');
      return;
    }
    startTrial();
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
        billing={billing}
        setBilling={setBilling}
        paying={paying}
        initialCoupon={pay.coupon}
        onClose={() => setPay((p) => ({ ...p, open: false }))}
        onPay={startProPayment}
      />
      {order ? (
        <RazorpayCheckout
          order={order}
          allMethods
          onSuccess={onProSuccess}
          onDismiss={onProDismiss}
          onFailure={onProFailure}
        />
      ) : null}
      <WallSheet
        visible={wall.open}
        mode={wall.mode}
        name={wall.name}
        info={wall.info}
        showTrial={TRIAL_ENABLED && (!isAuthenticated || canStartTrial)}
        onClose={closeWall}
        onPro={wallPro}
        onTry={wallTry}
      />
      {toastEl}
    </>
  );

  return { isPro, isTrial, canStartTrial, startTrial, startingTrial, planState, billing, setBilling, openAuth, openPay, resumeUpgrade, showWall, showFeatureWall, toast, elements };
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
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const boxes = useRef([]);

  // OTP is always sent to email; the mobile number is collected + saved too.
  const target = email.trim().toLowerCase();
  const digits = phone.replace(/\D/g, '');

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
    if (n.length < 2) return setErr('Please enter your name.');
    if (!/^[6-9]\d{9}$/.test(digits)) return setErr('Enter a valid 10‑digit Indian mobile number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) return setErr('Enter a valid email address.');
    setBusy(true);
    setErr('');
    try {
      await requestOtp(target, 'login');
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
      await requestOtp(target, 'login');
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
      await confirmOtp(target, code, 'login', name.trim(), digits);
      reset();
      onDone(name.trim());
    } catch (e) {
      setErr(e?.response?.data?.message || 'That OTP is not right. Please try again.');
    } finally {
      setBusy(false);
    }
  };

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
            <Text style={{ color: c.muted, fontSize: 13 }}>or continue with OTP</Text>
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
              style={[st.phoneInput, { color: c.ink, fontFamily: FONTS.body }]}
            />
          </View>
          <Text style={[st.label, { color: c.ink }]}>Email address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={c.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            onSubmitEditing={send}
            style={input}
          />
          <Text style={{ color: c.muted, fontSize: 12, marginTop: 6 }}>
            We’ll email your 6-digit login code.
          </Text>
          <Text style={[st.err, { color: c.err }]}>{err}</Text>
          <Btn title={busy ? 'Sending…' : 'Send OTP'} full onPress={send} disabled={busy} />
          <Small>By continuing you agree to the Terms and Privacy Policy.</Small>
        </View>
      ) : (
        <View>
          <H2>Enter the OTP</H2>
          <View style={st.row}>
            <Sub>
              Sent to <Text style={{ fontWeight: '700', color: c.ink }}>{target}</Text>.{' '}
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

// Lightweight, dependency-free confetti burst (RN Animated — works on web too).
// Pieces fall from the top of the sheet, drift sideways, spin and fade. The
// component is mounted only while a celebration is on screen, so remounting it
// replays the animation.
const CONFETTI_COLORS = ['#f59e0b', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899', '#eab308'];
function Confetti({ count = 70 }) {
  const fall = Dimensions.get('window').height || 700; // cover the full-screen sheet
  const pieces = useRef(
    Array.from({ length: count }, (_, i) => ({
      key: i,
      left: Math.random() * 100,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 6 + Math.random() * 8,
      delay: Math.random() * 250,
      duration: 1300 + Math.random() * 900,
      spin: Math.random() * 540,
      drift: (Math.random() - 0.5) * 140,
      anim: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    Animated.parallel(
      pieces.map((p) =>
        Animated.timing(p.anim, {
          toValue: 1,
          duration: p.duration,
          delay: p.delay,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        })
      )
    ).start();
  }, [pieces]);

  return (
    <View pointerEvents="none" style={st.confetti}>
      {pieces.map((p) => {
        const translateY = p.anim.interpolate({ inputRange: [0, 1], outputRange: [-30, fall] });
        const translateX = p.anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] });
        const opacity = p.anim.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] });
        const rotate = p.anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] });
        return (
          <Animated.View
            key={p.key}
            style={{
              position: 'absolute',
              left: `${p.left}%`,
              top: 0,
              width: p.size,
              height: p.size * 0.6,
              borderRadius: 2,
              backgroundColor: p.color,
              opacity,
              transform: [{ translateY }, { translateX }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
}

function PaySheet({ visible, billing, setBilling, paying, initialCoupon, onClose, onPay }) {
  const { c } = usePalette();
  const wide = useWide();
  const P = PRICE[billing];
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(null); // { code, off }
  const [cErr, setCErr] = useState('');
  const [celebrate, setCelebrate] = useState(null); // ₹ saved, shown with confetti
  const celebratedFor = useRef(null);

  // Fire the confetti the moment a coupon becomes applied — whether the visitor
  // typed it, tapped the "Use code …" hint, or it was restored after signup.
  useEffect(() => {
    if (applied && applied.code !== celebratedFor.current) {
      celebratedFor.current = applied.code;
      setCelebrate(applied.off);
      const t = setTimeout(() => setCelebrate(null), 2000);
      return () => clearTimeout(t);
    }
    if (!applied) celebratedFor.current = null;
  }, [applied]);

  // Pre-fill the coupon box with the code that fits the selected plan (e.g.
  // NEWYEAR2027 on Yearly), however the visitor reached this sheet — so they
  // only have to tap Apply. Only touches the box while it's empty or still holds
  // our own suggestion; anything the visitor typed is left alone.
  const suggested = useRef('');
  useEffect(() => {
    if (!visible || applied) return;
    if (code && code !== suggested.current) return;
    const fit = Object.keys(COUPONS).find((k) => COUPONS[k].plans.includes(billing)) || '';
    suggested.current = fit;
    setCode(fit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, billing, applied]);

  // Reset coupon state when the sheet closes, so each fresh open starts clean and
  // the confetti can replay (e.g. tapping the "Use code …" hint again).
  useEffect(() => {
    if (!visible) {
      setApplied(null);
      setCode('');
      setCErr('');
      setCelebrate(null);
      celebratedFor.current = null;
    }
  }, [visible]);

  // Re-apply a coupon the visitor set before signing up: when the sheet reopens
  // after login with an initialCoupon, restore it (if still valid for the plan).
  useEffect(() => {
    if (!visible || !initialCoupon) return;
    const raw = String(initialCoupon).trim().toUpperCase();
    const cp = COUPONS[raw];
    if (cp && cp.plans.includes(billing)) {
      setApplied({ code: raw, off: cp.off });
      setCode(raw);
      setCErr('');
    }
    // Run only when the sheet opens or the handed-back coupon changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialCoupon]);

  // Drop an applied coupon the moment the chosen plan no longer qualifies for it
  // (e.g. the buyer switches from Yearly to Monthly after applying NEWYEAR2027).
  useEffect(() => {
    if (applied && !COUPONS[applied.code]?.plans.includes(billing)) {
      setApplied(null);
      setCErr('');
    }
  }, [billing, applied]);

  const applyCode = () => {
    const raw = code.trim().toUpperCase();
    if (!raw) return;
    const cp = COUPONS[raw];
    if (!cp) {
      setApplied(null);
      setCErr('That code isn’t valid.');
      return;
    }
    if (!cp.plans.includes(billing)) {
      setApplied(null);
      setCErr('This code works on the yearly plan only.');
      return;
    }
    setApplied({ code: raw, off: cp.off });
    setCErr('');
  };

  const removeCode = () => {
    setApplied(null);
    setCode('');
    setCErr('');
  };

  const disc = applied ? applied.off : 0;
  const total = Math.max(P.p - disc, 0);

  return (
    <Sheet visible={visible} onClose={onClose} wide={wide} fullScreen>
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
          {applied ? (
            <View style={st.sumRow}>
              <Text style={{ color: c.good, fontSize: 14 }}>Coupon {applied.code}</Text>
              <Text style={{ color: c.good, fontSize: 14 }}>−₹{disc}</Text>
            </View>
          ) : null}
          <View style={st.sumRow}>
            <Text style={{ color: c.muted, fontSize: 14 }}>Taxes</Text>
            <Text style={{ color: c.muted, fontSize: 14 }}>Included</Text>
          </View>
          <View style={[st.sumRow, st.tot, { borderTopColor: c.line }]}>
            <Text style={[st.totText, { color: c.ink }]}>Total today</Text>
            <Text style={[st.totText, { color: c.ink }]}>₹{total}</Text>
          </View>
        </View>

        {applied ? (
          <View style={[st.coupOn, { borderColor: c.good, backgroundColor: c.surface2 }]}>
            <Text style={{ color: c.good, fontWeight: '700', flex: 1 }}>
              ✓ {applied.code} applied — ₹{disc} off
            </Text>
            <Pressable onPress={removeCode} hitSlop={8}>
              <Text style={{ color: c.muted, fontWeight: '700' }}>Remove</Text>
            </Pressable>
          </View>
        ) : (
          <View style={st.coupRow}>
            <TextInput
              value={code}
              onChangeText={(t) => {
                setCode(t);
                if (cErr) setCErr('');
              }}
              placeholder="Have a coupon code?"
              placeholderTextColor={c.muted}
              autoCapitalize="characters"
              autoCorrect={false}
              onSubmitEditing={applyCode}
              style={[st.coupInput, { borderColor: c.line, color: c.ink }]}
            />
            <Pressable onPress={applyCode} style={[st.coupApply, { borderColor: c.line }]}>
              <Text style={{ color: c.ink, fontWeight: '700' }}>Apply</Text>
            </Pressable>
          </View>
        )}
        {cErr ? <Text style={{ color: c.err, fontSize: 13, marginBottom: 6 }}>{cErr}</Text> : null}

        <Btn
          title={paying ? 'Opening payment…' : `Pay ₹${total} securely`}
          full
          onPress={() => onPay(applied ? applied.code : null)}
          disabled={paying}
        />
        <Small>UPI, cards and net banking. Cancel anytime from your account.</Small>

        {/* Celebration gets its own transparent full-screen layer so it covers
            the whole screen edge-to-edge (not just the padded content column). */}
        <Modal visible={celebrate != null} transparent animationType="fade" onRequestClose={() => setCelebrate(null)}>
          <View pointerEvents="none" style={st.cele}>
            <Confetti />
            <View style={st.celeCard}>
              <Text style={st.celeTitle}>Congratulations 🎉</Text>
              <Text style={st.celeSub}>You’re saving</Text>
              <Text style={st.celeAmt}>₹{celebrate}</Text>
            </View>
          </View>
        </Modal>
      </View>
    </Sheet>
  );
}

function WallSheet({ visible, mode, name, info, showTrial, onClose, onPro, onTry }) {
  const wide = useWide();
  const feature = mode === 'feature';
  return (
    <Sheet visible={visible} onClose={onClose} wide={wide}>
      <LockIcon />
      <H2>
        {name} {feature ? (info?.title || 'is a Pro condition') : 'is a Pro model'}
      </H2>
      <Sub>
        {feature && info?.sub
          ? info.sub
          : feature
          ? 'Free in ECG Lab: normal and sinus rhythms, STEMI, NSTEMI and pericarditis. Pro unlocks arrhythmias, heart blocks, bundle branch blocks, WPW, electrolytes and more.'
          : 'Go Pro to unlock it, along with every model we release next.'}
      </Sub>
      <Btn title="Upgrade to Pro" full onPress={onPro} />
      {showTrial ? (
        <Btn title="Start free trial" variant="ghost" full style={{ marginTop: 10 }} onPress={onTry} />
      ) : null}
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
  coupRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  coupInput: { flex: 1, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, fontSize: 15 },
  coupApply: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18, justifyContent: 'center' },
  coupOn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 14, marginBottom: 8 },
  confetti: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  cele: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,10,20,0.45)' },
  celeCard: { alignItems: 'center', paddingHorizontal: 24 },
  celeTitle: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
  celeSub: { fontSize: 15, fontWeight: '700', color: '#fff', marginTop: 10, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  celeAmt: { fontSize: 42, fontWeight: '900', color: '#22c55e', marginTop: 2, letterSpacing: -1, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 },
});
