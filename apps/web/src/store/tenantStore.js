import { create } from 'zustand';
import api from '@/lib/api';

const useTenantStore = create((set) => ({
  tenant:    null,
  isLoading: false,

  async fetchTenant() {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/tenant/me');
      set({ tenant: data.data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setTenant(tenant) {
    set({ tenant });
  },
}));

export default useTenantStore;
