import axios from 'axios';
import { useAuthStore } from '../state/useAuthStore';
import type { TokenDTO } from '../dtos/auth.dto';
import { API_BASE_URL, isDev } from '../config';

type TokenRefreshListener = (tokens: TokenDTO) => void;

const refreshListeners = new Set<TokenRefreshListener>();

export function onAccessTokenRefreshed(listener: TokenRefreshListener): () => void {
  refreshListeners.add(listener);
  return () => {
    refreshListeners.delete(listener);
  };
}

function notifyRefreshListeners(tokens: TokenDTO): void {
  refreshListeners.forEach((listener) => {
    try {
      listener(tokens);
    } catch (err) {
      if (isDev) console.warn('[Auth] Refresh listener failed:', err);
    }
  });
}

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    ...(isDev && { 'ngrok-skip-browser-warning': 'true' }),
  },
});

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise: Promise<TokenDTO> | null = null;
let proactiveRefreshTimer: number | null = null;

const TEN_MINUTES_MS = 10 * 60 * 1000;

export async function refreshAccessToken(): Promise<TokenDTO> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<TokenDTO>(
        `${API_BASE_URL}/api/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: {
            ...(isDev && { 'ngrok-skip-browser-warning': 'true' }),
          },
        }
      )
      .then((res) => {
        const tokens = res.data;
        if (!tokens?.accessToken) {
          throw new Error('Refresh response missing accessToken');
        }
        const currentUser = useAuthStore.getState().user;
        useAuthStore.getState().setAuth(tokens, currentUser);
        notifyRefreshListeners(tokens);
        return tokens;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export function startAutoTokenRefresh(intervalMs: number = TEN_MINUTES_MS): () => void {
  stopAutoTokenRefresh();

  const tick = async () => {
    if (document.visibilityState === 'hidden') return;
    const { isAuthenticated, token, user, username } = useAuthStore.getState();
    if (!isAuthenticated && !token && !user && !username) return;

    try {
      await refreshAccessToken();
    } catch {
      // Let the next API 401 interceptor or ProtectedRoute handle expired sessions cleanly.
    }
  };

  proactiveRefreshTimer = window.setInterval(() => {
    void tick();
  }, intervalMs);

  return () => stopAutoTokenRefresh();
}

export function stopAutoTokenRefresh(): void {
  if (proactiveRefreshTimer !== null) {
    window.clearInterval(proactiveRefreshTimer);
    proactiveRefreshTimer = null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || '';
    if (
      requestUrl.endsWith('/auth/login') ||
      requestUrl.endsWith('/auth/register') ||
      requestUrl.endsWith('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const newTokens = await refreshAccessToken();
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        stopAutoTokenRefresh();
        useAuthStore.getState().logout();
        if (window.location.pathname !== '/auth') {
          window.location.replace('/auth');
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);