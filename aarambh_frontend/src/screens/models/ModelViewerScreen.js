import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { FONTS, usePalette } from './aarambhPalette';
import { getModel } from './modelsData';
import { getItem, markSeen, setItem } from './modelsStore';
import ModelFrame from './ModelFrame';
import { usePlanSheets } from './PlanSheets';

// Full-screen viewer for one model (design: #viewer). The model itself is the
// original standalone HTML, shown in an iframe (web) / WebView (native).
export default function ModelViewerScreen({ route, navigation }) {
  const { id } = route.params || {};
  const m = getModel(id);
  const { c, dark } = usePalette();
  const [tipsHidden, setTipsHidden] = useState(false);
  const [focus, setFocus] = useState(false);

  const goHome = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Models');
  }, [navigation]);

  const plan = usePlanSheets({
    onSeePlans: goHome,
    onWallClosed: goHome,
  });
  const locked = m?.pro && !plan.isPro && !plan.planState.allowed[m.id];

  useEffect(() => {
    if (!m) return;
    navigation.setOptions?.({ title: `${m.name} · Aarambh` });
    if (locked) plan.showWall(m);
    else markSeen(m.id);
    getItem(`tipsHidden-${m.id}`, false).then(setTipsHidden);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.id, locked]);

  const hideTips = (v) => {
    setTipsHidden(v);
    setItem(`tipsHidden-${m.id}`, v);
  };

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
            <Text style={{ color: c.ink, fontWeight: '700', fontFamily: FONTS.body }}>Models</Text>
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: c.ink, fontSize: 18, fontWeight: '700', fontFamily: FONTS.display }}>{m.name}</Text>
            <Text style={{ color: c.muted, fontSize: 12.5 }}>{m.subj}</Text>
          </View>
          <View style={s.vbtns}>
            <IconBtn label="Show tips" onPress={() => hideTips(!tipsHidden)}>
              <Circle cx={12} cy={12} r={9} />
              <Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01" />
            </IconBtn>
            <IconBtn label="Full screen" onPress={() => setFocus(true)}>
              <Path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </IconBtn>
          </View>
        </View>
      ) : null}

      {!focus && !tipsHidden ? (
        <View style={[s.tips, { backgroundColor: c.surface2, borderBottomColor: c.line }]}>
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14 }}>Quick start</Text>
          <View style={s.tipList}>
            {m.tips.map((t, i) => (
              <Text key={t} style={{ color: c.ink, fontSize: 14, fontFamily: FONTS.body }}>
                {i + 1}. {t}
              </Text>
            ))}
          </View>
          <Pressable onPress={() => hideTips(true)}>
            <Text style={{ color: c.muted, fontSize: 13 }}>Hide</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={{ flex: 1 }}>
        {!locked ? (
          <ModelFrame
            id={m.id}
            title={m.name}
            isDark={dark}
            unlocked={plan.isPro || !!plan.planState.allowed['ecg-all']}
            onLockedFeature={plan.showFeatureWall}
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
  tips: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 9, paddingHorizontal: 18, borderBottomWidth: 1 },
  tipList: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 2 },
  exitfocus: { position: 'absolute', right: 12, bottom: 12, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, zIndex: 30, elevation: 8 },
});
