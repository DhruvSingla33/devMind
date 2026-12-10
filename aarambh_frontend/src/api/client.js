import axios from 'axios';
import { API_BASE_URL } from './config';
import { getAccessToken, getRefreshToken, saveTokens, clearTokens } from '../utils/tokenStorage';
import { shouldAttemptRefresh } from './refreshPolicy';

// Fires whenever the refresh token is rejected/expired so AuthContext can
// drop the session and send the user back to the auth stack.
let onSessionExpired = () => {};
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }
  const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, { refreshToken });
  await saveTokens(data.data);
  return data.data.accessToken;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    // Refresh the access token and retry once for authenticated endpoints (incl.
    // /auth/me) that 401 because the token expired. Token-issuing endpoints are
    // excluded — see refreshPolicy.js. This is what keeps a logged-in user's
    // session alive across a page reload instead of dropping them to guest.
    if (shouldAttemptRefresh({ status: response?.status, url: config?.url, alreadyRetried: config?._retried })) {
      config._retried = true;
      try {
        refreshPromise = refreshPromise || refreshAccessToken();
        const newAccessToken = await refreshPromise;
        refreshPromise = null;
        config.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(config);
      } catch (refreshError) {
        refreshPromise = null;
        await clearTokens();
        onSessionExpired();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Normalizes both the ApiResponse success envelope ({ data: { data } }) and
// the ApiError failure envelope into a plain message for UI display.
export function extractErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.errors?.[0]?.message ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
}

export default apiClient;
