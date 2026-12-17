import axios, { type AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import type { ApiFailure, ApiSuccess, PageMeta } from "@luxe/shared/api";

const API_URL: string = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Sign-in lives in httpOnly cookies set by the API (JavaScript can't read them).
// X-CSRF marks requests as coming from our own pages; the API refuses cookie-signed
// changes without it.
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "X-CSRF": "1",
  },
});

const storage = {
  get: (key: string) => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } },
  remove: (key: string) => { try { localStorage.removeItem(key); } catch { /* storage blocked */ } },
};

// tokens from older versions of the site are no longer used
storage.remove("token");

// The access cookie lasts 15 minutes. On a 401, ask once for a fresh one (all requests
// waiting at that moment share the same refresh), then retry.
let refreshing: Promise<boolean> | null = null;
const refreshSession = (): Promise<boolean> => {
  if (!refreshing) {
    refreshing = axios
      .post<ApiSuccess<{ user?: unknown }>>(`${API_URL}/auth/refresh`, null, { withCredentials: true, headers: { "X-CSRF": "1" } })
      .then((r) => {
        if (r.data?.data?.user) storage.set("user", JSON.stringify(r.data.data.user));
        return true;
      })
      .catch(() => false)
      .finally(() => { setTimeout(() => { refreshing = null; }, 0); });
  }
  return refreshing;
};

const NO_REFRESH = /\/auth\/(login|register|admin\/login|refresh|logout|forgot-password|reset-password)$/;
const PRIVATE_PAGES = /^\/(account|admin|wishlist|checkout|invoice|report)/;

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const cfg = (error.config || {}) as RetryConfig;
    const url = cfg.url || "";
    if (error.response?.status !== 401 || NO_REFRESH.test(url)) return Promise.reject(error);
    if (!cfg._retried && (await refreshSession())) {
      cfg._retried = true;
      return api(cfg);
    }
    // really signed out: forget the user and go to the right sign-in page
    const hadUser = !!storage.get("user");
    storage.remove("user");
    window.dispatchEvent(new Event("luxe-signed-out"));
    const path = window.location.pathname;
    if (hadUser && PRIVATE_PAGES.test(path) && !/\/login$/.test(path)) {
      window.location.href = path.startsWith("/admin") ? "/admin/login" : "/login";
    }
    return Promise.reject(error);
  },
);

// ---- typed helpers: resolve to the response envelope ({ success, message, data, meta })
export const apiGet = async <T, M = PageMeta>(url: string, config?: AxiosRequestConfig) =>
  (await api.get<ApiSuccess<T, M>>(url, config)).data;
export const apiPost = async <T, M = PageMeta>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
  (await api.post<ApiSuccess<T, M>>(url, body, config)).data;
export const apiPut = async <T, M = PageMeta>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
  (await api.put<ApiSuccess<T, M>>(url, body, config)).data;
export const apiPatch = async <T, M = PageMeta>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
  (await api.patch<ApiSuccess<T, M>>(url, body, config)).data;
export const apiDelete = async <T = null, M = PageMeta>(url: string, config?: AxiosRequestConfig) =>
  (await api.delete<ApiSuccess<T, M>>(url, config)).data;

/** The message to show for a failed request: the API's own message when it sent one. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError<ApiFailure>(error)) {
    const msg = error.response?.data?.message;
    if (msg) return msg;
    if (!error.response) return "Can't reach the server. Check your connection and try again.";
  }
  return fallback;
}

export default api;
