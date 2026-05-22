import { NavLink } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import { useRole } from '@/hooks/useRole';
import { ROLES } from '@/lib/constants';

const ownerNav = [
  { to: '/owner/dashboard', label: 'Dashboard',  icon: '📊' },
  { to: '/owner/orders',    label: 'Semua Order', icon: '📋' },
  { to: '/owner/services',  label: 'Layanan',     icon: '🛠️' },
  { to: '/owner/customers', label: 'Pelanggan',   icon: '👥' },
  { to: '/owner/reports',   label: 'Laporan',     icon: '📈' },
  { to: '/owner/staff',     label: 'Karyawan',    icon: '👤' },
  { to: '/owner/website',   label: 'Website',     icon: '🌐' },
  { to: '/owner/billing',   label: 'Billing',     icon: '💳' },
  { to: '/owner/settings',  label: 'Pengaturan',  icon: '⚙️' },
];

const tokoOwnerNav = [
  { to: '/owner/dashboard', label: 'Dashboard',  icon: '📊' },
  { to: '/owner/products',  label: 'Produk',      icon: '📦' },
  { to: '/owner/stock',     label: 'Stok',        icon: '📋' },
  { to: '/owner/orders',    label: 'Riwayat',     icon: '🧾' },
  { to: '/owner/customers', label: 'Pelanggan',   icon: '👥' },
  { to: '/owner/reports',   label: 'Laporan',     icon: '📈' },
  { to: '/owner/staff',     label: 'Karyawan',    icon: '👤' },
  { to: '/owner/billing',   label: 'Billing',     icon: '💳' },
  { to: '/owner/settings',  label: 'Pengaturan',  icon: '⚙️' },
];

const kostOwnerNav = [
  { to: '/owner/dashboard',  label: 'Dashboard',  icon: '📊' },
  { to: '/owner/rooms',      label: 'Kamar',      icon: '🚪' },
  { to: '/owner/residents',  label: 'Penghuni',   icon: '👥' },
  { to: '/owner/invoices',   label: 'Tagihan',    icon: '🧾' },
  { to: '/owner/staff',      label: 'Karyawan',   icon: '👤' },
  { to: '/owner/billing',    label: 'Billing',    icon: '💳' },
  { to: '/owner/settings',   label: 'Pengaturan', icon: '⚙️' },
];

const kasirNav = [
  { to: '/kasir/home',      label: 'Antrian',   icon: '📋' },
  { to: '/kasir/order/new', label: 'Order Baru', icon: '➕' },
];

const tokoKasirNav = [
  { to: '/kasir/pos', label: 'Kasir POS', icon: '🛒' },
];

const kostKasirNav = [
  { to: '/kasir/kost', label: 'Terima Bayar', icon: '💰' },
];

const adminNav = [
  { to: '/admin/dashboard',    label: 'Dashboard',    icon: '📊' },
  { to: '/admin/tenants',      label: 'Tenant',       icon: '🏪' },
  { to: '/admin/resellers',    label: 'Reseller',     icon: '🤝' },
  { to: '/admin/module-types', label: 'Jenis Usaha',  icon: '📁' },
];

const resellerNav = [
  { to: '/reseller/dashboard', label: 'Dashboard', icon: '📊' },
];

function getNav(role, moduleType) {
  if (role === 'superadmin') return adminNav;
  if (role === 'reseller')   return resellerNav;
  const isKost = moduleType === 'kost';
  const isToko = moduleType === 'toko';
  if (role === ROLES.OWNER) {
    if (isKost) return kostOwnerNav;
    if (isToko) return tokoOwnerNav;
    return ownerNav;
  }
  if (isKost) return kostKasirNav;
  if (isToko) return tokoKasirNav;
  return kasirNav;
}

export default function Sidebar({ onClose }) {
  const { role } = useRole();
  const tenant   = useAuthStore(s => s.tenant);
  const user     = useAuthStore(s => s.user);
  const logout   = useAuthStore(s => s.logout);
  const nav      = getNav(role, tenant?.module_type);

  const brandName = role === 'superadmin'
    ? 'KasirKu Admin'
    : role === 'reseller'
    ? 'Reseller Panel'
    : tenant?.name ?? 'KasirKu';

  const brandSub = role === 'superadmin'
    ? 'Superadmin'
    : role === 'reseller'
    ? user?.name ?? 'Reseller'
    : tenant?.module_type ?? '';

  return (
    <aside className="flex flex-col h-full w-64 bg-white border-r border-gray-200">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">K</div>
        <div>
          <p className="font-semibold text-sm text-gray-900 truncate max-w-[140px]">{brandName}</p>
          <p className="text-xs text-gray-400 capitalize">{brandSub}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 scrollbar-thin">
        {nav.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-0.5 transition-colors
               ${isActive
                 ? 'bg-brand-50 text-brand-700 font-medium'
                 : 'text-gray-600 hover:bg-gray-100'}`
            }
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-3 border-t border-gray-100">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <span>🚪</span> Keluar
        </button>
      </div>
    </aside>
  );
}
