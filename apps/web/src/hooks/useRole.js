import useAuthStore from '@/store/authStore';
import { ROLES } from '@/lib/constants';

export function useRole() {
  const user = useAuthStore(s => s.user);
  const role = user?.role ?? null;

  return {
    role,
    isOwner:      role === ROLES.OWNER,
    isKasir:      role === ROLES.KASIR,
    isSuperadmin: role === ROLES.SUPERADMIN,
    can: (...roles) => roles.includes(role),
  };
}
