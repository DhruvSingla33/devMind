import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { hardReload } from '../../components/UpdateBanner';
import { useTheme } from '../../theme/ThemeContext';
import { useBreakpoint } from '../../theme/responsive';
import { FONTS, usePalette } from './aarambhPalette';
import { FAQS, FILTERS, FREE_FEATURES, MODELS, PRICE, PRO_FEATURES, STEPS, WHY, filterModels } from './modelsData';
import { prefetchLab } from './labPrefetch';
import { getItem } from './modelsStore';
import { THUMBS } from './thumbs';
import { usePlanSheets } from './PlanSheets';
import { trialInfo, formatRemaining, consumePendingUpgrade, consumePendingTrial, TRIAL_ENABLED } from './planStore';
import { Arrow, Btn, Check, Cross, GradientPill, Segmented } from './ui';

// New public landing page, built from the aarambh2.html design.
// Replaces the deprecated WelcomeScreen (kept in screens/auth for now).

const BRAND_SVG = `<svg viewBox="0 0 40 40"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ff4f6d"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><path d="M6 23 H13 L16 15 L20 30 L24 10 L27 23 H34" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const HERO_SVG = `<svg viewBox="0 0 420 240"><defs><pattern id="gp" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="#18272e" stroke-width="1"/></pattern><radialGradient id="hg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#8e1f2c"/></radialGradient></defs><rect width="420" height="240" fill="url(#gp)"/><path d="M110,190 C40,140 30,80 70,62 C92,52 106,64 110,76 C114,64 128,52 150,62 C190,80 180,140 110,190Z" fill="url(#hg)"/><path d="M96,70 C92,50 104,36 120,34" fill="none" stroke="#ff8a96" stroke-width="9" stroke-linecap="round"/><path d="M0,150 H190 L200,150 L206,140 L212,150 L222,150 L228,160 L236,80 L244,172 L252,150 L272,150 Q284,128 296,150 H330 L336,140 L342,150 H352 L358,160 L366,80 L374,172 L382,150 H420" fill="none" stroke="#3ee08f" stroke-width="3" stroke-linejoin="round"/><text x="236" y="210" fill="#ffc24b" font-size="14">lub</text><text x="292" y="210" fill="#4cc9f0" font-size="14">dub</text></svg>`;
const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Tiro+Devanagari+Hindi&display=swap';
// White WhatsApp glyph, shown on the green floating action button.
const WHATSAPP_SVG = `<svg viewBox="0 0 32 32"><path fill="#fff" d="M16.04 4C9.9 4 4.92 8.98 4.92 15.12c0 2.17.63 4.19 1.72 5.9L4.5 28l7.16-2.08a11.06 11.06 0 0 0 4.38.9h.01c6.14 0 11.12-4.98 11.12-11.12C27.17 8.98 22.18 4 16.04 4zm0 20.3h-.01c-1.37 0-2.71-.37-3.88-1.06l-.28-.17-4.25 1.23 1.14-4.14-.18-.29a9.1 9.1 0 0 1-1.4-4.88c0-5.03 4.1-9.12 9.13-9.12 2.44 0 4.73.95 6.45 2.68a9.06 9.06 0 0 1 2.67 6.45c0 5.03-4.1 9.12-9.13 9.12zm5.01-6.83c-.27-.14-1.62-.8-1.87-.89-.25-.09-.43-.14-.62.14-.18.27-.71.89-.87 1.07-.16.18-.32.2-.59.07-.27-.14-1.16-.43-2.2-1.36-.81-.72-1.36-1.62-1.52-1.89-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.48.14-.16.18-.27.27-.46.09-.18.05-.34-.02-.48-.07-.14-.62-1.49-.85-2.04-.22-.53-.45-.46-.62-.47l-.53-.01c-.18 0-.48.07-.73.34-.25.27-.96.94-.96 2.29 0 1.35.98 2.65 1.12 2.84.14.18 1.94 2.96 4.7 4.15.66.28 1.17.45 1.57.58.66.21 1.26.18 1.73.11.53-.08 1.62-.66 1.85-1.3.23-.64.23-1.18.16-1.3-.07-.11-.25-.18-.52-.32z"/></svg>`;
const CONTACT_EMAIL = 'mailto:aggarwal7m@gmail.com?subject=Aarambh%20institute%20licence';
// WhatsApp support line for feedback / queries. The number is a 10-digit Indian
// mobile, so wa.me needs the 91 country code prefixed. The prefilled text lands
// in the user's WhatsApp compose box when the chat opens.
const WHATSAPP_NUMBER = '918708320417';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Hi Aarambh team, I have a feedback / query:'
)}`;
const CONTACT_LINKS = [
  { key: 'whatsapp', glyph: 'WA', label: 'WhatsApp', value: 'Feedback & queries', url: WHATSAPP_URL },
  { key: 'instagram', glyph: 'IG', label: 'Instagram', value: '@chale_mukul', url: 'https://www.instagram.com/chale_mukul?stkn=MWZtaG83OG9qNHVqcw==' },
  { key: 'youtube', glyph: 'YT', label: 'YouTube', value: '@chale_mukul7', url: 'https://youtube.com/@chale_mukul7?si=fNWGKMVEPmeBu_rw' },
  { key: 'email', glyph: '@', label: 'Email', value: 'aggarwal7m@gmail.com', url: 'mailto:aggarwal7m@gmail.com' },
];
const LEGAL_LINKS = [
  { label: 'About Us', url: '/legal/about.html' },
  { label: 'Terms & Conditions', url: '/legal/terms.html' },
  { label: 'Privacy Policy', url: '/legal/privacy.html' },
  { label: 'Cancellation & Refund', url: '/legal/refund.html' },
  { label: 'Shipping & Exchange', url: '/legal/shipping.html' },
  { label: 'Contact Us', url: '/legal/contact.html' },
  { label: 'Delete account', url: '/legal/delete-account.html' },
];
const MAX_W = 1160;

function useWebFonts() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('aarambh-fonts')) return;
    const link = document.createElement('link');
    link.id = 'aarambh-fonts';
    link.rel = 'stylesheet';
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);
}

export default function ModelsHomeScreen({ navigation }) {
  useWebFonts();
  const { c } = usePalette();
  const { width } = useBreakpoint();
  const { user, logout } = useAuth();
  const scrollRef = useRef(null);
  const offsets = useRef({});
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [seen, setSeen] = useState([]);
  const [last, setLast] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollTo = (key) => {
    setMenuOpen(false);
    scrollRef.current?.scrollTo({ y: Math.max(0, (offsets.current[key] ?? 0) - 70), animated: true });
  };
  // Notes is an in-app screen (Blog route) — navigate within the SPA so there
  // is no full-page reload and no new tab.
  const goNotes = () => navigation.navigate('Blog');
  const mark = (key) => (e) => {
    offsets.current[key] = e.nativeEvent.layout.y;
  };

  const plan = usePlanSheets({
    onSeePlans: () => scrollTo('pricing'),
    onNeedAuth: (mode, intent) =>
      navigation.navigate(mode === 'signup' ? 'Signup' : 'Login', intent ? { intent } : undefined),
  });
  const { isPro } = plan;
  // Paid Pro only (excludes the free trial) — gates paid-only models like
  // Inguinal Canal 3D, which the trial does not unlock.
  const paidOK = isPro && !plan.isTrial;

  // Signup free-trial banner state. `trial` is derived from the server-owned
  // user fields; while the trial is live we re-render each minute so the
  // countdown stays fresh.
  const trial = trialInfo(user);
  const [, setTrialTick] = useState(0);
  useEffect(() => {
    if (!trial.active) return undefined;
    const id = setInterval(() => setTrialTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, [trial.active]);

  useFocusEffect(
    useCallback(() => {
      getItem('seen', []).then(setSeen);
      getItem('last', null).then(setLast);
    }, [])
  );

  // Resume an interrupted paywall action after signup: "Upgrade to Pro" opens
  // the payment sheet, "Start free trial" auto-starts the 1-day trial (no
  // payment). Only one flag is ever set, by whichever button was tapped.
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      const pendingUp = consumePendingUpgrade();
      if (pendingUp) plan.resumeUpgrade(pendingUp);
      else if (consumePendingTrial()) plan.startTrial();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user])
  );

  const openModel = (m) => {
    // Paid-only models need a paid plan; other Pro models open for any Pro
    // (trial included). Locked models show the paywall instead of opening.
    if (m.paid ? !paidOK : m.pro && !isPro) {
      plan.showWall(m);
      return;
    }
    // Start downloading the lab now so it's (mostly) cached by the time the
    // viewer has fetched saved progress and mounts the iframe.
    prefetchLab(m);
    navigation.navigate('ModelViewer', { id: m.id });
  };

  const sm = width < 640;
  const xs = width < 430;
  const wide = width >= 880;
  const pad = 18;
  const inner = Math.min(width, MAX_W) - pad * 2;
  const cols = Math.max(1, Math.floor((inner + 14) / (250 + 14)));
  const cardW = (inner - 14 * (cols - 1)) / cols;
  const list = filterModels(filter, query);
  const lastModel = MODELS.find((m) => m.live && m.id === last);

  const T = (style) => [{ color: c.ink, fontFamily: FONTS.body }, style];
  const D = (style) => [{ color: c.ink, fontFamily: FONTS.display, letterSpacing: -0.5 }, style];
  const wrap = { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: pad };

  return (
    <View style={{ flex: 1, width: '100%', overflow: 'hidden', backgroundColor: c.bg }}>
      {/* top announcement marquee — only for logged-out visitors; signed-in
          users get the plan-aware trial bar further down instead */}
      {TRIAL_ENABLED && !user ? <SignupMarquee onPress={() => navigation.navigate('Signup', { intent: 'trial' })} /> : null}

      {/* Yearly sale strip — hidden for anyone already on paid Pro. Apply opens
          checkout on Yearly with NEWYEAR2027 already applied (₹499 + confetti). */}
      {!paidOK ? (
        <LinearGradient colors={[c.sun, c.rose]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <View style={[wrap, s.trialBar, { paddingVertical: 8 }]}>
            <Text style={[s.trialText, { color: '#fff', fontSize: xs ? 13 : 14 }]}>
              🎉 Yearly sale is live — code NEWYEAR2027 for ₹200 off
            </Text>
            <Pressable
              onPress={() => plan.resumeUpgrade({ billing: 'year', coupon: 'NEWYEAR2027' })}
              style={s.trialBtn}
            >
              <Text style={s.trialBtnText}>Apply coupon</Text>
            </Pressable>
          </View>
        </LinearGradient>
      ) : null}

      {/* tap-outside catcher for the account dropdown: covers the screen below
          the nav (zIndex 15 < nav's 20), so any tap outside closes the menu
          while the avatar itself still toggles it */}
      {menuOpen && user ? (
        <Pressable
          style={[StyleSheet.absoluteFill, { zIndex: 15 }, Platform.OS === 'web' && { cursor: 'default' }]}
          onPress={() => setMenuOpen(false)}
          accessibilityLabel="Close account menu"
        />
      ) : null}

      {/* nav */}
      <View style={[s.nav, { backgroundColor: c.bg, borderBottomColor: c.line }]}>
        <View style={[wrap, s.navRow, xs && { gap: 8 }]}>
          <Pressable style={[s.brand, xs && { gap: 7 }]} onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} accessibilityLabel="Aarambh home">
            <SvgXml xml={BRAND_SVG} width={xs ? 28 : 34} height={xs ? 28 : 34} />
            <Text numberOfLines={1} style={D({ fontWeight: '800', fontSize: xs ? 19 : 22, flexShrink: 0 })}>Aarambh</Text>
            {!xs ? <Text style={{ fontFamily: FONTS.deva, fontSize: 15, color: c.muted }}>आरम्भ</Text> : null}
          </Pressable>
          <View style={[s.navlinks, xs && { gap: 2 }]}>
            {!sm ? <NavLink label="Models" onPress={() => scrollTo('models')} /> : null}
            {!sm ? <NavLink label="How it works" onPress={() => scrollTo('how')} /> : null}
            {!sm ? <NavLink label="About" onPress={() => scrollTo('about')} /> : null}
            {/* {!sm ? <NavLink label="Notes" onPress={goNotes} /> : null} */}
            <NavLink label="Pricing" onPress={() => scrollTo('pricing')} compact={xs} />
            <ThemeButton compact={xs} />
            {user ? (
              <Pressable onPress={() => setMenuOpen((o) => !o)} style={[s.avatar, xs && { padding: 2 }, { borderColor: c.line, backgroundColor: c.surface }]} accessibilityLabel="Account">
                <LinearGradient colors={[c.sun, c.rose]} style={s.ini}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>{(user.name || 'S').trim()[0].toUpperCase()}</Text>
                </LinearGradient>
                {/* on small phones the plan pill pushes the brand name into "Aara…";
                    the plan is still shown in the account menu */}
                {!xs ? <PlanBadge pro={isPro} /> : null}
              </Pressable>
            ) : (
              <Pressable onPress={() => navigation.navigate('Login')} style={[s.loginbtn, xs && { paddingHorizontal: 12, paddingVertical: 7 }, { backgroundColor: c.ink }]}>
                <Text style={{ color: c.bg, fontWeight: '700', fontSize: xs ? 13.5 : 15, fontFamily: FONTS.body }}>Log in</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* account dropdown — anchored under the nav (not the screen top) so it
            stays put whether or not the sale/trial strips are showing */}
        {menuOpen && user ? (
          <View style={[s.menu, { top: '100%', marginTop: 8, backgroundColor: c.surface, borderColor: c.line }]}>
            <Text style={D({ fontSize: 18, fontWeight: '700' })}>{user.name}</Text>
            <Text style={{ color: c.muted }}>
              {user.phone ? (user.phone.startsWith('+') ? user.phone : `+91 ${user.phone}`) : user.email}
            </Text>
            <View style={{ marginTop: 8 }}>
              <PlanBadge pro={isPro} long={isPro ? 'Pro plan' : 'Free plan'} />
            </View>
            <View style={[s.hr, { backgroundColor: c.line }]} />
            {!isPro ? <MenuItem label="Upgrade to Pro" onPress={() => { setMenuOpen(false); plan.openPay(); }} /> : null}
            <MenuItem label="View plans" onPress={() => { setMenuOpen(false); scrollTo('pricing'); }} />
            <MenuItem
              label="Log out"
              onPress={async () => {
                setMenuOpen(false);
                await logout();
                plan.toast('Logged out');
              }}
            />
          </View>
        ) : null}
      </View>

      <ScrollView ref={scrollRef} onScrollBeginDrag={() => setMenuOpen(false)}>
        {/* free-trial banner: active trial, expired trial, or an offer to start
            one for an eligible user who hasn't used theirs yet */}
        {(() => {
          let cfg = null;
          if (trial.active) {
            cfg = { bg: c.good, text: `🎁  Free trial active — Pro unlocked. Ends in ${formatRemaining(trial.msRemaining)}`, btn: 'Upgrade', onPress: plan.openPay };
          } else if (trial.expired) {
            cfg = { bg: c.rose, text: '⏳  Your free trial has ended — upgrade to keep Pro unlocked', btn: 'Upgrade to Pro', onPress: plan.openPay };
          } else if (plan.canStartTrial) {
            cfg = { bg: c.sun, text: '🎁  Try Aarambh Pro free for 1 day — no payment needed', btn: plan.startingTrial ? 'Starting…' : 'Start free trial', onPress: plan.startTrial };
          }
          if (!cfg) return null;
          return (
            <View style={{ backgroundColor: cfg.bg }}>
              <View style={[wrap, s.trialBar]}>
                <Text style={[s.trialText, { color: '#fff' }]}>{cfg.text}</Text>
                <Pressable onPress={cfg.onPress} disabled={plan.startingTrial} style={s.trialBtn}>
                  <Text style={s.trialBtnText}>{cfg.btn}</Text>
                </Pressable>
              </View>
            </View>
          );
        })()}

        {/* hero */}
        <View style={[s.hero, { borderBottomColor: c.line }]}>
          <LinearGradient colors={[c.heroA, c.bg, c.heroB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={StyleSheet.absoluteFill} />
          <View style={[wrap, s.heroWrap, sm && { paddingTop: 20, paddingBottom: 32 }, wide && s.heroWide]}>
            <View style={wide ? { flex: 1.1 } : null}>
              <View style={[s.kickerRow, xs && { gap: 6 }]}>
                <View style={[s.kicker, xs && { paddingHorizontal: 10 }, { backgroundColor: c.surface, borderColor: c.line, flexShrink: 1 }]}>
                  <Text numberOfLines={1} style={T({ fontSize: xs ? 12.5 : 14 })}>
                    <Text style={{ color: c.sun, fontWeight: '700' }}>●</Text> A new way of MBBS study
                  </Text>
                </View>
                {Platform.OS === 'web' ? <UpdateNowButton compact={xs} short={width < 400} /> : null}
              </View>
              <Text style={D({ fontSize: Math.max(38, Math.min(72, width * 0.072)), fontWeight: '800', lineHeight: Math.max(38, Math.min(72, width * 0.072)) * 1.02, marginTop: 16, marginBottom: 14 })}>
                Don’t just read medicine. <Text style={{ color: c.sun }}>Watch it </Text>
                <Text style={{ color: c.rose }}>work.</Text>
              </Text>
              <Text style={T({ fontSize: Math.max(17, Math.min(20, width * 0.024)), color: c.muted, maxWidth: 420, marginBottom: 24, lineHeight: 28 })}>
                Interactive models that move, beat and sound like the real thing, built for MBBS and NEET PG.
              </Text>
              <View style={s.ctas}>
                <Btn title="Explore models" icon={<Arrow color="#fff" />} onPress={() => scrollTo('models')} />
                <Btn title="Start with the Heart Murmur Lab" variant="ghost" onPress={() => openModel(MODELS.find((m) => m.id === 'heart-sounds') || MODELS[0])} />
              </View>
              <View style={s.trust}>
                {['Works on phone', 'Sound, 3D and quizzes'].map((t) => (
                  <View key={t} style={s.trustItem}>
                    <Check color={c.good} size={16} />
                    <Text style={{ color: c.muted, fontSize: 14, fontFamily: FONTS.body }}>{t}</Text>
                  </View>
                ))}
              </View>
              {lastModel ? (
                <Pressable onPress={() => openModel(lastModel)} style={[s.continue, { backgroundColor: c.surface, borderColor: c.line }]}>
                  <View style={s.contIc}>
                    {lastModel.img ? (
                      <Image source={lastModel.img} style={{ width: 44, height: 44, borderRadius: 10 }} resizeMode="cover" />
                    ) : (
                      <SvgXml xml={THUMBS[lastModel.thumb]} width={44} height={44} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.muted, fontSize: 13 }}>Continue where you left off</Text>
                    <Text style={D({ fontSize: 18, fontWeight: '700' })}>{lastModel.name}</Text>
                  </View>
                  <Text style={{ color: c.sun, fontWeight: '700' }}>Open →</Text>
                </Pressable>
              ) : null}
            </View>
            <View style={[s.herocard, wide && { flex: 0.9 }]}>
              <Text style={s.hcLabel}>Lead II · 72 bpm</Text>
              <View style={{ width: '100%', aspectRatio: 420 / 240 }}>
                <SvgXml xml={HERO_SVG} width="100%" height="100%" />
              </View>
            </View>
          </View>
        </View>

        {/* models */}
        <View onLayout={mark('models')} style={[wrap, s.block]}>
          <Text style={D(h2(width))}>Models</Text>
          <Text style={T(secP(c))}>Pick a model and start exploring. Everything works right here in your browser.</Text>
          <View style={s.tools}>
            <View style={[s.search, { backgroundColor: c.surface, borderColor: c.line }]}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c.muted} strokeWidth={2.2} strokeLinecap="round">
                <Circle cx={11} cy={11} r={7} />
                <Path d="M20 20l-3.5-3.5" />
              </Svg>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search a topic: murmur, AF, hernia, S3…"
                placeholderTextColor={c.muted}
                accessibilityLabel="Search models"
                style={[s.searchInput, { color: c.ink, fontFamily: FONTS.body }]}
              />
            </View>
            <View style={s.filters}>
              {FILTERS.map((f) => {
                const on = f === filter;
                return (
                  <Pressable
                    key={f}
                    onPress={() => setFilter(f)}
                    accessibilityState={{ selected: on }}
                    style={[s.filter, { borderColor: on ? c.ink : c.line, backgroundColor: on ? c.ink : c.surface }]}
                  >
                    <Text style={{ color: on ? c.bg : c.ink, fontSize: 14, fontFamily: FONTS.body }}>{f}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={s.cards}>
            {list.map((m) => (
              <ModelCard key={m.name} m={m} width={cardW} isPro={isPro} paidOK={paidOK} onPress={() => openModel(m)} />
            ))}
          </View>
          {!list.length ? (
            <View style={[s.empty, { borderColor: c.line }]}>
              <Text style={{ color: c.muted, textAlign: 'center' }}>No model matches that yet. Try “heart”, “ECG”, “hernia” or “valve”.</Text>
            </View>
          ) : null}
        </View>

        {/* pricing */}
        <View onLayout={mark('pricing')} style={[wrap, s.block, { paddingTop: 10 }]}>
          <View style={s.sechead}>
            <View style={{ flexShrink: 1 }}>
              <Text style={D(h2(width))}>Simple plans for students</Text>
              <Text style={T(secP(c))}>Start free. Go Pro when you want every model, every quiz and every new release.</Text>
            </View>
            <Segmented
              value={plan.billing}
              onChange={plan.setBilling}
              options={[
                { value: 'month', label: 'Monthly' },
                { value: 'half', label: '6 months' },
                { value: 'year', label: 'Yearly' },
              ]}
            />
          </View>
          <View style={[s.plans, width >= 760 && s.plansWide]}>
            {/* Free plan card — hidden on small-screen web to keep pricing compact */}
            {!sm ? (
            <View style={[s.plan, { backgroundColor: c.surface, borderColor: c.line }, width >= 760 && { flex: 1 }]}>
              <Text style={D({ fontSize: 24, fontWeight: '800' })}>Free</Text>
              <Text style={T(tagline(c))}>Everything you need to get started.</Text>
              <View style={s.price}>
                <Text style={D(s.priceB)}>₹0</Text>
                <Text style={{ color: c.muted }}>forever</Text>
              </View>
              <Text style={s.permonth}> </Text>
              <View style={s.ul}>
                {FREE_FEATURES.map((f) => (
                  <View key={f.text} style={s.li}>
                    {f.ok ? <Check color={c.good} size={20} /> : <Cross color={c.muted} size={20} />}
                    <Text style={T({ flex: 1, fontSize: 15, color: f.ok ? c.ink : c.muted })}>{f.text}</Text>
                  </View>
                ))}
              </View>
              <Btn
                title={
                  plan.canStartTrial
                    ? (plan.startingTrial ? 'Starting…' : 'Start 1-day free trial')
                    : user
                    ? isPro
                      ? 'Included in Pro'
                      : 'Your current plan'
                    : 'Start free'
                }
                variant="dark"
                full
                disabled={plan.startingTrial}
                style={{ marginTop: 'auto' }}
                onPress={() =>
                  plan.canStartTrial
                    ? plan.startTrial()
                    : user
                    ? scrollTo('models')
                    : navigation.navigate('Signup', TRIAL_ENABLED ? { intent: 'trial' } : undefined)
                }
              />
            </View>
            ) : null}
            <LinearGradient
              colors={[c.sun, c.rose, c.indigo]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.proBorder, width >= 760 && { flex: 1.1 }]}
            >
              <View style={[s.plan, s.planPro, { backgroundColor: c.surface }]}>
                <Text style={D({ fontSize: 24, fontWeight: '800' })}>Pro</Text>
                <Text style={T(tagline(c))}>Every model, made for NEET PG and INI‑CET.</Text>
                <View style={s.price}>
                  <Text style={D(s.priceB)}>₹{PRICE[plan.billing].p}</Text>
                  <Text style={{ color: c.muted }}>{PRICE[plan.billing].per}</Text>
                  {PRICE[plan.billing].was ? (
                    <Text style={{ color: c.muted, fontSize: 17, textDecorationLine: 'line-through' }}>{PRICE[plan.billing].was}</Text>
                  ) : null}
                </View>
                {PRICE[plan.billing].mo ? (
                  <Text style={[s.permonth, { color: c.good }]}>{PRICE[plan.billing].mo}</Text>
                ) : null}
                {plan.billing === 'year' ? (
                  <Pressable
                    onPress={() => plan.resumeUpgrade({ billing: 'year', coupon: 'NEWYEAR2027' })}
                    style={Platform.OS === 'web' ? { outlineStyle: 'none' } : null}
                  >
                    {({ hovered }) => (
                      <Text style={{ color: c.sun, fontSize: 13, fontWeight: '800', marginTop: 2, textDecorationLine: hovered ? 'underline' : 'none' }}>
                        🎉 Use code NEWYEAR2027 for ₹200 off
                      </Text>
                    )}
                  </Pressable>
                ) : null}
                <View style={s.ul}>
                  {PRO_FEATURES.map((f) => (
                    <View key={f.text} style={s.li}>
                      <Check color={c.good} size={20} />
                      <Text style={T({ flex: 1, fontSize: 15 })}>
                        {f.bold ? <Text style={{ fontWeight: '700' }}>{f.bold}</Text> : null}
                        {f.text}
                        {f.soon ? <Text style={{ color: c.muted, fontSize: 11, fontWeight: '800' }}>  SOON</Text> : null}
                      </Text>
                    </View>
                  ))}
                </View>
                {/* Coupon box right above Go Pro (yearly only): tapping Apply opens
                    checkout with NEWYEAR2027 already applied (₹499 + confetti). */}
                {plan.billing === 'year' && !isPro ? (
                  <View style={[s.coupBox, { borderColor: c.sun }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.ink, fontSize: 14, fontWeight: '800' }}>🎉 NEWYEAR2027</Text>
                      <Text style={{ color: c.muted, fontSize: 13, marginTop: 2 }}>Get ₹200 off · pay just ₹499</Text>
                    </View>
                    <Pressable
                      onPress={() => plan.resumeUpgrade({ billing: 'year', coupon: 'NEWYEAR2027' })}
                      style={[s.coupApplyBtn, { backgroundColor: c.sun }]}
                    >
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Apply</Text>
                    </Pressable>
                  </View>
                ) : null}
                <Btn
                  title={isPro ? 'You’re on Pro ✓' : 'Go Pro'}
                  full
                  style={{ marginTop: plan.billing === 'year' && !isPro ? 0 : 'auto' }}
                  onPress={plan.openPay}
                />
                <Text style={{ color: c.muted, fontSize: 13, textAlign: 'center', marginTop: 8 }}>Cancel anytime · Secure payment by UPI or card</Text>
              </View>
              <GradientPill style={s.pop}>Most popular</GradientPill>
            </LinearGradient>
          </View>
          <View style={[s.inst, { backgroundColor: c.surface2 }]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={D({ fontSize: 18, fontWeight: '700' })}>For colleges and coaching institutes</Text>
              <Text style={{ color: c.muted, fontSize: 14 }}>Classroom licences and custom models for your department.</Text>
            </View>
            <Btn title="Contact us" variant="ghost" onPress={() => Linking.openURL(CONTACT_EMAIL)} />
          </View>
          <View style={s.faq}>
            {FAQS.map(([q, a]) => (
              <Faq key={q} q={q} a={a} />
            ))}
          </View>
        </View>

        {/* how */}
        <View onLayout={mark('how')} style={[wrap, s.block, { paddingTop: 10 }]}>
          <Text style={D(h2(width))}>How Aarambh works</Text>
          <Text style={T(secP(c))}>Three steps, every topic.</Text>
          <View style={[s.steps, width >= 760 && { flexDirection: 'row' }]}>
            {STEPS.map((st) => (
              <View key={st.n} style={[s.step, { backgroundColor: c.surface, borderColor: c.line }, width >= 760 && { flex: 1 }]}>
                <View style={[s.n, { backgroundColor: c[st.color] || st.color }]}>
                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 19, fontFamily: FONTS.display }}>{st.n}</Text>
                </View>
                <Text style={D({ fontSize: 21, fontWeight: '700', marginBottom: 6 })}>{st.title}</Text>
                <Text style={{ color: c.muted, fontFamily: FONTS.body, lineHeight: 24 }}>{st.text}</Text>
              </View>
            ))}
          </View>
          <View style={s.why}>
            {WHY.map(([b, t]) => (
              <View key={b} style={[s.whyItem, { backgroundColor: c.surface2, flexBasis: width >= 900 ? '23%' : width >= 480 ? '47%' : '100%' }]}>
                <Text style={D({ fontSize: 18, fontWeight: '700', marginBottom: 2 })}>{b}</Text>
                <Text style={{ color: c.muted, fontSize: 14.5, fontFamily: FONTS.body }}>{t}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* about */}
        <View onLayout={mark('about')} style={[wrap, s.block, { paddingTop: 10 }]}>
          <View style={[s.about, { backgroundColor: c.surface, borderColor: c.line }, width >= 820 && s.aboutWide]}>
            <View style={width >= 820 ? { flex: 1.2 } : null}>
              <Text style={D({ fontSize: Math.max(26, Math.min(34, width * 0.04)), fontWeight: '800', marginBottom: 10 })}>Why “Aarambh”?</Text>
              <Text style={T(aboutP(c))}>
                Aarambh means “the beginning”. Every doctor’s understanding begins with seeing how the body actually works, not just memorising lines from a book.
              </Text>
              <Text style={T(aboutP(c))}>
                Aarambh turns the hardest topics in MBBS into models you can play with: listen to murmurs, watch an ECG being built, step through the cardiac cycle and dissect the inguinal canal in 3D.
              </Text>
              <Text style={T(aboutP(c))}>
                Created by <Text style={{ fontWeight: '700', color: c.ink }}>Mukul Singla</Text>, final year MBBS, GSMC Mumbai.
              </Text>
            </View>
            <View style={width >= 820 ? { flex: 0.8 } : null}>
              <Text style={{ fontFamily: FONTS.deva, fontSize: Math.max(28, Math.min(44, width * 0.05)), color: c.sun, lineHeight: 52 }}>आरम्भ</Text>
              <Text style={{ color: c.muted, fontSize: 15, marginTop: 6 }}>A new way of MBBS study</Text>
            </View>
          </View>
        </View>

        {/* footer */}
        <View style={[s.footer, { borderTopColor: c.line }]}>
          <View style={wrap}>
            <Text style={D({ fontSize: 18, fontWeight: '700', marginBottom: 14 })}>Get in touch</Text>
            <View style={s.contactRow}>
              {CONTACT_LINKS.map((contact) => (
                <FooterLink key={contact.key} contact={contact} />
              ))}
            </View>
            <View style={s.legalRow}>
              <Pressable onPress={goNotes}>
                {({ hovered }) => (
                  <Text style={{ color: hovered ? c.sun : c.muted, fontSize: 14, fontFamily: FONTS.body }}>Notes</Text>
                )}
              </Pressable>
              {LEGAL_LINKS.map((l) => (
                <Pressable key={l.url} onPress={() => Linking.openURL(l.url)}>
                  {({ hovered }) => (
                    <Text style={{ color: hovered ? c.sun : c.muted, fontSize: 14, fontFamily: FONTS.body }}>{l.label}</Text>
                  )}
                </Pressable>
              ))}
            </View>
            <View style={[s.footRow, { marginTop: 18 }]}>
              <Text style={{ color: c.muted, fontSize: 14 }}>© Aarambh. Simplified teaching models for learning only, not for clinical decisions.</Text>
              <Text style={{ color: c.muted, fontSize: 14 }}>Made with care for MBBS students</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <WhatsAppFab compact={xs} />

      {plan.elements}
    </View>
  );
}

// Floating WhatsApp button for feedback / queries. Tapping opens a chat with
// the Aarambh support number — the WhatsApp app on mobile, or WhatsApp Web /
// the app on desktop. Fixed to the bottom-right so it stays in view while the
// page scrolls.
function WhatsAppFab({ compact }) {
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      onPress={() => Linking.openURL(WHATSAPP_URL)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      accessibilityLabel="Chat with us on WhatsApp"
      style={[s.waFab, hover && s.waFabHover]}
    >
      <SvgXml xml={WHATSAPP_SVG} width={26} height={26} />
      {!compact ? <Text style={s.waFabText}>Feedback / Query</Text> : null}
    </Pressable>
  );
}

// Sticky top announcement bar for logged-out visitors. The offer text glides
// continuously to the left like a news ticker ("Sign up now to get 1 day free
// trial"), with a fixed "Start free trial" pill pinned on the right side.
// Tapping the moving text or the pill takes the visitor to Signup. Several
// identical copies of the message sit in a row and the whole track slides by
// exactly one copy width on an endless loop, so the scroll never shows a gap.
function SignupMarquee({ onPress }) {
  const { c } = usePalette();
  const tx = useRef(new Animated.Value(0)).current;
  const [setW, setSetW] = useState(0);
  const COPIES = 6;
  const MESSAGE = '🎁  Sign up now to get 1 day free trial';
  const SEP = '        •        ';

  useEffect(() => {
    if (!setW) return undefined;
    tx.setValue(0);
    const anim = Animated.loop(
      Animated.timing(tx, {
        toValue: -setW,
        // ~55px/sec — steady and readable, like a news ticker.
        duration: (setW / 55) * 1000,
        easing: Easing.linear,
        // Web has no native animation driver; translateX animates fine on the
        // JS driver there. Native (iOS/Android) uses the native driver.
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    anim.start();
    return () => anim.stop();
  }, [setW, tx]);

  return (
    <LinearGradient
      colors={[c.sun, c.rose]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={s.mqBar}
    >
      <Pressable
        onPress={onPress}
        style={s.mqViewport}
        accessibilityRole="button"
        accessibilityLabel="Sign up now to get 1 day free trial"
      >
        <Animated.View style={[s.mqTrack, { transform: [{ translateX: tx }] }]}>
          {Array.from({ length: COPIES }).map((_, i) => (
            <View
              key={i}
              style={s.mqSet}
              onLayout={i === 0 ? (e) => setSetW(e.nativeEvent.layout.width) : undefined}
            >
              <Text numberOfLines={1} style={s.mqText}>
                {MESSAGE}
                {SEP}
              </Text>
            </View>
          ))}
        </Animated.View>
      </Pressable>
      <Pressable onPress={onPress} style={s.mqBtn} accessibilityRole="button" accessibilityLabel="Start free trial">
        <Text style={[s.mqBtnText, { color: c.ink }]}>Start free trial</Text>
      </Pressable>
    </LinearGradient>
  );
}

// Web only: clears any cached copy of the site and reloads onto the latest deploy
// (same routine the automatic UpdateBanner uses).
function UpdateNowButton({ compact, short }) {
  const { c } = usePalette();
  const [busy, setBusy] = useState(false);
  return (
    <Pressable
      onPress={() => {
        if (busy) return;
        setBusy(true);
        hardReload();
      }}
      accessibilityRole="button"
      accessibilityLabel="Update to latest version"
      style={({ hovered }) => [s.updateBtn, compact && { paddingHorizontal: 10, gap: 5 }, { backgroundColor: c.ink, opacity: busy ? 0.7 : hovered ? 0.88 : 1 }]}
    >
      <Svg width={compact ? 12 : 14} height={compact ? 12 : 14} viewBox="0 0 24 24" fill="none" stroke={c.bg} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <Path d="M21 3v6h-6" />
      </Svg>
      <Text numberOfLines={1} style={{ color: c.bg, fontSize: compact ? 12.5 : 13.5, fontWeight: '700', fontFamily: FONTS.body }}>
        {busy ? 'Updating…' : short ? 'Update to latest' : 'Update to latest version'}
      </Text>
    </Pressable>
  );
}

function NavLink({ label, onPress, compact }) {
  const { c } = usePalette();
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={[s.navlink, compact && { paddingHorizontal: 8, paddingVertical: 6 }, hover && { backgroundColor: c.surface2 }]}
    >
      <Text style={{ color: c.ink, fontSize: compact ? 13.5 : 15, fontFamily: FONTS.body }}>{label}</Text>
    </Pressable>
  );
}

function FooterLink({ contact }) {
  const { c } = usePalette();
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      onPress={() => Linking.openURL(contact.url)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={[s.contactLink, { borderColor: c.line, backgroundColor: hover ? c.surface2 : c.surface }]}
    >
      <View style={[s.contactBadge, { backgroundColor: hover ? c.ink : c.surface2 }]}>
        <Text style={{ color: hover ? c.bg : c.ink, fontSize: 13, fontWeight: '800', fontFamily: FONTS.body }}>{contact.glyph}</Text>
      </View>
      <View>
        <Text style={{ color: c.muted, fontSize: 12, fontFamily: FONTS.body }}>{contact.label}</Text>
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700', fontFamily: FONTS.body }}>{contact.value}</Text>
      </View>
    </Pressable>
  );
}

// Cycles the app theme: system → light → dark (design's auto/light/dark button).
function ThemeButton({ compact }) {
  const { c } = usePalette();
  const { mode, setMode } = useTheme();
  const next = { system: 'light', light: 'dark', dark: 'system' }[mode] || 'light';
  const sz = compact ? 18 : 20;
  return (
    <Pressable
      onPress={() => setMode(next)}
      accessibilityLabel={`Theme: ${mode}. Tap to change`}
      style={[s.iconbtn, compact && { width: 34, height: 34, borderRadius: 10 }, { borderColor: c.line, backgroundColor: c.surface }]}
    >
      <Svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        {mode === 'dark' ? (
          <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        ) : mode === 'light' ? (
          <>
            <Circle cx={12} cy={12} r={4} />
            <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <>
            <Circle cx={12} cy={12} r={8} />
            <Path d="M12 4a8 8 0 0 1 0 16Z" fill={c.ink} />
          </>
        )}
      </Svg>
    </Pressable>
  );
}

function PlanBadge({ pro, long }) {
  const { c } = usePalette();
  if (pro) return <GradientPill>{long || 'PRO'}</GradientPill>;
  return (
    <View style={[s.pbadge, { backgroundColor: c.surface2 }]}>
      <Text style={{ color: c.muted, fontSize: 11, fontWeight: '800' }}>{long || 'FREE'}</Text>
    </View>
  );
}

function MenuItem({ label, onPress }) {
  const { c } = usePalette();
  return (
    <Pressable onPress={onPress} style={({ hovered }) => [s.menuItem, hovered && { backgroundColor: c.surface2 }]}>
      <Text style={{ color: c.ink, fontSize: 15, fontFamily: FONTS.body }}>{label}</Text>
    </Pressable>
  );
}

function ModelCard({ m, width, onPress, isPro, paidOK }) {
  const { c } = usePalette();
  const [hover, setHover] = useState(false);
  const badge = m.live ? (m.pro ? 'pro' : m.part ? 'part' : 'free') : 'soon';
  const body = (
    <>
      <View style={{ height: 150, backgroundColor: m.img ? (m.imgBg || '#fdeee6') : undefined }}>
        {m.img ? (
          <Image source={m.img} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        ) : (
          <SvgXml xml={THUMBS[m.thumb]} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
        )}
      </View>
      {m.paid && !paidOK ? (
        <GradientPill style={s.badgeL}>★ Pro+</GradientPill>
      ) : (badge === 'pro' || badge === 'soon') && !isPro ? (
        <GradientPill style={s.badgeL}>★ Pro</GradientPill>
      ) : null}
      {badge === 'soon' ? (
        <View style={[s.ribbon, { backgroundColor: c.surface, borderColor: c.line }]}>
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>Coming soon</Text>
        </View>
      ) : null}
      <View style={s.cbody}>
        <Text style={{ color: c.sun, fontSize: 12.5, fontWeight: '700', fontFamily: FONTS.body }}>{m.subj}</Text>
        <Text style={{ color: c.ink, fontSize: 21, fontWeight: '700', fontFamily: FONTS.display }}>{m.name}</Text>
        <Text style={{ color: c.muted, fontSize: 14.5, fontFamily: FONTS.body, lineHeight: 21 }}>{m.desc}</Text>
        <View style={s.feat}>
          {m.feat.map((f) => (
            <View key={f} style={[s.featItem, { backgroundColor: c.surface2 }]}>
              <Text style={{ color: c.ink, fontSize: 12 }}>{f}</Text>
            </View>
          ))}
        </View>
        <View style={s.cfoot}>
          {m.live ? (
            <>
              <View style={s.open}>
                <Text style={{ color: c.ink, fontWeight: '700' }}>Open model</Text>
                <Arrow color={c.ink} size={16} />
              </View>
            </>
          ) : (
            <Text style={{ color: c.muted, fontWeight: '700' }}>In development</Text>
          )}
        </View>
      </View>
    </>
  );
  const cardStyle = [
    s.card,
    { width, backgroundColor: c.surface, borderColor: hover ? `${c.sun}88` : c.line },
    hover && s.cardHover,
    !m.live && { opacity: 0.75 },
  ];
  if (!m.live) return <View style={cardStyle} accessibilityState={{ disabled: true }}>{body}</View>;
  return (
    <Pressable onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={cardStyle}>
      {body}
    </Pressable>
  );
}

function Faq({ q, a }) {
  const { c } = usePalette();
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} style={[s.details, { backgroundColor: c.surface, borderColor: c.line }]} accessibilityState={{ expanded: open }}>
      <Text style={{ color: c.ink, fontWeight: '700', fontFamily: FONTS.body }}>
        {open ? '▾' : '▸'} {q}
      </Text>
      {open ? <Text style={{ color: c.muted, marginTop: 8, fontFamily: FONTS.body, lineHeight: 24 }}>{a}</Text> : null}
    </Pressable>
  );
}

const h2 = (w) => ({ fontSize: Math.max(26, Math.min(38, w * 0.044)), fontWeight: '800' });
const secP = (c) => ({ color: c.muted, marginTop: 6, marginBottom: 18, maxWidth: 560, lineHeight: 24 });
const tagline = (c) => ({ color: c.muted, marginTop: 4, marginBottom: 14, fontSize: 15 });
const aboutP = (c) => ({ color: c.muted, marginBottom: 10, lineHeight: 24 });

const s = StyleSheet.create({
  mqBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 14, zIndex: 30 },
  mqViewport: { flex: 1, overflow: 'hidden', ...Platform.select({ web: { cursor: 'pointer' }, default: {} }) },
  mqTrack: { flexDirection: 'row' },
  mqSet: { flexShrink: 0 },
  mqText: { color: '#fff', fontSize: 14, fontWeight: '800', fontFamily: FONTS.body },
  mqBtn: { flexShrink: 0, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, ...Platform.select({ web: { cursor: 'pointer' }, default: {} }) },
  mqBtnText: { fontSize: 13, fontWeight: '800', fontFamily: FONTS.body },
  trialBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, flexWrap: 'wrap' },
  trialText: { flex: 1, minWidth: 180, fontFamily: FONTS.body, fontSize: 14, fontWeight: '700' },
  trialBtn: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  trialBtnText: { fontFamily: FONTS.body, fontSize: 13, fontWeight: '800', color: '#1a1026' },
  nav: { borderBottomWidth: 1, zIndex: 20 },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 62 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1, minWidth: 0 },
  navlinks: { marginLeft: 'auto', flexDirection: 'row', gap: 4, alignItems: 'center', flexShrink: 0 },
  navlink: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  iconbtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  loginbtn: { borderRadius: 12, paddingVertical: 9, paddingHorizontal: 16 },
  avatar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, padding: 4 },
  ini: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pbadge: { borderRadius: 999, paddingVertical: 2, paddingHorizontal: 8, alignSelf: 'flex-start' },
  menu: { position: 'absolute', right: 14, top: 64, width: 290, maxWidth: '90%', borderWidth: 1, borderRadius: 18, padding: 14, zIndex: 40, shadowColor: '#140a28', shadowOpacity: 0.2, shadowRadius: 22, shadowOffset: { width: 0, height: 18 }, elevation: 12 },
  hr: { height: 1, marginVertical: 12 },
  menuItem: { paddingVertical: 9, paddingHorizontal: 8, borderRadius: 10 },
  hero: { borderBottomWidth: 1, overflow: 'hidden' },
  heroWrap: { gap: 26, paddingTop: 42, paddingBottom: 46 },
  heroWide: { flexDirection: 'row', alignItems: 'center', paddingTop: 64, paddingBottom: 70 },
  kickerRow: { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: 8 },
  updateBtn: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, ...Platform.select({ web: { cursor: 'pointer' }, default: {} }) },
  kicker: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12 },
  ctas: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  trust: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8, marginTop: 22 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  continue: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, marginTop: 22 },
  contIc: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden' },
  herocard: { backgroundColor: '#0b1418', borderRadius: 26, padding: 18, overflow: 'hidden', shadowColor: '#140a28', shadowOpacity: 0.25, shadowRadius: 30, shadowOffset: { width: 0, height: 24 }, elevation: 10 },
  hcLabel: { position: 'absolute', left: 18, top: 14, color: '#8aa1a8', fontSize: 13, zIndex: 1 },
  block: { paddingVertical: 46 },
  sechead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14, marginBottom: 18 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16 },
  search: { flexGrow: 1, flexBasis: 260, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 12, minHeight: 48 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 16, minWidth: 0 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { borderWidth: 1, borderRadius: 22, overflow: 'hidden' },
  cardHover: { transform: [{ translateY: -3 }], shadowColor: '#1e143c', shadowOpacity: 0.12, shadowRadius: 17, shadowOffset: { width: 0, height: 14 } },
  badgeL: { position: 'absolute', top: 10, left: 10 },
  freebadge: { borderWidth: 1, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 },
  ribbon: { position: 'absolute', top: 10, right: 10, borderWidth: 1, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 },
  cbody: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 16, gap: 6, flex: 1 },
  feat: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 4 },
  featItem: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9 },
  cfoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 10 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empty: { padding: 30, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 18 },
  plans: { gap: 14, marginTop: 18 },
  plansWide: { flexDirection: 'row', alignItems: 'stretch' },
  plan: { borderWidth: 1, borderRadius: 26, padding: 24 },
  proBorder: { borderRadius: 26, padding: 2 },
  planPro: { borderWidth: 0, borderRadius: 24, flex: 1 },
  pop: { position: 'absolute', top: -13, left: 24, paddingVertical: 4, paddingHorizontal: 12 },
  price: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' },
  priceB: { fontSize: 46, fontWeight: '800', lineHeight: 50 },
  permonth: { fontSize: 14, fontWeight: '700', minHeight: 22, marginTop: 4 },
  ul: { marginTop: 16, marginBottom: 20, gap: 9 },
  li: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  inst: { marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 18 },
  faq: { marginTop: 18, gap: 8 },
  details: { borderWidth: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16 },
  steps: { gap: 14 },
  step: { borderWidth: 1, borderRadius: 22, padding: 20 },
  n: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  why: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  whyItem: { padding: 16, borderRadius: 18, flexGrow: 1 },
  about: { gap: 18, borderWidth: 1, borderRadius: 26, padding: 24 },
  aboutWide: { flexDirection: 'row', padding: 32 },
  waFab: {
    position: Platform.OS === 'web' ? 'fixed' : 'absolute',
    right: 20,
    bottom: 20,
    zIndex: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#25D366',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 999,
    shadowColor: '#0b3d22',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    ...Platform.select({ web: { cursor: 'pointer' }, default: {} }),
  },
  waFabHover: { backgroundColor: '#1ebe5b' },
  waFabText: { color: '#fff', fontSize: 15, fontWeight: '800', fontFamily: FONTS.body },
  footer: { borderTopWidth: 1, paddingTop: 28, paddingBottom: 40 },
  footRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 10, justifyContent: 'space-between' },
  contactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legalRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 10, marginTop: 28 },
  coupBox: { marginTop: 'auto', marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 10, paddingLeft: 14, paddingRight: 10 },
  coupApplyBtn: { borderRadius: 10, paddingVertical: 9, paddingHorizontal: 18 },
  contactLink: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, ...Platform.select({ web: { cursor: 'pointer' }, default: {} }) },
  contactBadge: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
