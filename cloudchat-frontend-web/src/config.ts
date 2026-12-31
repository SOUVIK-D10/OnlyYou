const fallbackApiUrl = 'http://localhost:8080';
const fallbackWsUrl = 'ws://localhost:8080/ws-chat';

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function deriveWsUrlFromApiUrl(apiUrl: string): string {
  const parsed = new URL(apiUrl);
  const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//${parsed.host}/ws-chat`;
}

export const rawApiUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE_URL = normalizeUrl(rawApiUrl || fallbackApiUrl);

export const rawWsUrl = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();

function resolveWsUrl(): string {
  if (rawWsUrl) {
    const normalized = normalizeUrl(rawWsUrl);
    if (import.meta.env.PROD && normalized.startsWith('ws://')) {
      return normalized.replace(/^ws:\/\//i, 'wss://');
    }
    return normalized;
  }

  if (rawApiUrl) {
    return deriveWsUrlFromApiUrl(API_BASE_URL);
  }

  return fallbackWsUrl;
}

export const WS_URL = resolveWsUrl();

export const isDev = Boolean(import.meta.env.DEV);
export const isProd = Boolean(import.meta.env.PROD);

if (isProd) {
  if (!rawApiUrl) {
    console.warn('[Config] VITE_API_BASE_URL is missing in production; falling back to localhost.');
  }
  if (API_BASE_URL.includes('localhost') || WS_URL.includes('localhost')) {
    console.warn('[Config] Production build is targeting localhost URLs.');
  }
}