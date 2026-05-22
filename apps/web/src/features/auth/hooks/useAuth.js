import { useNavigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import useNotifStore from '@/store/notifStore';
import { ROLES } from '@/lib/constants';

function roleRedirect(role) {
  if (role === ROLES.OWNER)      return '/owner/dashboard';
  if (role === ROLES.KASIR)      return '/kasir/home';
  if (role === ROLES.SUPERADMIN) return '/admin/dashboard';
  return '/';
}

function apiMessage(err) {
  return err?.response?.data?.error?.message ?? 'Terjadi kesalahan, coba lagi.';
}

export function useAuth() {
  const navigate   = useNavigate();
  const notif      = useNotifStore();
  const store      = useAuthStore();

  async function login(phone, password) {
    const { user } = await store.login(phone, password);
    notif.success(`Selamat datang, ${user.name}!`);
    navigate(roleRedirect(user.role), { replace: true });
  }

  async function register(payload) {
    const { user } = await store.register(payload);
    notif.success('Akun berhasil dibuat! Selamat datang di KasirKu 🎉');
    navigate(roleRedirect(user.role), { replace: true });
  }

  function logout() {
    store.logout();
    navigate('/login', { replace: true });
  }

  return {
    user:      store.user,
    tenant:    store.tenant,
    isLoading: store.isLoading,
    login,
    register,
    logout,
    apiMessage,
  };
}
