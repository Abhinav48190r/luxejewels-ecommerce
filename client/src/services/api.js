import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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

// tokens from older versions of the site are no longer used
try { localStorage.removeItem("token"); } catch { /* storage blocked */ }

// The access cookie lasts 15 minutes. On a 401, ask once for a fresh one (all requests
// waiting at that moment share the same refresh), then retry.
let refreshing = null;
const refreshSession = () => {
  if (!refreshing) {
    refreshing = axios
      .post(`${API_URL}/auth/refresh`, null, { withCredentials: true, headers: { "X-CSRF": "1" } })
      .then((r) => {
        if (r.data?.data?.user) {
          try { localStorage.setItem("user", JSON.stringify(r.data.data.user)); } catch { /* blocked */ }
        }
        return true;
      })
      .catch(() => false)
      .finally(() => { setTimeout(() => { refreshing = null; }, 0); });
  }
  return refreshing;
};

const NO_REFRESH = /\/auth\/(login|register|admin\/login|refresh|logout|forgot-password|reset-password)$/;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const cfg = error.config || {};
    const url = cfg.url || "";
    if (error.response?.status !== 401 || NO_REFRESH.test(url)) return Promise.reject(error);
    if (!cfg._retried && (await refreshSession())) {
      cfg._retried = true;
      return api(cfg);
    }
    // really signed out: forget the user and go to the right sign-in page
    const hadUser = (() => { try { return !!localStorage.getItem("user"); } catch { return false; } })();
    try { localStorage.removeItem("user"); } catch { /* blocked */ }
    window.dispatchEvent(new Event("luxe-signed-out"));
    const onPrivate = /^\/(account|admin|wishlist|checkout|invoice|report)/.test(window.location.pathname);
    if (hadUser && onPrivate && !/\/login$/.test(window.location.pathname)) {
      window.location.href = window.location.pathname.startsWith("/admin") ? "/admin/login" : "/login";
    }
    return Promise.reject(error);
  },
);

export default api;
