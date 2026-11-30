import AsyncStorage from '@react-native-async-storage/async-storage';

// Device-local progress for the models landing page (same keys as the design's
// localStorage store, prefixed 'aarambh-').
const key = (k) => `aarambh-${k}`;

export async function getItem(k, fallback) {
  try {
    const v = await AsyncStorage.getItem(key(k));
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}

export async function setItem(k, v) {
  try {
    await AsyncStorage.setItem(key(k), JSON.stringify(v));
  } catch {
    // storage full / unavailable: progress just isn't remembered
  }
}

export async function markSeen(id) {
  const seen = await getItem('seen', []);
  if (!seen.includes(id)) await setItem('seen', [...seen, id]);
  await setItem('last', id);
}
