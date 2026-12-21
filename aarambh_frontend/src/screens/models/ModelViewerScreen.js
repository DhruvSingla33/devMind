import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FONTS, usePalette } from './aarambhPalette';
import { getModel } from './modelsData';
import { markSeen } from './modelsStore';
import ModelFrame from './ModelFrame';
import { prefetchLab } from './labPrefetch';
import { usePlanSheets } from './PlanSheets';
import { useAuth } from '../../context/AuthContext';
import { getProgress, saveProgress } from '../../api/progress.api';

// Full-screen viewer for one model (design: #viewer). The model itself is the
// original standalone HTML, shown in an iframe (web) / WebView (native).
export default function ModelViewerScreen({ route, navigation }) {
  const { id } = route.params || {};
  const m = getModel(id);
  const { c, dark } = usePalette();
  const [focus, setFocus] = useState(false);
  const [settingsTick, setSettingsTick] = useState(0);

  const goHome = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Models');
  }, [navigation]);

  const plan = usePlanSheets({
    onSeePlans: goHome,
    onWallClosed: goHome,
    onNeedAuth: (mode, intent) =>
      navigation.navigate(mode === 'signup' ? 'Signup' : 'Login', intent ? { intent } : undefined),
  });
  // Paid-only models (m.paid) need a paid Pro plan — the free trial doesn't open
  // them. Other Pro models open for any Pro, trial included.
  const paidOK = plan.isPro && !plan.isTrial;
  const locked = m?.paid ? !paidOK : (m?.pro && !plan.isPro);

  // --- Database progress sync (only for signed-in users) ---
  const { user, isBootstrapping } = useAuth();
  const [seed, setSeed] = useState(null);
  // Start "not ready": we hold the frame back until the session has finished
  // bootstrapping. Otherwise, on a hard refresh the frame mounts first with
  // user=null (so unlocked=false → the lab paints its Pro-locked view), then
  // when the restored session arrives this effect re-runs and unmounts/remounts
  // the iframe — the visible "flash of the Pro page, then a self-refresh".
  // Mounting once, after we know who the user is, avoids both.
  const [seedReady, setSeedReady] = useState(false);
  const saveTimer = useRef(null);
  const pending = useRef(null);

  // Download the lab HTML in parallel with the progress fetch below (covers a
  // direct link / refresh to /models/:id, where the home-screen tap prefetch
  // never ran). Locked models aren't loaded, so don't fetch those.
  useEffect(() => {
    if (m && !locked) prefetchLab(m);
  }, [m, locked]);

  // Fetch this user's saved progress for the model, then let the frame load.
  useEffect(() => {
    if (!m || locked) return undefined;
    // Wait until the cold-start session restore settles so the frame mounts
    // exactly once, with the correct locked/unlocked state.
    if (isBootstrapping) return undefined;
    if (!user) {
      setSeed(null);
      setSeedReady(true);
      return undefined;
    }
    let alive = true;
    setSeedReady(false);
    // Never block the lab for long on a slow network — fall back to local-only.
    const fallback = setTimeout(() => alive && setSeedReady(true), 2500);
    getProgress(m.id)
      .then((row) => {
        if (!alive) return;
        setSeed(row?.data && typeof row.data === 'object' ? row.data : null);
      })
      .catch(() => {})
      .finally(() => {
        if (!alive) return;
        clearTimeout(fallback);
        setSeedReady(true);
      });
    return () => {
      alive = false;
      clearTimeout(fallback);
    };
  }, [m?.id, locked, user, isBootstrapping]);

  const flushSave = useCallback(() => {
    const payload = pending.current;
    pending.current = null;
    if (!payload || !user || !m) return;
    saveProgress(m.id, payload).catch(() => {});
  }, [user, m]);

  // The lab posts its localStorage state out (already debounced on its side);
  // debounce once more here before persisting.
  const handleProgress = useCallback(
    (msg) => {
      if (!user || !msg?.data) return;
      const s = msg.summary || {};
      pending.current = {
        data: msg.data,
        stars: s.stars,
        bestScore: s.bestScore,
        completedCount: s.completedCount,
        streak: s.streak,
      };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flushSave, 1200);
    },
    [user, flushSave]
  );

  // Persist whatever is pending when leaving the screen.
  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      flushSave();
    };
  }, [flushSave]);

  useEffect(() => {
    if (!m) return;
    navigation.setOptions?.({ title: `${m.name} · Aarambh` });
    // Don't judge locked/unlocked until the session restore has settled, or a
    // Pro user hard-refreshing a Pro model briefly sees the paywall flash.
    if (isBootstrapping) return;
    if (locked) plan.showWall(m);
    else markSeen(m.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.id, locked, isBootstrapping]);

  if (!m) {
    return (
      <View style={[s.center, { backgroundColor: c.bg }]}>
        <Text style={{ color: c.ink, fontSize: 18, marginBottom: 12 }}>That model doesn’t exist.</Text>
        <Pressable onPress={goHome}>
          <Text style={{ color: c.sun, fontWeight: '700' }}>← Back to all models</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {!focus ? (
        <View style={[s.vbar, { backgroundColor: c.bg, borderBottomColor: c.line }]}>
          <Pressable onPress={goHome} style={({ hovered }) => [s.back, hovered && { backgroundColor: c.surface2 }]} accessibilityLabel="Back to all models">
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M15 6l-6 6 6 6" />
            </Svg>
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: c.ink, fontSize: 18, fontWeight: '700', fontFamily: FONTS.display }}>{m.name}</Text>
            <Text style={{ color: c.muted, fontSize: 12.5 }}>{m.subj}</Text>
          </View>
          <View style={s.vbtns}>
            {m.settings ? (
              <IconBtn label="Settings" onPress={() => setSettingsTick((t) => t + 1)}>
                <Path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </IconBtn>
            ) : null}
            <IconBtn label="Full screen" onPress={() => setFocus(true)}>
              <Path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </IconBtn>
          </View>
        </View>
      ) : null}

      <View style={{ flex: 1 }}>
        {!locked && seedReady ? (
          <ModelFrame
            id={m.id}
            file={m.file}
            title={m.name}
            isDark={dark}
            unlocked={plan.isPro}
            paidUnlocked={plan.isPro && !plan.isTrial}
            onLockedFeature={plan.showFeatureWall}
            onProgress={handleProgress}
            seed={seed}
            settingsTick={settingsTick}
          />
        ) : null}
      </View>

      {focus ? (
        <Pressable onPress={() => setFocus(false)} style={[s.exitfocus, { backgroundColor: c.ink }]}>
          <Text style={{ color: c.bg, fontWeight: '700' }}>Exit full screen</Text>
        </Pressable>
      ) : null}

      {plan.elements}
    </View>
  );
}

function IconBtn({ label, onPress, children }) {
  const { c } = usePalette();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={[s.iconbtn, { borderColor: c.line, backgroundColor: c.surface }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </Svg>
    </Pressable>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  vbar: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 58, paddingHorizontal: 18, borderBottomWidth: 1 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingLeft: 6, paddingRight: 10, borderRadius: 10 },
  vbtns: { flexDirection: 'row', gap: 6 },
  iconbtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  exitfocus: { position: 'absolute', right: 12, bottom: 12, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, zIndex: 30, elevation: 8 },
});
