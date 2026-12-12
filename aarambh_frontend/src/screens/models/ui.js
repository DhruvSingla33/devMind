import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { FONTS, usePalette } from './aarambhPalette';

// Small building blocks matching the design's .btn / .sheet / .toast styles.

export const Check = ({ color, size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12l5 5L20 7" />
  </Svg>
);

export const Cross = ({ color, size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
    <Path d="M7 7l10 10M17 7L7 17" />
  </Svg>
);

export const Arrow = ({ color, size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

export const Lock = ({ size = 26 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={5} y={11} width={14} height={10} rx={2} />
    <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);

export const Star = ({ size = 26 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 2l3 6 6 .9-4.5 4.3 1 6.3L12 16.6 6.5 19.5l1-6.3L3 8.9 9 8z" />
  </Svg>
);

export function Btn({ title, variant = 'primary', onPress, full, icon, disabled, style }) {
  const { c } = usePalette();
  const textColor = variant === 'primary' ? '#fff' : c.ink;
  const content = (
    <View style={[s.btnInner, full && s.full]}>
      <Text style={[s.btnText, { color: textColor, fontFamily: FONTS.body }]}>{title}</Text>
      {icon}
    </View>
  );
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [full && s.fullW, { opacity: disabled ? 0.6 : pressed ? 0.85 : 1 }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={[c.sun, c.rose]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.btn, s.shadow]}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            s.btn,
            variant === 'ghost' && { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
            variant === 'dark' && { backgroundColor: c.surface2 },
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

export function GradientPill({ children, style }) {
  const { c } = usePalette();
  return (
    <LinearGradient colors={[c.sun, c.rose]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.pill, style]}>
      <Text style={s.pillText}>{children}</Text>
    </LinearGradient>
  );
}

export function LockIcon({ star }) {
  const { c } = usePalette();
  return (
    <LinearGradient colors={[c.sun, c.rose]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.lockic}>
      {star ? <Star /> : <Lock />}
    </LinearGradient>
  );
}

// Bottom sheet on phones, centered dialog on wider screens (design: .ovl/.sheet).
// With `fullScreen`, it instead fills the whole screen and shows a back arrow
// at the top-left in place of the ✕ — used where the content reads better as
// its own page (e.g. the payment flow).
export function Sheet({ visible, onClose, children, wide, fullScreen }) {
  const { c } = usePalette();

  if (fullScreen) {
    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={[s.fsRoot, { backgroundColor: c.surface }]}>
          <View style={s.fsBar}>
            <Pressable onPress={onClose} accessibilityLabel="Back" style={[s.backBtn, { backgroundColor: c.surface2 }]}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M15 6l-6 6 6 6" />
              </Svg>
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={s.fsContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[s.ovl, wide && s.ovlWide]} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[s.sheet, wide && s.sheetWide, { backgroundColor: c.surface }]}
        >
          <Pressable onPress={onClose} accessibilityLabel="Close" style={[s.xbtn, { backgroundColor: c.surface2 }]}>
            <Text style={{ color: c.ink, fontSize: 18 }}>✕</Text>
          </Pressable>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Segmented({ value, onChange, options }) {
  const { c } = usePalette();
  return (
    <View style={[s.billing, { backgroundColor: c.surface2 }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityState={{ selected: on }}
            style={[s.billBtn, on && { backgroundColor: c.surface, ...s.billOn }]}
          >
            <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14, fontFamily: FONTS.body }}>
              {o.label}
              {o.save ? <Text style={{ color: c.good, fontSize: 12 }}>  {o.save}</Text> : null}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function useToast() {
  const [msg, setMsg] = useState('');
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (m) => {
    setMsg(m);
    Animated.timing(anim, { toValue: 1, duration: 250, useNativeDriver: Platform.OS !== 'web' }).start();
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => Animated.timing(anim, { toValue: 0, duration: 250, useNativeDriver: Platform.OS !== 'web' }).start(),
      2600
    );
  };
  const element = <ToastView msg={msg} anim={anim} />;
  return [show, element];
}

function ToastView({ msg, anim }) {
  const { c } = usePalette();
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        s.toast,
        { backgroundColor: c.ink, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
      ]}
    >
      <Text style={{ color: c.bg, fontWeight: '700', textAlign: 'center', fontFamily: FONTS.body }}>{msg}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  btn: { borderRadius: 14, paddingVertical: 13, paddingHorizontal: 20 },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { fontWeight: '700', fontSize: 16 },
  full: { justifyContent: 'center' },
  fullW: { width: '100%' },
  shadow: { shadowColor: '#ff7a1a', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  pill: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10, alignSelf: 'flex-start' },
  pillText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  lockic: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  ovl: { flex: 1, backgroundColor: 'rgba(15,10,30,0.55)', justifyContent: 'flex-end', alignItems: 'center' },
  ovlWide: { justifyContent: 'center', padding: 20 },
  sheet: { width: '100%', maxWidth: 440, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 22, paddingBottom: 28, maxHeight: '92%' },
  sheetWide: { borderRadius: 26 },
  xbtn: { position: 'absolute', right: 14, top: 14, width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  fsRoot: { flex: 1, paddingTop: Platform.select({ web: 8, default: 44 }) },
  fsBar: { height: 52, justifyContent: 'center', alignItems: 'flex-start', paddingHorizontal: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  fsContent: { padding: 20, paddingTop: 8, paddingBottom: 48, width: '100%', maxWidth: 480, alignSelf: 'center' },
  billing: { flexDirection: 'row', borderRadius: 999, padding: 4, gap: 2, alignSelf: 'flex-start' },
  billBtn: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
  billOn: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  toast: { position: 'absolute', alignSelf: 'center', bottom: 24, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 14, maxWidth: '90%', zIndex: 60 },
});
