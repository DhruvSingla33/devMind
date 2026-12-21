import React, { useCallback, useEffect, useRef, useState } from 'react';

// Web: the model HTML is served same-origin from /public/labs, so the parent
// can call into the frame directly (theme + the ECG Lab's aarambhLock hook) and
// shares its localStorage. Progress sync seeds that shared localStorage with the
// user's saved state BEFORE the frame loads, then listens for the lab posting
// updates back out.
export default function ModelFrame({
  id,
  file,
  title,
  isDark,
  unlocked,
  paidUnlocked = false,
  onLockedFeature,
  onProgress,
  seed,
  settingsTick = 0,
}) {
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  // Masks the iframe until it has loaded AND the parent has synced theme + lock
  // state into it. Without this, the raw lab HTML paints first in the system
  // colour scheme (light-dark()) with the "Unlock Pro" button showing, then
  // flips to the app's theme + unlocked state once onLoad fires — a visible
  // white→dark flash. The overlay hides that first frame.
  const [loaded, setLoaded] = useState(false);

  // Seed the shared localStorage with saved progress, then point the iframe at
  // the lab. Delaying src until after seeding guarantees the lab reads the
  // restored state on its first load.
  useEffect(() => {
    try {
      if (seed && typeof seed === 'object') {
        Object.keys(seed).forEach((k) => {
          try {
            if (seed[k] != null) window.localStorage.setItem(k, seed[k]);
          } catch {
            /* quota / blocked */
          }
        });
      }
    } catch {
      /* localStorage unavailable */
    }
    // NOTE: served from /labs/, NOT /models/. The SPA owns the route
    // /models/:id; if the lab files also lived at /models/<id>.html, a host
    // with clean/pretty URLs rewrites /models/<id> -> /models/<id>.html on a
    // hard refresh and serves the bare standalone lab (dark theme, no back
    // button, Pro locked) instead of this React screen.
    // `file` lets a model serve a differently-named HTML (e.g. a v2) while keeping
    // its id/route/saved-state stable; falls back to the id when not set.
    setLoaded(false);
    setSrc(`/labs/${file || id}.html`);
  }, [id, file, seed]);

  // Listen for the lab posting its progress out.
  useEffect(() => {
    if (!onProgress) return undefined;
    const handler = (e) => {
      const msg = e?.data;
      if (msg && msg.source === 'aarambh-lab' && msg.type === 'progress') {
        onProgress(msg);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onProgress]);

  // Header gear: each tick toggles the model's own settings dropdown.
  useEffect(() => {
    if (!settingsTick) return;
    try {
      ref.current?.contentWindow?.aarambhSettings?.();
    } catch {
      // frame not ready yet
    }
  }, [settingsTick]);

  // Publish the app theme on the parent window. Each lab's <head> reads
  // window.parent.__aarambhTheme and sets data-theme BEFORE its scripts draw,
  // so canvases never paint in the OS colour scheme first and then flip to the
  // app's theme a moment later (the "random theme change" when opening a model
  // whenever the OS scheme differs from the app's). Runs during render so it's
  // set before the iframe's src is ever assigned.
  window.__aarambhTheme = isDark ? 'dark' : 'light';

  const sync = useCallback(() => {
    try {
      const w = ref.current?.contentWindow;
      const d = ref.current?.contentDocument;
      if (d?.documentElement) {
        d.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        w.dispatchEvent(new Event('resize'));
      }
      // 3rd arg (paidUnlocked) gates content that trial users shouldn't get;
      // labs without paid-only content simply ignore it.
      if (w?.aarambhLock) w.aarambhLock(unlocked, (name, info) => onLockedFeature?.(name, info), paidUnlocked);
    } catch {
      // frame not ready yet
    }
  }, [isDark, unlocked, paidUnlocked, onLockedFeature]);

  useEffect(sync, [sync]);

  // Apply theme + lock FIRST, then reveal — so the frame appears already in the
  // right theme and unlocked state, with no flash.
  const handleLoad = useCallback(() => {
    sync();
    setLoaded(true);
  }, [sync]);

  // Reveal as soon as the lab's document has been parsed and its scripts have
  // run (readyState 'interactive'), instead of waiting for the iframe's full
  // `load` event. `load` also waits for every async/third-party script (the
  // AdSense tag in each lab) and images, which on the live site held the model
  // behind "Loading…" long after it was ready. Every lab sets itself up (and
  // defines aarambhLock) in inline scripts during parsing, so sync() works the
  // same here as it does in onLoad. onLoad still runs afterwards as before.
  const syncRef = useRef(sync);
  syncRef.current = sync;
  useEffect(() => {
    if (!src || loaded) return undefined;
    const target = new URL(src, window.location.href).href;
    const timer = setInterval(() => {
      try {
        const d = ref.current?.contentDocument;
        // Skip the initial about:blank document, which is already 'complete'.
        if (!d || d.location.href !== target || d.readyState === 'loading') return;
        clearInterval(timer);
        syncRef.current();
        setLoaded(true);
      } catch {
        // cross-origin or not ready yet; onLoad remains the fallback
      }
    }, 30);
    return () => clearInterval(timer);
  }, [src, loaded]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <iframe
        ref={ref}
        src={src || undefined}
        title={title}
        onLoad={handleLoad}
        allow="autoplay; fullscreen"
        style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
      />
      {!loaded ? (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: isDark ? '#0c1517' : '#ffffff',
            color: isDark ? '#9bb3af' : '#4d625f',
            font: '600 15px "Source Sans 3", system-ui, sans-serif',
            transition: 'opacity .2s ease',
          }}
        >
          Loading…
        </div>
      ) : null}
    </div>
  );
}
