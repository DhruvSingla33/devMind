import { Platform } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

// Palette from the aarambh2.html design (:root CSS variables). The landing page
// follows the app's light/dark theme but uses these colors instead of the app's.
const LIGHT = {
  bg: '#fbf7f2', surface: '#ffffff', surface2: '#f3ece3', ink: '#1a1530', muted: '#6b6478', line: '#e9e0d4',
  sun: '#ff7a1a', sun2: '#ffb347', indigo: '#3b2f8f', accentInk: '#ffffff', good: '#1f9d5c',
  heroA: '#fff1e2', heroB: '#f6efff', rose: '#ff4f6d', err: '#d6334a',
};
const DARK = {
  bg: '#0f0c1a', surface: '#181428', surface2: '#221c37', ink: '#f1ecfa', muted: '#a59cba', line: '#2e2747',
  sun: '#ff8a33', sun2: '#ffc46b', indigo: '#a99cff', accentInk: '#1a0e05', good: '#3ee08f',
  heroA: '#21162a', heroB: '#16132e', rose: '#ff4f6d', err: '#ff6b7f',
};

export function usePalette() {
  const theme = useTheme();
  const dark = !!theme?.isDark;
  return { c: dark ? DARK : LIGHT, dark };
}

// Display / body fonts from the design. They load on web via the <link> added in
// ModelsHomeScreen; native uses the system font (a comma list is invalid there).
const web = Platform.OS === 'web';
export const FONTS = {
  display: web ? "'Bricolage Grotesque', 'Atkinson Hyperlegible', system-ui, sans-serif" : undefined,
  body: web ? "'Atkinson Hyperlegible', system-ui, sans-serif" : undefined,
  deva: web ? "'Tiro Devanagari Hindi', serif" : undefined,
};
