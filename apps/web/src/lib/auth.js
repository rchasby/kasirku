const KEY_ACCESS  = 'kk_access';
const KEY_REFRESH = 'kk_refresh';
const KEY_USER    = 'kk_user';
const KEY_TENANT  = 'kk_tenant';

export const getAccessToken  = () => localStorage.getItem(KEY_ACCESS);
export const getRefreshToken = () => localStorage.getItem(KEY_REFRESH);
export const getUser         = () => JSON.parse(localStorage.getItem(KEY_USER)   ?? 'null');
export const getTenant       = () => JSON.parse(localStorage.getItem(KEY_TENANT) ?? 'null');

export function setSession({ accessToken, refreshToken, user, tenant }) {
  if (accessToken)  localStorage.setItem(KEY_ACCESS,  accessToken);
  if (refreshToken) localStorage.setItem(KEY_REFRESH, refreshToken);
  if (user)         localStorage.setItem(KEY_USER,    JSON.stringify(user));
  if (tenant)       localStorage.setItem(KEY_TENANT,  JSON.stringify(tenant));
}

export function clearSession() {
  [KEY_ACCESS, KEY_REFRESH, KEY_USER, KEY_TENANT].forEach(k => localStorage.removeItem(k));
}

export function isAuthenticated() {
  return !!getAccessToken();
}
