import React, { useCallback, useEffect, useRef, useState } from 'react';

// Web: the model HTML is served same-origin from /public/labs, so the parent
// can call into the frame directly (theme + the ECG Lab's aarambhLock hook) and
// shares its localStorage. Progress sync seeds that shared localStorage with the
// user's saved state BEFORE the frame loads, then listens for the lab posting
// updates back out.
export default function ModelFrame({
  id,
  title,
  isDark,
  unlocked,
  onLockedFeature,
  onProgress,
  seed,
  settingsTick = 0,
}) {
  const ref = useRef(null);
  const [src, setSrc] = useState(null);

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
    setSrc(`/labs/${id}.html`);
  }, [id, seed]);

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

  const sync = useCallback(() => {
    try {
      const w = ref.current?.contentWindow;
      const d = ref.current?.contentDocument;
      if (d?.documentElement) {
        d.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        w.dispatchEvent(new Event('resize'));
      }
      if (w?.aarambhLock) w.aarambhLock(unlocked, (name, info) => onLockedFeature?.(name, info));
    } catch {
      // frame not ready yet
    }
  }, [isDark, unlocked, onLockedFeature]);

  useEffect(sync, [sync]);

  return (
    <iframe
      ref={ref}
      src={src || undefined}
      title={title}
      onLoad={sync}
      allow="autoplay; fullscreen"
      style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}
