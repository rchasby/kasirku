import axios from 'axios';
import { getAccessToken, getRefreshToken, setSession, clearSession } from './auth';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/v1';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request: inject access token + tenant header ─────────────────────────────
api.interceptors.request.use(config => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Inject X-Tenant-ID so backend resolves the tenant
  // user stored from DB uses snake_case (tenant_id), JWT payload uses camelCase (tenantId)
  const user = JSON.parse(localStorage.getItem('kk_user') ?? 'null');
  const tenantId = user?.tenant_id ?? user?.tenantId;
  if (tenantId) config.headers['X-Tenant-ID'] = tenantId;

  return config;
});

// ─── Response: silent token refresh on 401 ────────────────────────────────────
let refreshInFlight = null;

api.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        _emitLogout();
        return Promise.reject(error);
      }
      if (!refreshInFlight) {
        refreshInFlight = axios
          .post(`${BASE_URL}/auth/refresh`, { refreshToken })
          .then(r => {
            setSession({ accessToken: r.data.data.accessToken });
            return r.data.data.accessToken;
          })
          .catch(err => {
            clearSession();
            _emitLogout();
            throw err;
          })
          .finally(() => { refreshInFlight = null; });
      }
      try {
        const newToken = await refreshInFlight;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

function _emitLogout() {
  window.dispatchEvent(new Event('auth:logout'));
}

export default api;
