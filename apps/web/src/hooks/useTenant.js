import useAuthStore from '@/store/authStore';

export function useTenant() {
  return useAuthStore(s => s.tenant);
}
