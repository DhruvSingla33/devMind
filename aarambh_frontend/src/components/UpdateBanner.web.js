import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

// Keeps website visitors on the latest deploy.
//
// Each deploy stamps a build id into index.html (<meta name="aarambh-build">) and
// /version.json (scripts/stamp-build.js). This compares the id the open page is
// running with the id that is live now:
//   - On open (first load, a tab restored from memory, or a tab the user comes
//     back to after a long break) an outdated page reloads itself automatically,
//     so people get the new version without doing anything.
//   - If a deploy lands while someone is actively using the site, we don't yank
//     the page away; a bar with an Update button appears instead.
//   - If an automatic reload still comes back old (some cache is holding on to the
//     old site), we don't loop — the Update button is shown as the fallback.
// In `expo start` there is no meta tag, so all of this is off in dev.

const CHECK_EVERY_MS = 5 * 60 * 1000; // while the tab is open
const MIN_GAP_MS = 30 * 1000; // throttle focus/visibility re-checks
const AWAY_MS = 30 * 60 * 1000; // hidden this long, coming back counts as "opening" the site
const TRIED_KEY = 'aarambh-autoreload'; // build id we already auto-reloaded for (this tab)

// One automatic reload per live build per tab, so a stubborn cache can't cause a loop.
function alreadyTried(live) {
  try {
    return sessionStorage.getItem(TRIED_KEY) === live;
  } catch {
    return true; // storage blocked: never auto-reload, the button still works
  }
}
function markTried(live) {
  try {
    sessionStorage.setItem(TRIED_KEY, live);
  } catch {
    // ignore
  }
}

function runningBuild() {
  if (typeof document === 'undefined') return null;
  return document.querySelector('meta[name="aarambh-build"]')?.getAttribute('content') || null;
}

async function liveBuild() {
  const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  const data = await res.json();
  return typeof data?.build === 'string' ? data.build : null;
}

// Throw away anything that could serve the old site again, then reload.
// Also used by the "Update to latest version" button on the home hero.
export async function hardReload() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    // Refresh the browser's HTTP-cache copy of the app shell for this URL and
    // for "/", so the reload below can't be answered with the old index.html.
    await Promise.all(
      [window.location.href, '/'].map((u) => fetch(u, { cache: 'reload', credentials: 'same-origin' }).catch(() => {}))
    );
  } catch {
    // best effort — the reload still happens
  }
  window.location.reload();
}

export default function UpdateBanner() {
  const current = useRef(runningBuild()).current;
  const [latest, setLatest] = useState(null);
  const [dismissed, setDismissed] = useState(null);
  const [updating, setUpdating] = useState(false);
  const lastCheck = useRef(0);
  const hiddenAt = useRef(null);

  // `opening`: the user is just arriving, so reloading costs them nothing.
  const check = useCallback(
    async (opening = false) => {
      if (!current) return;
      const now = Date.now();
      if (!opening && now - lastCheck.current < MIN_GAP_MS) return;
      lastCheck.current = now;
      let live;
      try {
        live = await liveBuild();
      } catch {
        return; // offline or version.json missing — try again next time
      }
      if (!live || live === current) return;
      if (opening && !alreadyTried(live)) {
        markTried(live);
        setUpdating(true);
        hardReload();
        return;
      }
      setLatest(live);
    },
    [current]
  );

  useEffect(() => {
    if (!current) return undefined;
    check(true); // first open: get onto the latest build straight away
    const timer = setInterval(() => check(false), CHECK_EVERY_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now();
        return;
      }
      const away = hiddenAt.current && Date.now() - hiddenAt.current >= AWAY_MS;
      hiddenAt.current = null;
      check(Boolean(away));
    };
    // Page restored from the browser's back/forward cache = an old page being reopened.
    const onPageShow = (e) => {
      if (e.persisted) check(true);
    };
    const onFocus = () => check(false);
    const onOnline = () => check(false);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
    };
  }, [current, check]);

  if (!latest || latest === dismissed) return null;

  const onUpdate = () => {
    if (updating) return;
    setUpdating(true);
    hardReload();
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.bar} accessibilityRole="alert">
        <Text style={styles.text}>A new version of Aarambh is available.</Text>
        <Pressable onPress={onUpdate} style={({ hovered }) => [styles.btn, hovered && styles.btnHover]} accessibilityRole="button" accessibilityLabel="Update to the new version">
          {updating ? <ActivityIndicator size="small" color="#111" /> : <Text style={styles.btnText}>Update</Text>}
        </Pressable>
        <Pressable onPress={() => setDismissed(latest)} style={styles.close} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 16,
    alignItems: 'center',
    paddingHorizontal: 12,
    zIndex: 9999,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    maxWidth: 560,
    width: '100%',
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 8,
    borderRadius: 14,
    backgroundColor: '#14171c',
    borderWidth: 1,
    borderColor: '#2c313a',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  text: { flex: 1, color: '#f4f4f4', fontSize: 14, fontWeight: '600' },
  btn: {
    minWidth: 84,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#ffc24b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnHover: { backgroundColor: '#ffd27a' },
  btnText: { color: '#111', fontSize: 14, fontWeight: '800' },
  close: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#9aa3ad', fontSize: 16 },
});
