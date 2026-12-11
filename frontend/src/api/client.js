import { STORAGE_KEYS } from '../utils/constants';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** The token lives in localStorage ("remember me") or sessionStorage (current tab only). */
export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(STORAGE_KEYS.token) || sessionStorage.getItem(STORAGE_KEYS.token);
    } catch {
      return null;
    }
  },
  set(token, remember = true) {
    this.clear();
    try {
      (remember ? localStorage : sessionStorage).setItem(STORAGE_KEYS.token, token);
    } catch {
      /* storage unavailable: session lasts until reload */
    }
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
      sessionStorage.removeItem(STORAGE_KEYS.token);
    } catch {
      /* ignore */
    }
  },
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

const DEFAULT_MESSAGES = {
  400: 'The request was invalid.',
  401: 'Your session has expired. Please log in again.',
  404: 'The requested item was not found.',
  409: 'That conflicts with existing data.',
  500: 'The server ran into a problem. Please try again.',
};

/** Builds "?a=1&b=2", skipping empty values. */
export function toQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') search.set(key, String(value).trim());
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function parseBody(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Performs the HTTP call and throws ApiError for network failures (status 0) and non-2xx responses. */
async function send(path, { method = 'GET', body, auth = true, params } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = tokenStore.get();
    if (!token) {
      onUnauthorized();
      throw new ApiError(401, DEFAULT_MESSAGES[401]);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}${toQuery(params)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the backend is running.');
  }

  if (!res.ok) {
    if (res.status === 401 && auth) onUnauthorized();
    const data = await parseBody(res);
    const message = typeof data === 'string' && data ? data : DEFAULT_MESSAGES[res.status] || 'Something went wrong.';
    throw new ApiError(res.status, message);
  }
  return res;
}

/** Sends a JSON request and returns the parsed response body. */
export async function request(path, options) {
  return parseBody(await send(path, options));
}

/** Downloads a file (e.g. the CSV export) with the stored token and saves it through the browser. */
export async function download(path, { params, filename }) {
  const blob = await (await send(path, { params })).blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
