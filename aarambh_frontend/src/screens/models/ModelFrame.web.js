import React, { useCallback, useEffect, useRef } from 'react';

// Web: the model HTML is served same-origin from /public/models, so the parent
// can call into the frame directly (theme + the ECG Lab's aarambhLock hook).
export default function ModelFrame({ id, title, isDark, unlocked, onLockedFeature }) {
  const ref = useRef(null);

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
      src={`/models/${id}.html`}
      title={title}
      onLoad={sync}
      allow="autoplay; fullscreen"
      style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}
