import { create } from 'zustand';
import api from '@/lib/api';

const useOrderStore = create((set, get) => ({
  orders:       [],
  currentOrder: null,
  isLoading:    false,
  meta:         { page: 1, limit: 20, total: 0 },
  filters:      { status: '', from: '', to: '' },

  setFilters(filters) {
    set({ filters: { ...get().filters, ...filters } });
  },

  async fetchOrders(params = {}) {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/orders', { params: { ...get().filters, ...params } });
      set({ orders: data.data, meta: data.meta, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  async fetchOrder(id) {
    set({ isLoading: true });
    try {
      const { data } = await api.get(`/orders/${id}`);
      set({ currentOrder: data.data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  async createOrder(payload) {
    const { data } = await api.post('/orders', payload);
    return data.data;
  },

  async updateStatus(id, status, note) {
    const { data } = await api.patch(`/orders/${id}/status`, { status, note });
    // Update in-place if viewing this order
    if (get().currentOrder?.id === id) {
      set(state => ({
        currentOrder: {
          ...state.currentOrder,
          status,
          status_logs: [...(state.currentOrder.status_logs ?? []), data.data],
        },
      }));
    }
    return data.data;
  },
}));

export default useOrderStore;
