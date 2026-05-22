import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';

import PrivateRoute from '@/router/PrivateRoute';
import RoleRoute   from '@/router/RoleRoute';
import AppShell    from '@/components/layout/AppShell';

// Auth pages
import LoginPage           from '@/features/auth/pages/LoginPage';
import RegisterPage        from '@/features/auth/pages/RegisterPage';

// Kasir pages
import KasirHomePage   from '@/features/kasir/pages/KasirHomePage';
import NewOrderPage    from '@/features/kasir/pages/NewOrderPage';
import OrderDetailPage from '@/features/kasir/pages/OrderDetailPage';

// Owner pages
import DashboardPage  from '@/features/owner/pages/DashboardPage';
import OrdersPage     from '@/features/owner/pages/OrdersPage';
import ServicesPage   from '@/features/owner/pages/ServicesPage';
import CustomersPage  from '@/features/owner/pages/CustomersPage';
import ReportsPage    from '@/features/owner/pages/ReportsPage';
import StaffPage      from '@/features/owner/pages/StaffPage';
import SettingsPage   from '@/features/owner/pages/SettingsPage';
import BillingPage    from '@/features/owner/pages/BillingPage';
import WebsitePage   from '@/features/owner/pages/WebsitePage';
import ProductsPage  from '@/features/owner/pages/ProductsPage';
import StockPage     from '@/features/owner/pages/StockPage';
import POSPage       from '@/features/kasir/pages/POSPage';
import RoomsPage     from '@/features/owner/pages/kost/RoomsPage';
import ResidentsPage from '@/features/owner/pages/kost/ResidentsPage';
import InvoicesPage  from '@/features/owner/pages/kost/InvoicesPage';
import KostKasirPage from '@/features/kasir/pages/KostKasirPage';

// Admin pages
import AdminDashboardPage    from '@/features/admin/pages/AdminDashboardPage';
import AdminTenantsPage      from '@/features/admin/pages/AdminTenantsPage';
import AdminResellersPage    from '@/features/admin/pages/AdminResellersPage';
import AdminModuleTypesPage  from '@/features/admin/pages/AdminModuleTypesPage';

// Reseller pages
import ResellerDashboardPage from '@/features/reseller/pages/ResellerDashboardPage';

// Public
import TrackingPage from '@/features/customer/pages/TrackingPage';

function RootRedirect() {
  const user   = useAuthStore(s => s.user);
  const tenant = useAuthStore(s => s.tenant);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'owner')      return <Navigate to="/owner/dashboard" replace />;
  if (user.role === 'kasir') {
    const t = tenant?.module_type;
    const dest = t === 'toko' ? '/kasir/pos' : t === 'kost' ? '/kasir/kost' : '/kasir/home';
    return <Navigate to={dest} replace />;
  }
  if (user.role === 'superadmin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'reseller')   return <Navigate to="/reseller/dashboard" replace />;
  return <Navigate to="/login" replace />;
}

function TokoOnly({ children }) {
  const tenant = useAuthStore(s => s.tenant);
  if (tenant && tenant.module_type !== 'toko') return <Navigate to="/kasir/home" replace />;
  return children;
}

function LaundryOnly({ children }) {
  const tenant = useAuthStore(s => s.tenant);
  if (tenant?.module_type === 'toko') return <Navigate to="/kasir/pos" replace />;
  if (tenant?.module_type === 'kost') return <Navigate to="/kasir/kost" replace />;
  return children;
}

function KostOnly({ children }) {
  const tenant = useAuthStore(s => s.tenant);
  if (tenant && tenant.module_type !== 'kost') return <Navigate to="/kasir/home" replace />;
  return children;
}

export default function App() {
  const init = useAuthStore(s => s.init);
  useEffect(() => { init(); }, [init]);

  return (
    <Routes>
      {/* Public */}
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/track/:token" element={<TrackingPage />} />

      {/* Root redirect */}
      <Route path="/" element={<RootRedirect />} />

      {/* Protected */}
      <Route element={<PrivateRoute />}>

        {/* Owner */}
        <Route element={<RoleRoute roles={['owner']} />}>
          <Route element={<AppShell />}>
            <Route path="/owner/dashboard" element={<DashboardPage />} />
            <Route path="/owner/orders"    element={<OrdersPage />} />
            <Route path="/owner/orders/:id" element={<OrderDetailPage />} />
            <Route path="/owner/services"  element={<ServicesPage />} />
            <Route path="/owner/customers" element={<CustomersPage />} />
            <Route path="/owner/reports"   element={<ReportsPage />} />
            <Route path="/owner/staff"     element={<StaffPage />} />
            <Route path="/owner/settings"  element={<SettingsPage />} />
            <Route path="/owner/billing"   element={<BillingPage />} />
            <Route path="/owner/website"   element={<WebsitePage />} />
            <Route path="/owner/products"  element={<ProductsPage />} />
            <Route path="/owner/stock"     element={<StockPage />} />
            <Route path="/owner/rooms"     element={<RoomsPage />} />
            <Route path="/owner/residents" element={<ResidentsPage />} />
            <Route path="/owner/invoices"  element={<InvoicesPage />} />
          </Route>
        </Route>

        {/* Kasir */}
        <Route element={<RoleRoute roles={['kasir', 'owner']} />}>
          <Route element={<AppShell />}>
            <Route path="/kasir/home"      element={<LaundryOnly><KasirHomePage /></LaundryOnly>} />
            <Route path="/kasir/order/new" element={<LaundryOnly><NewOrderPage /></LaundryOnly>} />
            <Route path="/kasir/order/:id" element={<OrderDetailPage />} />
            <Route path="/kasir/pos"       element={<TokoOnly><POSPage /></TokoOnly>} />
            <Route path="/kasir/kost"      element={<KostOnly><KostKasirPage /></KostOnly>} />
          </Route>
        </Route>

        {/* Superadmin */}
        <Route element={<RoleRoute roles={['superadmin']} />}>
          <Route element={<AppShell />}>
            <Route path="/admin/dashboard"      element={<AdminDashboardPage />} />
            <Route path="/admin/tenants"        element={<AdminTenantsPage />} />
            <Route path="/admin/resellers"      element={<AdminResellersPage />} />
            <Route path="/admin/module-types"   element={<AdminModuleTypesPage />} />
          </Route>
        </Route>

        {/* Reseller */}
        <Route element={<RoleRoute roles={['reseller']} />}>
          <Route element={<AppShell />}>
            <Route path="/reseller/dashboard" element={<ResellerDashboardPage />} />
          </Route>
        </Route>

      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
