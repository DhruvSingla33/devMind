import { Platform } from 'react-native';

// Warm the browser's HTTP cache with a model's lab HTML while the viewer is
// still waiting on the user's saved progress (ModelViewerScreen holds the
// iframe back until progress is seeded into localStorage, so the lab reads it on
// first load). Without this, the lab only starts downloading AFTER that wait;
// with it, the download overlaps the wait and the iframe then loads from cache
// (a quick revalidation, since /labs/<file> is max-age=0, must-revalidate).
// Nothing about how or when the lab runs changes: this only fetches bytes.
//
// Web only; native loads labs differently and ignores this.
const recent = new Map(); // url -> timestamp, so repeat taps don't refetch

export function labUrl(m) {
  return m ? `/labs/${m.file || m.id}.html` : null;
}

export function prefetchLab(m) {
  if (Platform.OS !== 'web' || typeof fetch !== 'function') return;
  const url = labUrl(m);
  if (!url) return;
  const now = Date.now();
  if (now - (recent.get(url) || 0) < 30000) return;
  recent.set(url, now);
  try {
    fetch(url, { credentials: 'same-origin' }).catch(() => {});
  } catch {
    // ignore: purely an optimisation
  }
}
