import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar  from './Topbar';
import Toast   from '@/components/ui/Toast';

const PAGE_TITLE = {
  '/owner/dashboard': 'Dashboard',
  '/owner/orders':    'Semua Order',
  '/owner/services':  'Layanan',
  '/owner/customers': 'Pelanggan',
  '/owner/reports':   'Laporan',
  '/owner/staff':     'Karyawan',
  '/owner/settings':  'Pengaturan',
  '/owner/website':   'Website Usaha',
  '/owner/products':  'Manajemen Produk',
  '/owner/stock':     'Manajemen Stok',
  '/kasir/pos':       'Kasir POS',
  '/kasir/kost':      'Terima Pembayaran',
  '/owner/rooms':     'Manajemen Kamar',
  '/owner/residents': 'Penghuni',
  '/owner/invoices':  'Tagihan Sewa',
  '/owner/billing':   'Billing & Langganan',
  '/kasir/home':      'Antrian Order',
  '/kasir/order/new': 'Order Baru',
  '/admin/dashboard':    'Platform Overview',
  '/admin/tenants':      'Kelola Tenant',
  '/admin/resellers':    'Kelola Reseller',
  '/admin/module-types': 'Jenis Usaha',
  '/reseller/dashboard': 'Dashboard Reseller',
};

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title = PAGE_TITLE[pathname] ?? 'KasirKu';

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — fixed on desktop, drawer on mobile */}
      <div className={`
        fixed inset-y-0 left-0 z-30 transform transition-transform duration-200 lg:static lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      <Toast />
    </div>
  );
}
