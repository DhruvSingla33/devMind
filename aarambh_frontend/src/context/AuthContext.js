import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import { GOOGLE_CLIENT_ID } from '../api/config';
import * as authApi from '../api/auth.api';
import {
  saveTokens,
  clearTokens,
  getAccessToken,
  saveUser,
  getCachedUser,
  clearUser,
  saveSignInMethod,
  getSignInMethod,
  SIGN_IN_METHOD_KEY,
} from '../utils/tokenStorage';
import { SIGN_IN_METHODS } from '../components/phonePromptPolicy';
import { setSessionExpiredHandler } from '../api/client';
import { trackVisit } from '../utils/visitor';

WebBrowser.maybeCompleteAuthSession();

const AuthContext = createContext(null);

const GOOGLE_DISCOVERY = { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [authError, setAuthError] = useState(null);
  // How this session signed in (see phonePromptPolicy). Persisted with the
  // tokens so a reload still knows; null for sessions from before it existed.
  const [signInMethod, setSignInMethod] = useState(null);

  // Store tokens + record the sign-in method, then set the user.
  const startSession = useCallback(async (result, method) => {
    await saveTokens(result);
    await saveSignInMethod(method);
    setSignInMethod(method);
    setUser(result.user);
  }, []);

  // A fresh nonce per app session ties the returned Google id_token to this
  // auth request, guarding against replay. Generated synchronously so it's
  // available before useAuthRequest builds its config (no render race).
  const [googleNonce] = useState(() => Crypto.randomUUID());
  // Must exactly match an Authorized redirect URI registered on the Google
  // OAuth client (mismatch → "Error 400: redirect_uri_mismatch").
  const redirectUri = AuthSession.makeRedirectUri();
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
      redirectUri,
      responseType: 'id_token',
      // We use the implicit id_token flow, so PKCE must be off. Left on (the
      // expo-auth-session default) it adds code_challenge_method, which Google
      // rejects for responseType=id_token → "Error 400: invalid_request".
      usePKCE: false,
      extraParams: { nonce: googleNonce },
    },
    GOOGLE_DISCOVERY
  );

  // Restore session on cold start.
  useEffect(() => {
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        setSignInMethod(await getSignInMethod());
        // Hydrate instantly from the last-known profile so a hard refresh knows
        // the user is Pro right away — no blank/locked flash while /me is in
        // flight, and no downgrade to "free" if /me fails transiently.
        const cached = await getCachedUser();
        if (cached) setUser(cached);
        try {
          const me = await authApi.getMe();
          setUser(me);
          await saveUser(me);
        } catch (error) {
          // Only drop the session on a real auth failure — by this point the
          // API client has already tried (and failed) to refresh the access
          // token, so a 401 here means the session is genuinely dead. For
          // transient/network errors we keep the tokens AND the cached profile
          // so the Pro user stays unlocked and the next reload can retry.
          if (error?.response?.status === 401) {
            await clearTokens();
            setSignInMethod(null);
            setUser(null);
          }
        }
      } finally {
        setIsBootstrapping(false);
      }
    })();
  }, []);

  // Mirror the signed-in profile into storage so the next cold start can hydrate
  // from it. Skipped during bootstrap so the initial null (before hydration)
  // never wipes a good cache.
  useEffect(() => {
    if (isBootstrapping) return;
    if (user) saveUser(user);
    else clearUser();
  }, [user, isBootstrapping]);

  // Web: keep this tab in step with the session actually stored in the browser.
  // localStorage is shared by every tab, but each tab's React state is not.
  // Mobile Chrome restores old tabs from memory without reloading them, so a
  // tab opened earlier with a free account kept showing that account even after
  // the user signed into their Pro account elsewhere. The stored tokens now
  // belonged to Pro, but the screen still showed free. Re-read storage + /me
  // whenever the tab comes back into view, and whenever another tab changes
  // the session.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    // Only swap the user object when something really changed. A fresh object
    // on every tab focus would remount the model viewer's iframe.
    const apply = (next) =>
      setUser((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    let running = false;
    const resync = async () => {
      if (running) return;
      running = true;
      try {
        const token = await getAccessToken();
        if (!token) {
          setSignInMethod(null);
          apply(null);
          return;
        }
        setSignInMethod(await getSignInMethod());
        const cached = await getCachedUser();
        if (cached) apply(cached);
        try {
          apply(await authApi.getMe());
        } catch {
          // Offline or a temporary error: keep the cached profile. A dead
          // session is already handled by the API client's 401 → logout path.
        }
      } finally {
        running = false;
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') resync();
    };
    const onPageShow = (e) => {
      if (e.persisted) resync();
    };
    const onStorage = (e) => {
      if (e.key === null || e.key === 'aarambh_access_token' || e.key === 'aarambh_user' || e.key === SIGN_IN_METHOD_KEY) resync();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('storage', onStorage);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Log the user out automatically if the refresh token is ever rejected.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setSignInMethod(null);
      setUser(null);
    });
  }, []);

  // Record a site visit on load and whenever auth state changes. Logged-out
  // visits are anonymous; once a token exists the ping marks the visitor
  // "converted" (see utils/visitor + Aarambh-Backend /track/visit). This is how
  // the admin dashboard counts visitors who browse but never sign up.
  useEffect(() => {
    trackVisit();
  }, [user]);

  useEffect(() => {
    if (response?.type === 'success' && response.params?.id_token) {
      (async () => {
        try {
          const result = await authApi.googleAuth(response.params.id_token);
          await startSession(result, SIGN_IN_METHODS.GOOGLE);
        } catch (error) {
          setAuthError(error);
        }
      })();
    }
  }, [response, startSession]);

  const requestGoogleSignIn = useCallback(() => {
    if (!GOOGLE_CLIENT_ID) {
      return Promise.reject(
        new Error('Google Sign-In is not configured yet. Set EXPO_PUBLIC_GOOGLE_CLIENT_ID in .env.')
      );
    }
    return promptAsync();
  }, [promptAsync]);

  const loginWithPassword = useCallback(async (email, password) => {
    const result = await authApi.login({ email, password });
    await startSession(result, SIGN_IN_METHODS.PASSWORD);
    return result.user;
  }, [startSession]);

  // Signup step 1: email an OTP for the name/phone/email (no account yet).
  const requestSignupOtp = useCallback(
    (payload) => authApi.signupRequestOtp(payload),
    []
  );

  // Signup step 2: verify that OTP (no account yet) so we can then ask for the
  // password.
  const verifySignupOtp = useCallback(
    (email, otpCode) => authApi.signupVerifyOtp({ email, otpCode }),
    []
  );

  // Signup step 3: submit the password, create the account and start the session.
  const completeSignup = useCallback(async (payload) => {
    const result = await authApi.signupVerify(payload);
    await startSession(result, SIGN_IN_METHODS.SIGNUP);
    return result.user;
  }, [startSession]);

  const requestOtp = useCallback((target, purpose = 'login') => authApi.sendOtp({ target, purpose }), []);

  const confirmOtp = useCallback(async (target, otpCode, purpose = 'login', name, phone) => {
    const result = await authApi.verifyOtp({ target, otpCode, purpose, name, phone });
    await startSession(result, SIGN_IN_METHODS.OTP);
    return result.user;
  }, [startSession]);

  // Unlike confirmOtp, this never logs the user in — it only verifies the
  // reset_password OTP and sets a new password. The caller sends the user
  // back to Login to sign in with their new credentials.
  const resetPassword = useCallback(
    (target, otpCode, newPassword) => authApi.resetPassword({ target, otpCode, newPassword }),
    []
  );

  // The "Reset password" feature the app actually surfaces: a signed-in user
  // enters their current password + a new one. Unlike resetPassword above
  // (OTP-based, unauthenticated, currently unwired) this requires a session.
  const changePassword = useCallback(
    (oldPassword, newPassword) => authApi.changePassword({ oldPassword, newPassword }),
    []
  );

  const updateProfile = useCallback(async (payload) => {
    const updated = await authApi.updateProfile(payload);
    setUser(updated);
    return updated;
  }, []);

  // Re-fetch the signed-in user (e.g. after a Pro upgrade changes their plan).
  const refreshUser = useCallback(async () => {
    const me = await authApi.getMe();
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(async () => {
    await clearTokens();
    setSignInMethod(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isBootstrapping,
      signInMethod,
      loginWithPassword,
      requestSignupOtp,
      verifySignupOtp,
      completeSignup,
      requestOtp,
      confirmOtp,
      resetPassword,
      changePassword,
      updateProfile,
      refreshUser,
      requestGoogleSignIn,
      isGoogleReady: !!request,
      logout,
      authError,
    }),
    [
      user,
      isBootstrapping,
      signInMethod,
      loginWithPassword,
      requestSignupOtp,
      verifySignupOtp,
      completeSignup,
      requestOtp,
      confirmOtp,
      resetPassword,
      changePassword,
      updateProfile,
      refreshUser,
      requestGoogleSignIn,
      request,
      logout,
      authError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
