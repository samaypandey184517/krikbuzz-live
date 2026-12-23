import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'krikbuzz_jwt_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function getStoredToken() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (typeof localStorage !== 'undefined' && token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredToken() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function extractApiErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  const serverMessage =
    error.response?.data?.error?.message ||
    error.response?.data?.message ||
    error.response?.data?.error;
  if (typeof serverMessage === 'string' && serverMessage.trim()) {
    return serverMessage.trim();
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }
  if (!error.response && error.message) {
    return 'Unable to reach backend server. Make sure the API is running.';
  }
  return error.message || fallback;
}

export function resolveApiBaseUrl(rawUrl) {
  const cleaned = String(rawUrl || '/api')
    .trim()
    .replace(/\/+$/, '');
  if (!cleaned) return '/api';
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    try {
      const parsed = new URL(cleaned);
      if (parsed.pathname === '/' || parsed.pathname === '') {
        parsed.pathname = '/api';
        return parsed.toString().replace(/\/+$/, '');
      }
    } catch {
      return cleaned;
    }
  }
  return cleaned;
}

const envApiBaseUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_BASE_URL
    : '';

const api = axios.create({
  baseURL: resolveApiBaseUrl(envApiBaseUrl),
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers || {};
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || '');
    const isAuthAttempt =
      url.includes('/auth/login') || url.includes('/auth/signup') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && getStoredToken()) {
      clearStoredToken();
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  }
);

export default api;
