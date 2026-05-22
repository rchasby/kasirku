import { create } from 'zustand';

const useNotifStore = create((set, get) => ({
  toasts: [],

  toast(message, type = 'info', duration = 4000) {
    const id = Date.now();
    set(state => ({ toasts: [...state.toasts, { id, message, type }] }));
    setTimeout(() => {
      set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
    }, duration);
  },

  success(message) { get().toast(message, 'success'); },
  error(message)   { get().toast(message, 'error'); },
  info(message)    { get().toast(message, 'info'); },
  warning(message) { get().toast(message, 'warning'); },

  dismiss(id) {
    set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
  },
}));

export default useNotifStore;
