import { create } from 'zustand';
import api from '@/lib/api';
import { setSession, clearSession, getUser, getTenant, isAuthenticated } from '@/lib/auth';

const useAuthStore = create((set, get) => ({
  user:          getUser(),
  tenant:        getTenant(),
  isLoading:     false,
  isInitialized: false,

  init() {
    // Called once on app mount — restore session from localStorage
    set({ user: getUser(), tenant: getTenant(), isInitialized: true });
  },

  async login(phone, password) {
    set({ isLoading: true });
    try {
      const { data } = await api.post('/auth/login', { phone, password });
      const { user, tenant, accessToken, refreshToken } = data.data;
      clearSession();
      setSession({ accessToken, refreshToken, user, tenant });
      set({ user, tenant: tenant ?? null, isLoading: false });
      return { user, tenant };
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  async register(payload) {
    set({ isLoading: true });
    try {
      const { data } = await api.post('/auth/register', payload);
      const { user, tenant, accessToken, refreshToken } = data.data;
      setSession({ accessToken, refreshToken, user, tenant });
      set({ user, tenant, isLoading: false });
      return { user, tenant };
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout() {
    const refreshToken = localStorage.getItem('kk_refresh');
    if (refreshToken) api.post('/auth/logout', { refreshToken }).catch(() => {});
    clearSession();
    set({ user: null, tenant: null });
  },

  setTenant(tenant) {
    set({ tenant });
  },
}));

// Listen for forced logout from api.js (401 + refresh failed)
window.addEventListener('auth:logout', () => {
  useAuthStore.getState().logout();
  window.location.href = '/login';
});

export default useAuthStore;
