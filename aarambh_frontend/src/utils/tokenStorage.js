import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS_TOKEN_KEY = 'aarambh_access_token';
const REFRESH_TOKEN_KEY = 'aarambh_refresh_token';
// Last-known signed-in profile (incl. plan). Cached so a hard refresh knows the
// user is Pro instantly, without waiting on /me — and so a transient /me failure
// never downgrades a Pro user to "free" (which would lock every Pro model).
const USER_KEY = 'aarambh_user';
// How the current session signed in: 'google' | 'password' | 'otp' | 'signup'.
// Lets the app ask for a mobile number only after Google Sign-In (PhonePrompt).
export const SIGN_IN_METHOD_KEY = 'aarambh_sign_in_method';

// expo-secure-store wraps Keychain/Keystore, which don't exist on web — its
// web shim doesn't implement these methods at all (throws instead of
// no-op-ing), so fall back to AsyncStorage (backed by localStorage) there.
const isWeb = Platform.OS === 'web';

const setItem = (key, value) => (isWeb ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value));
const getItem = (key) => (isWeb ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key));
const deleteItem = (key) => (isWeb ? AsyncStorage.removeItem(key) : SecureStore.deleteItemAsync(key));

export async function saveTokens({ accessToken, refreshToken }) {
  await setItem(ACCESS_TOKEN_KEY, accessToken);
  await setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export async function getAccessToken() {
  return getItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken() {
  return getItem(REFRESH_TOKEN_KEY);
}

// Persist / read / drop the cached profile. The plan flag is only a client-side
// UI gate (the labs are static HTML; payments are verified server-side), so
// caching it locally doesn't weaken anything.
export async function saveUser(user) {
  try {
    await setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* quota / serialize */
  }
}

export async function getCachedUser() {
  try {
    const v = await getItem(USER_KEY);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export async function clearUser() {
  await deleteItem(USER_KEY);
  await deleteItem(SIGN_IN_METHOD_KEY);
}

export async function saveSignInMethod(method) {
  try {
    await setItem(SIGN_IN_METHOD_KEY, method);
  } catch {
    /* non-critical */
  }
}

export async function getSignInMethod() {
  try {
    return (await getItem(SIGN_IN_METHOD_KEY)) || null;
  } catch {
    return null;
  }
}

export async function clearTokens() {
  await deleteItem(ACCESS_TOKEN_KEY);
  await deleteItem(REFRESH_TOKEN_KEY);
  // Tokens and the cached profile die together.
  await deleteItem(USER_KEY);
  await deleteItem(SIGN_IN_METHOD_KEY);
}
