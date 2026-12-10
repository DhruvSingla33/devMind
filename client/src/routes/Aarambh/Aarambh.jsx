import { useEffect, useRef, useState } from 'react';
import './Aarambh.css';
import { THUMB, MODELS, FILTERS, PRICE, ICONS, ARROW, store } from './aarambhData';

/* ---------- raw-SVG snippets injected as-is (identical to the HTML) ---------- */
const BRAND_LOGO = `<svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ff4f6d"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><path d="M6 23 H13 L16 15 L20 30 L24 10 L27 23 H34" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const HEROCARD = `<span class="hc-label">Lead II · 72 bpm</span>
<svg viewBox="0 0 420 240">
  <defs><pattern id="gp" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="#18272e" stroke-width="1"/></pattern>
  <radialGradient id="hg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#8e1f2c"/></radialGradient></defs>
  <rect width="420" height="240" fill="url(#gp)"/>
  <g class="beat"><path d="M110,190 C40,140 30,80 70,62 C92,52 106,64 110,76 C114,64 128,52 150,62 C190,80 180,140 110,190Z" fill="url(#hg)"/><path d="M96,70 C92,50 104,36 120,34" fill="none" stroke="#ff8a96" stroke-width="9" stroke-linecap="round"/></g>
  <path class="ecgline" d="M0,150 H190 L200,150 L206,140 L212,150 L222,150 L228,160 L236,80 L244,172 L252,150 L272,150 Q284,128 296,150 H330 L336,140 L342,150 H352 L358,160 L366,80 L374,172 L382,150 H420" fill="none" stroke="#3ee08f" stroke-width="3" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px #3ee08f)"/>
  <text x="236" y="210" fill="#ffc24b" font-size="14" font-family="Atkinson Hyperlegible,sans-serif">lub</text><text x="292" y="210" fill="#4cc9f0" font-size="14" font-family="Atkinson Hyperlegible,sans-serif">dub</text>
</svg>`;
const GOOGLE_ICON = `<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"/></svg>`;

/* ---------- JSX icon helpers ---------- */
const Check = ({ stroke = 'var(--good)' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M7 7l10 10M17 7L7 17" /></svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
const LockStar = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.6 6.5 19.5l1-6.3L3 8.9 9 8z" /></svg>
);
const LockPad = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
);
const TipsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01" /></svg>
);
const FocusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
);
const Raw = ({ html, className, ...rest }) => (
  <span className={className} dangerouslySetInnerHTML={{ __html: html }} {...rest} />
);

export default function Aarambh() {
  /* ---------- state ---------- */
  const [theme, setTheme] = useState(() => store.get('theme', 'auto'));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [user, setUser] = useState(() => store.get('user', null));
  const [billing, setBilling] = useState('year');
  const [allowed, setAllowed] = useState({});
  const [seen, setSeen] = useState(() => store.get('seen', []));
  const [last, setLast] = useState(() => store.get('last', null));

  const [current, setCurrent] = useState(null);   // id of the loaded model
  const [viewing, setViewing] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [tipsHidden, setTipsHidden] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [paySel, setPaySel] = useState('UPI');

  const [authOpen, setAuthOpen] = useState(false);
  const [authStep, setAuthStep] = useState(1);
  const [authWhy, setAuthWhy] = useState('Log in or create a free account to save your progress.');
  const [inName, setInName] = useState('');
  const [inPhone, setInPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpTo, setOtpTo] = useState('');
  const [err1, setErr1] = useState('');
  const [err2, setErr2] = useState('');

  const [payOpen, setPayOpen] = useState(false);
  const [payStep, setPayStep] = useState('main');

  const [wallOpen, setWallOpen] = useState(false);
  const [wall, setWall] = useState({ mode: 'model', model: null, name: '', suffix: 'is a Pro model', sub: '', pro: 'See Pro plans', try: 'Try it free during launch' });

  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);

  /* ---------- refs ---------- */
  const rootRef = useRef(null);
  const frameRef = useRef(null);
  const nameRef = useRef(null);
  const otpRefs = useRef([]);
  const verifyRef = useRef(null);
  const toastTimer = useRef(null);
  const afterLogin = useRef(null);
  const routeRef = useRef(() => {});

  const isPro = () => !!(user && user.plan === 'pro');
  const P = PRICE[billing];
  const currentModel = MODELS.find((m) => m.id === current);
  const anyOvl = authOpen || payOpen || wallOpen;

  /* ---------- toast ---------- */
  const toast = (msg) => {
    setToastMsg(msg); setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 2600);
  };

  /* ---------- theme ---------- */
  const cycleTheme = () => {
    const next = { auto: 'light', light: 'dark', dark: 'auto' }[theme];
    store.set('theme', next); setTheme(next);
  };
  const themeFrame = () => {
    try {
      const d = frameRef.current && frameRef.current.contentDocument;
      if (d && d.documentElement) {
        if (theme === 'auto') d.documentElement.removeAttribute('data-theme');
        else d.documentElement.setAttribute('data-theme', theme);
        d.defaultView.dispatchEvent(new Event('resize'));
      }
    } catch (e) { /* cross-doc timing */ }
  };
  useEffect(themeFrame, [theme]);

  /* ---------- paywall / iframe lock ---------- */
  const showWall = (m) => {
    setWall({ mode: 'model', model: m, name: m.name, suffix: 'is a Pro model',
      sub: 'Go Pro to unlock it, along with every model we release next.',
      pro: 'See Pro plans', try: 'Try it free during launch' });
    setWallOpen(true);
  };
  const showFeatureWall = (name) => {
    setWall({ mode: 'feature', model: null, name, suffix: 'is a Pro condition',
      sub: 'Free in ECG Lab: normal and sinus rhythms, STEMI, NSTEMI and pericarditis. Pro unlocks arrhythmias, heart blocks, bundle branch blocks, WPW, electrolytes and more.',
      pro: 'Upgrade to Pro', try: 'Try all conditions free during launch' });
    setWallOpen(true);
  };
  const planFrame = () => {
    try {
      const w = frameRef.current && frameRef.current.contentWindow;
      if (w && w.aarambhLock) w.aarambhLock(isPro() || !!allowed['ecg-all'], (name) => showFeatureWall(name));
    } catch (e) { /* cross-doc timing */ }
  };
  useEffect(planFrame, [user, allowed]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- viewer ---------- */
  const openModel = (m) => {
    setViewing(true);
    if (rootRef.current) rootRef.current.scrollTo(0, 0);
    setCurrent(m.id);
    setTipsHidden(store.get('tipsHidden-' + m.id, false));
    setSeen((prev) => {
      if (prev.includes(m.id)) return prev;
      const n = [...prev, m.id]; store.set('seen', n); return n;
    });
    store.set('last', m.id); setLast(m.id);
  };
  const closeModel = () => { setViewing(false); setFocusMode(false); };

  routeRef.current = () => {
    const h = window.location.hash.replace('#', '');
    const m = MODELS.find((x) => x.live && x.id === h);
    if (m && m.pro && !isPro() && !allowed[m.id]) { closeModel(); showWall(m); return; }
    if (m) openModel(m);
    else { closeModel(); if (h === 'models-list') scrollToId('models'); }
  };
  useEffect(() => {
    const h = () => routeRef.current();
    window.addEventListener('hashchange', h);
    routeRef.current();
    return () => window.removeEventListener('hashchange', h);
  }, []);

  /* This landing is a full-viewport fixed overlay. The devMind Header (fixed,
     non-wrapping horizontal menu) and Footer (Bootstrap row negative margins)
     render behind it and push the page wider/taller than the viewport, so the
     body background leaks out as white strips on the right and bottom.
     While the landing is mounted: hide those chrome elements and lock page
     scroll so nothing shows around the overlay. */
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyMargin: body.style.margin,
      bodyBg: body.style.background,
    };
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.margin = '0';
    body.style.background = '#fbf7f2';

    // hide devMind Header + Footer (siblings behind the overlay)
    const hidden = [];
    document.querySelectorAll('.navbar-center, .footer1').forEach((el) => {
      hidden.push([el, el.style.display]);
      el.style.display = 'none';
    });

    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.margin = prev.bodyMargin;
      body.style.background = prev.bodyBg;
      hidden.forEach(([el, d]) => { el.style.display = d; });
    };
  }, []);

  /* title */
  useEffect(() => {
    document.title = viewing && currentModel ? currentModel.name + ' · Aarambh' : 'Aarambh · A new way of MBBS study';
  }, [viewing, currentModel]);

  /* ---------- document listeners ---------- */
  useEffect(() => {
    const onDown = (e) => {
      if (!e.target.closest('#acctMenu') && !e.target.closest('#avBtn')) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { setAuthOpen(false); setPayOpen(false); setWallOpen(false); setFocusMode(false); }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  /* ---------- scrolling ---------- */
  const scrollToId = (id) => {
    const el = rootRef.current && rootRef.current.querySelector('#' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };
  const navScroll = (e, id) => { e.preventDefault(); scrollToId(id); };
  const goPricing = () => {
    if (viewing) { window.location.hash = ''; }
    setTimeout(() => scrollToId('pricing'), 60);
  };

  /* ---------- auth ---------- */
  const openAuth = (why, then) => {
    afterLogin.current = then || null;
    setAuthWhy(why || 'Log in or create a free account to save your progress.');
    setAuthStep(1); setErr1(''); setAuthOpen(true);
    setTimeout(() => nameRef.current && nameRef.current.focus(), 80);
  };
  const sendOtp = () => {
    const n = inName.trim(), p = inPhone.replace(/\D/g, '');
    if (n.length < 2) { setErr1('Please enter your name.'); return; }
    if (!/^[6-9]\d{9}$/.test(p)) { setErr1('Enter a valid 10‑digit Indian mobile number.'); return; }
    setOtpTo('+91 ' + p.slice(0, 5) + ' ' + p.slice(5));
    setAuthStep(2); setErr2(''); setOtp(['', '', '', '', '', '']);
    setTimeout(() => otpRefs.current[0] && otpRefs.current[0].focus(), 60);
  };
  const verify = () => {
    const code = otp.join('');
    if (code.length < 6) { setErr2('Enter all 6 digits.'); return; }
    const prev = store.get('user', null);
    const u = { name: inName.trim(), phone: inPhone.replace(/\D/g, ''),
      plan: prev && prev.plan === 'pro' ? 'pro' : 'free', billing: prev && prev.billing };
    store.set('user', u); setUser(u); setAuthOpen(false);
    toast('Welcome, ' + u.name.split(' ')[0] + '!');
    const f = afterLogin.current; afterLogin.current = null; if (f) f();
  };
  const onOtpInput = (i, val) => {
    const d = val.replace(/\D/g, '').slice(-1);
    setOtp((prev) => { const n = [...prev]; n[i] = d; return n; });
    if (d && i < 5) otpRefs.current[i + 1] && otpRefs.current[i + 1].focus();
    else if (d && i === 5) verifyRef.current && verifyRef.current.focus();
  };
  const onOtpKey = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1] && otpRefs.current[i - 1].focus();
  };
  const onOtpPaste = (e) => {
    const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!d.length) return;
    e.preventDefault();
    setOtp((prev) => { const n = [...prev]; d.split('').forEach((c, j) => { if (j < 6) n[j] = c; }); return n; });
    const idx = Math.min(5, d.length); otpRefs.current[idx] && otpRefs.current[idx].focus();
  };

  /* ---------- pay ---------- */
  const openPay = () => {
    if (!user) { openAuth('Create a free account first, then choose your Pro plan.', openPay); return; }
    if (isPro()) { toast('You’re already on Pro'); return; }
    setPayStep('main'); setPayOpen(true);
  };
  const doPayPreview = () => {
    const u = { ...user, plan: 'pro', billing: P.label };
    store.set('user', u); setUser(u); setPayOpen(false);
    toast('Pro preview is on ★');
  };

  /* ---------- account menu ---------- */
  const logout = () => { setMenuOpen(false); setUser(null); store.set('user', null); toast('Logged out'); };

  /* ---------- wall buttons ---------- */
  const wallX = () => { setWallOpen(false); if (wall.mode === 'model') window.location.hash = ''; };
  const wallPro = () => {
    setWallOpen(false);
    if (wall.mode === 'feature') { openPay(); return; }
    window.location.hash = '';
    setTimeout(() => scrollToId('pricing'), 80);
  };
  const wallTry = () => {
    setWallOpen(false);
    if (wall.mode === 'feature') { setAllowed((a) => ({ ...a, 'ecg-all': true })); toast('All ECG conditions unlocked for now'); return; }
    if (wall.model) { const m = wall.model; setAllowed((a) => ({ ...a, [m.id]: true })); openModel(m); }
  };

  /* ---------- tips ---------- */
  const toggleTips = () => {
    setTipsHidden((h) => { const n = !h; if (current) store.set('tipsHidden-' + current, n); return n; });
  };
  const hideTips = () => { setTipsHidden(true); if (current) store.set('tipsHidden-' + current, true); };

  /* ---------- derived: filtered models ---------- */
  const q = query.trim().toLowerCase();
  const list = MODELS.filter((m) => {
    if (filter === 'Coming soon' && m.live) return false;
    if (filter !== 'All' && filter !== 'Coming soon' && !m.subj.includes(filter)) return false;
    if (q) {
      const hay = (m.name + ' ' + m.subj + ' ' + m.desc + ' ' + m.keys).toLowerCase();
      const hayJoined = hay.split(/\s+/).join(' ');
      if (!hayJoined.includes(q)) return q.split(/\s+/).every((w) => hay.includes(w));
    }
    return true;
  });
  const contModel = MODELS.find((x) => x.id === last && x.live);

  /* ---------- render ---------- */
  const badge = (m) => {
    if (m.live) {
      if (m.pro) return <span className="probadge">★ Pro</span>;
      if (m.part) return <span className="freebadge">Free + ★ Pro</span>;
      return <span className="freebadge">Free</span>;
    }
    return (<><span className="ribbon">Coming soon</span><span className="probadge">★ Pro</span></>);
  };
  const cardInner = (m) => (
    <>
      <Raw className="thumb" html={THUMB[m.thumb]} />
      {badge(m)}
      <span className="cbody">
        <span className="subj">{m.subj}</span>
        <h3>{m.name}</h3>
        <p>{m.desc}</p>
        <span className="feat">{m.feat.map((f) => <span key={f}>{f}</span>)}</span>
        <span className="cfoot">
          {m.live
            ? <><span className="open">Open model <Raw html={ARROW} style={{ display: 'contents' }} /></span><span className="done">✓ Explored</span></>
            : <span className="open">In development</span>}
        </span>
      </span>
    </>
  );

  return (
    <div
      className={'aarambh' + (viewing ? ' viewing' : '') + (focusMode ? ' focus' : '')}
      data-theme={theme === 'auto' ? undefined : theme}
      ref={rootRef}
      style={{ overflowY: anyOvl ? 'hidden' : 'auto' }}
    >
      {/* ================= HOME ================= */}
      <div id="home">
        <header className="nav">
          <div className="wrap">
            <a className="brand" href="#" aria-label="Aarambh home">
              <Raw html={BRAND_LOGO} style={{ display: 'contents' }} />
              Aarambh <small>आरम्भ</small>
            </a>
            <nav className="navlinks" aria-label="Main">
              <a href="#models-list" className="hide-sm" onClick={(e) => navScroll(e, 'models')}>Models</a>
              <a href="#how" className="hide-sm" onClick={(e) => navScroll(e, 'how')}>How it works</a>
              <a href="#about" className="hide-sm" onClick={(e) => navScroll(e, 'about')}>About</a>
              <a href="#pricing" onClick={(e) => navScroll(e, 'pricing')}>Pricing</a>
              <button className="iconbtn" aria-label={'Theme: ' + theme + '. Tap to change'} onClick={cycleTheme} dangerouslySetInnerHTML={{ __html: ICONS[theme] }} />
              <span id="acctSlot">
                {!user
                  ? <button className="loginbtn" onClick={() => openAuth()}>Log in</button>
                  : (
                    <button id="avBtn" className="avatar" aria-haspopup="menu" aria-label="Account"
                      onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }}>
                      <span className="ini">{(user.name || 'S').trim()[0].toUpperCase()}</span>
                      <span className={'pbadge' + (isPro() ? ' pro' : '')}>{isPro() ? 'PRO' : 'FREE'}</span>
                    </button>
                  )}
              </span>
            </nav>
          </div>
        </header>

        <section className="hero">
          <div className="wrap">
            <div>
              <span className="kicker"><b>●</b> A new way of MBBS study</span>
              <h1>Don’t just read medicine. <em>Watch it work.</em></h1>
              <p className="lead">Interactive models that move, beat and sound like the real thing, built for MBBS and NEET PG.</p>
              <div className="ctas">
                <a className="btn primary" href="#models-list" onClick={(e) => navScroll(e, 'models')}>Explore models <Arrow /></a>
                <a className="btn ghost" href="#cardiac-cycle">Start with the cardiac cycle</a>
              </div>
              <div className="trust">
                <span><Check stroke="currentColor" />Free, no login</span>
                <span><Check stroke="currentColor" />Works on phone</span>
                <span><Check stroke="currentColor" />Sound, 3D and quizzes</span>
              </div>
              {contModel && (
                <a className="continue on" href={'#' + contModel.id}>
                  <span className="ic"><Raw html={`<span style="display:block;width:44px;height:44px;border-radius:12px;overflow:hidden">${THUMB[contModel.thumb]}</span>`} style={{ display: 'contents' }} /></span>
                  <span><small>Continue where you left off</small><b>{contModel.name}</b></span>
                  <span className="go">Open →</span>
                </a>
              )}
            </div>
            <Raw className="herocard" html={HEROCARD} aria-hidden="true" />
          </div>
        </section>

        <section className="block" id="models">
          <div className="wrap">
            <div className="sechead"><div><h2>Models</h2><p>Pick a model and start exploring. Everything works right here in your browser.</p></div></div>
            <div className="tools">
              <label className="search"><SearchIcon /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a topic: murmur, AF, hernia, S3…" aria-label="Search models" /></label>
              <div className="filters" role="group" aria-label="Filter by subject">
                {FILTERS.map((f) => (
                  <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>
                ))}
              </div>
            </div>
            <div className="cards">
              {list.map((m) => (
                m.live
                  ? <a key={m.name} className={'card' + (seen.includes(m.id) ? ' seen' : '')} href={'#' + m.id}>{cardInner(m)}</a>
                  : <div key={m.name} className="card soon" aria-disabled="true">{cardInner(m)}</div>
              ))}
            </div>
            <div className={'empty' + (list.length ? '' : ' on')}>No model matches that yet. Try “heart”, “ECG”, “hernia” or “valve”.</div>
          </div>
        </section>

        <section className="block" id="pricing" style={{ paddingTop: 10 }}>
          <div className="wrap">
            <div className="sechead">
              <div><h2>Simple plans for students</h2><p>Start free. Go Pro when you want every model, every quiz and every new release.</p></div>
              <div className="billing" role="group" aria-label="Billing period">
                <button data-b="month" aria-pressed={billing === 'month'} onClick={() => setBilling('month')}>Monthly</button>
                <button data-b="year" aria-pressed={billing === 'year'} onClick={() => setBilling('year')}>Yearly <span className="save">Save 61%</span></button>
              </div>
            </div>
            <div className="plans">
              <div className="plan">
                <h3>Free</h3><p className="tagline">Everything you need to get started.</p>
                <div className="price"><b>₹0</b><span>forever</span></div><div className="permonth">&nbsp;</div>
                <ul>
                  <li><Check />Cardiac Cycle Lab and Heart Murmur Lab</li>
                  <li><Check /><span>ECG Lab: normal and sinus rhythms, STEMI, NSTEMI and pericarditis</span></li>
                  <li><Check />Quizzes inside free models</li>
                  <li><Check />Light and dark mode, slow‑motion controls</li>
                  <li><Check />Progress saved on this device</li>
                  <li className="no"><Cross />ECG arrhythmias, blocks and electrolytes; Inguinal Canal 3D; new models</li>
                  <li className="no"><Cross />Mock tests and spaced revision</li>
                </ul>
                <button className="btn dark cta" onClick={() => { if (!user) openAuth('Create your free account. No card needed.'); else scrollToId('models'); }}>
                  {user ? (isPro() ? 'Included in Pro' : 'Your current plan') : 'Start free'}
                </button>
              </div>
              <div className="plan pro">
                <span className="pop">Most popular</span>
                <h3>Pro</h3><p className="tagline">Every model, made for NEET PG and INI‑CET.</p>
                <div className="price"><b>₹{P.p}</b><span>{P.per}</span>{P.was && <s>{P.was}</s>}</div>
                <div className="permonth">{P.mo}</div>
                <ul>
                  <li><Check /><span><b>All models</b>, including all 26 ECG conditions and Inguinal Canal 3D</span></li>
                  <li><Check />Every new model as soon as it launches</li>
                  <li><Check />All conditions, quizzes and explanations</li>
                  <li><Check />Mock tests and spaced revision <span className="pbadge" style={{ marginLeft: 4 }}>Soon</span></li>
                  <li><Check />Progress synced across phone and laptop</li>
                  <li><Check />Request the next model you want built</li>
                </ul>
                <button className="btn primary cta" onClick={openPay}>{isPro() ? 'You’re on Pro ✓' : 'Go Pro'}</button>
                <p className="small">Cancel anytime · Secure payment by UPI or card</p>
              </div>
            </div>
            <div className="inst"><span><b>For colleges and coaching institutes</b><br /><span style={{ color: 'var(--muted)', fontSize: 14 }}>Classroom licences and custom models for your department.</span></span><a className="btn ghost" href="mailto:hello@aarambh.example?subject=Aarambh%20institute%20licence">Contact us</a></div>
            <div className="faq">
              <details><summary>Is Aarambh really free to start?</summary><p>Yes. Two full models, plus the normal and ischaemia sections of ECG Lab, are free forever, with no card needed. Create an account only if you want to save progress across devices.</p></details>
              <details><summary>Can I cancel Pro anytime?</summary><p>Yes. Cancel from your account and you keep Pro until the end of the period you paid for.</p></details>
              <details><summary>Which payment methods will you accept?</summary><p>UPI (Google Pay, PhonePe, Paytm), debit and credit cards and net banking through a secure Indian payment gateway.</p></details>
              <details><summary>Is there a student or group discount?</summary><p>Yes. Ask about batch pricing for your class or study group.</p></details>
            </div>
          </div>
        </section>

        <section className="block" id="how" style={{ paddingTop: 10 }}>
          <div className="wrap">
            <div className="sechead"><div><h2>How Aarambh works</h2><p>Three steps, every topic.</p></div></div>
            <div className="steps">
              <div className="step"><div className="n" style={{ background: 'var(--sun)' }}>1</div><h3>See it</h3><p>Valves open, blood flows, impulses travel and layers peel away, all moving in real time and in slow motion.</p></div>
              <div className="step"><div className="n" style={{ background: '#ff4f6d' }}>2</div><h3>Hear it</h3><p>Heart sounds, murmurs and monitor beeps play in sync with what you see. Use headphones for the best experience.</p></div>
              <div className="step"><div className="n" style={{ background: 'var(--indigo)' }}>3</div><h3>Test it</h3><p>Exam‑style questions with instant explanations, and a button that takes you straight to the answer in the model.</p></div>
            </div>
            <div className="why" style={{ marginTop: 18 }}>
              <div><b>Made for phones</b><span>Big buttons, slow‑motion controls and layouts that fit one hand.</span></div>
              <div><b>No sign‑up</b><span>Open a model and start. Your progress is saved on your device.</span></div>
              <div><b>Exam focused</b><span>Clinical pearls, criteria and mnemonics for NEET PG and INI‑CET.</span></div>
              <div><b>Light and dark</b><span>Comfortable for late‑night revision. Tap the theme button anytime.</span></div>
            </div>
          </div>
        </section>

        <section className="block" id="about" style={{ paddingTop: 10 }}>
          <div className="wrap">
            <div className="about">
              <div>
                <h2>Why “Aarambh”?</h2>
                <p>Aarambh means “the beginning”. Every doctor’s understanding begins with seeing how the body actually works, not just memorising lines from a book.</p>
                <p>Aarambh turns the hardest topics in MBBS into models you can play with: listen to murmurs, watch an ECG being built, step through the cardiac cycle and dissect the inguinal canal in 3D.</p>
                <p>Created by <b style={{ color: 'var(--ink)' }}>Mukul Singla</b>, final year MBBS, GSMC Mumbai.</p>
              </div>
              <div className="quote">आरम्भ<small>A new way of MBBS study</small></div>
            </div>
          </div>
        </section>

        <footer><div className="wrap"><span>© Aarambh. Simplified teaching models for learning only, not for clinical decisions.</span><span>Made with care for MBBS students</span></div></footer>
      </div>

      {/* ================= MODALS ================= */}
      <div className={'ovl' + (authOpen ? ' on' : '')} role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) setAuthOpen(false); }}>
        <div className="sheet">
          <button className="xbtn" aria-label="Close" onClick={() => setAuthOpen(false)}>✕</button>
          {authStep === 1 ? (
            <div>
              <h2>Welcome to Aarambh</h2>
              <p className="sub2">{authWhy}</p>
              <button className="gbtn" onClick={() => toast('Google sign‑in will be available at launch')}><Raw html={GOOGLE_ICON} style={{ display: 'contents' }} />Continue with Google</button>
              <div className="or">or use your phone</div>
              <label className="field"><span>Your name</span><input ref={nameRef} value={inName} onChange={(e) => setInName(e.target.value)} autoComplete="name" placeholder="e.g. Mukul Singla" /></label>
              <label className="field"><span>Mobile number</span><div className="phone"><em>+91</em><input value={inPhone} onChange={(e) => setInPhone(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') sendOtp(); }} inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="98765 43210" /></div></label>
              <div className="err">{err1}</div>
              <button className="btn primary full" onClick={sendOtp}>Send OTP</button>
              <p className="small">By continuing you agree to the Terms and Privacy Policy.</p>
            </div>
          ) : (
            <div>
              <h2>Enter the OTP</h2>
              <p className="sub2">Sent to <b>{otpTo}</b>. <button className="linkbtn" onClick={() => setAuthStep(1)}>Change</button></p>
              <div className="otp">
                {otp.map((v, i) => (
                  <input key={i} ref={(el) => (otpRefs.current[i] = el)} value={v} inputMode="numeric" maxLength={1} aria-label={'Digit ' + (i + 1)}
                    onChange={(e) => onOtpInput(i, e.target.value)} onKeyDown={(e) => onOtpKey(i, e)} onPaste={onOtpPaste} />
                ))}
              </div>
              <div className="err">{err2}</div>
              <button ref={verifyRef} className="btn primary full" onClick={verify}>Verify and continue</button>
              <p className="small">Didn’t get it? <button className="linkbtn" onClick={() => toast('OTP sent again')}>Resend OTP</button></p>
            </div>
          )}
          <p className="preview">Preview: sign‑in isn’t connected to a server yet. Any 6 digits work, and your details stay only on this device.</p>
        </div>
      </div>

      <div className={'ovl' + (payOpen ? ' on' : '')} role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) setPayOpen(false); }}>
        <div className="sheet">
          <button className="xbtn" aria-label="Close" onClick={() => setPayOpen(false)}>✕</button>
          {payStep === 'main' ? (
            <div>
              <h2>Upgrade to Pro</h2>
              <p className="sub2">Unlock every model and every new release.</p>
              <div className="billing" role="group" aria-label="Billing period" style={{ marginBottom: 12 }}>
                <button data-b="month" aria-pressed={billing === 'month'} onClick={() => setBilling('month')}>Monthly</button>
                <button data-b="year" aria-pressed={billing === 'year'} onClick={() => setBilling('year')}>Yearly <span className="save">Save 61%</span></button>
              </div>
              <div className="sum"><div><span>Aarambh Pro, {P.label}</span><span>₹{P.p}</span></div><div style={{ color: 'var(--muted)', fontSize: 14 }}><span>Taxes</span><span>Included</span></div><div className="tot"><span>Total today</span><span>₹{P.p}</span></div></div>
              <div className="paysel">
                {['UPI', 'Card', 'Netbanking'].map((m) => (
                  <button key={m} aria-pressed={paySel === m} onClick={() => setPaySel(m)}>{m}</button>
                ))}
              </div>
              <button className="btn primary full" onClick={() => setPayStep('preview')}>Pay ₹{P.p} securely</button>
              <p className="small">Cancel anytime from your account.</p>
            </div>
          ) : (
            <div>
              <div className="lockic"><LockStar /></div>
              <h2>Payments open at launch</h2>
              <p className="sub2">This is a preview of the checkout. You can switch on a Pro preview to see the full Pro experience on this device.</p>
              <button className="btn primary full" onClick={doPayPreview}>Turn on Pro preview</button>
              <button className="btn dark full" style={{ marginTop: 8 }} onClick={() => setPayOpen(false)}>Maybe later</button>
            </div>
          )}
        </div>
      </div>

      <div className={'ovl' + (wallOpen ? ' on' : '')} role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) wallX(); }}>
        <div className="sheet">
          <button className="xbtn" aria-label="Close" onClick={wallX}>✕</button>
          <div className="lockic"><LockPad /></div>
          <h2><span>{wall.name}</span> <span>{wall.suffix}</span></h2>
          <p className="sub2">{wall.sub}</p>
          <button className="btn primary full" onClick={wallPro}>{wall.pro}</button>
          <button className="btn dark full" style={{ marginTop: 8 }} onClick={wallTry}>{wall.try}</button>
        </div>
      </div>

      <div id="acctMenu" className={'menu' + (menuOpen ? ' on' : '')} role="menu">
        <div className="who"><b>{user ? user.name : ''}</b><small>{user ? '+91 ' + user.phone : ''}</small></div>
        <div style={{ marginTop: 8 }}><span className={'pbadge' + (isPro() ? ' pro' : '')}>{isPro() ? 'Pro plan (' + ((user && user.billing) || 'yearly') + ')' : 'Free plan'}</span></div>
        <hr />
        {!isPro() && <button onClick={() => { setMenuOpen(false); openPay(); }}>Upgrade to Pro</button>}
        <button onClick={() => { setMenuOpen(false); goPricing(); }}>View plans</button>
        <button onClick={logout}>Log out</button>
      </div>
      <div className={'toast' + (toastOn ? ' on' : '')} role="status">{toastMsg}</div>

      {/* ================= VIEWER ================= */}
      <div id="viewer">
        <div className="vbar"><div className="wrap">
          <a className="back" href="#" aria-label="Back to all models"><BackIcon /><span>Models</span></a>
          <div className="vtitle"><b>{currentModel ? currentModel.name : ''}</b><small>{currentModel ? currentModel.subj : ''}</small></div>
          <div className="vbtns">
            <button className="iconbtn" aria-label="Show tips" onClick={toggleTips}><TipsIcon /></button>
            <button className="iconbtn" aria-label="Full screen" onClick={() => setFocusMode(true)}><FocusIcon /></button>
            <button className="iconbtn" aria-label={'Theme: ' + theme + '. Tap to change'} onClick={cycleTheme} dangerouslySetInnerHTML={{ __html: ICONS[theme] }} />
          </div>
        </div></div>
        <div className={'tips' + (tipsHidden ? ' hidden' : '')}><div className="wrap"><b style={{ whiteSpace: 'nowrap' }}>Quick start</b>
          <ol>{currentModel && currentModel.tips ? currentModel.tips.map((t, i) => <li key={i}>{t}</li>) : null}</ol>
          <button onClick={hideTips}>Hide</button></div></div>
        <iframe ref={frameRef} title="Model" allow="autoplay; fullscreen"
          src={currentModel ? '/aarambh/' + currentModel.src + '.html' : undefined}
          onLoad={() => { themeFrame(); planFrame(); }} />
        <button className="exitfocus" onClick={() => setFocusMode(false)}>Exit full screen</button>
      </div>
    </div>
  );
}
