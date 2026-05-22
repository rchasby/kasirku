import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { formatRupiah, formatRelative } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/constants';
import useAuthStore from '@/store/authStore';
import Spinner from '@/components/ui/Spinner';

function MetricCard({ label, value, sub, accent = 'blue', to }) {
  const accents = {
    blue:   'border-blue-200 bg-blue-50 text-blue-700',
    green:  'border-green-200 bg-green-50 text-green-700',
    orange: 'border-orange-200 bg-orange-50 text-orange-700',
    purple: 'border-purple-200 bg-purple-50 text-purple-700',
    red:    'border-red-200 bg-red-50 text-red-600',
  };
  const inner = (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1.5">{value}</p>
      {sub && (
        <span className={`text-xs font-medium mt-1.5 px-2 py-0.5 rounded-full border inline-block ${accents[accent]}`}>
          {sub}
        </span>
      )}
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
}

function BarChart({ data, label = 'order' }) {
  if (!data?.length) {
    return <p className="text-sm text-gray-400 text-center py-8">Belum ada data 7 hari terakhir</p>;
  }
  const max = Math.max(...data.map(d => d.orders), 1);
  return (
    <div className="flex items-end gap-1.5 h-28 pt-4">
      {data.map((d, i) => {
        const pct   = Math.round((d.orders / max) * 100);
        const day   = new Date(d.date).toLocaleDateString('id-ID', { weekday: 'short' });
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
            {d.orders > 0 && <span className="text-xs text-gray-500 leading-none">{d.orders}</span>}
            <div
              title={`${d.orders} ${label} · ${formatRupiah(d.revenue)}`}
              className="w-full rounded-t bg-brand-500 hover:bg-brand-600 transition-colors"
              style={{ height: `${Math.max(pct, d.orders ? 6 : 0)}%`, minHeight: d.orders ? '4px' : '0' }}
            />
            <span className="text-xs text-gray-400 truncate w-full text-center">{day}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Dashboard untuk usaha jasa (laundry, bengkel, dll) ──────────────────────
function JasaDashboard({ stats, orders }) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Order Hari Ini"       value={stats.orders_today}                accent="blue" />
        <MetricCard label="Pendapatan Hari Ini"  value={formatRupiah(stats.revenue_today)} accent="green" />
        <MetricCard label="Order Aktif"          value={stats.active_orders}
          sub={stats.ready_orders ? `${stats.ready_orders} siap diambil` : undefined}     accent="orange" />
        <MetricCard label="Pendapatan Bulan Ini" value={formatRupiah(stats.revenue_month)}
          sub={`${stats.orders_month} order`}                                             accent="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800">Order 7 Hari Terakhir</h2>
          <BarChart data={stats.daily} label="order" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800 mb-2">Aksi Cepat</h2>
          {[
            { to: '/kasir/order/new', icon: '➕', label: 'Order Baru',      primary: true },
            { to: '/kasir/home',      icon: '📋', label: 'Antrian Kasir' },
            { to: '/owner/orders',    icon: '🗂️',  label: 'Semua Order' },
            { to: '/owner/services',  icon: '🛠️',  label: 'Kelola Layanan' },
          ].map(({ to, icon, label, primary }) => (
            <Link key={to} to={to}
              className={`flex items-center gap-2.5 text-sm px-3 py-2.5 rounded-lg transition-colors mb-0.5
                ${primary ? 'text-brand-700 bg-brand-50 hover:bg-brand-100 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
              <span>{icon}</span>{label}
            </Link>
          ))}
        </div>
      </div>

      <RecentOrdersTable orders={orders} basePath="/owner/orders" label="Order Terbaru" showStatus />
    </>
  );
}

// ── Dashboard untuk toko kelontongan / retail ───────────────────────────────
function TokoDashboard({ stats, orders, lowStock }) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Transaksi Hari Ini"   value={stats.orders_today}                accent="blue" />
        <MetricCard label="Pendapatan Hari Ini"  value={formatRupiah(stats.revenue_today)} accent="green" />
        <MetricCard
          label="Stok Rendah"
          value={stats.low_stock_count}
          sub={stats.low_stock_count > 0 ? 'perlu restock' : 'semua aman'}
          accent={stats.low_stock_count > 0 ? 'red' : 'green'}
          to="/owner/stock"
        />
        <MetricCard label="Pendapatan Bulan Ini" value={formatRupiah(stats.revenue_month)}
          sub={`${stats.orders_month} transaksi`}                                          accent="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800">Transaksi 7 Hari Terakhir</h2>
          <BarChart data={stats.daily} label="transaksi" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800 mb-2">Aksi Cepat</h2>
          {[
            { to: '/kasir/pos',       icon: '🛒', label: 'Buka Kasir POS', primary: true },
            { to: '/owner/products',  icon: '📦', label: 'Kelola Produk' },
            { to: '/owner/stock',     icon: '📋', label: 'Manajemen Stok' },
            { to: '/owner/orders',    icon: '🧾', label: 'Riwayat Transaksi' },
          ].map(({ to, icon, label, primary }) => (
            <Link key={to} to={to}
              className={`flex items-center gap-2.5 text-sm px-3 py-2.5 rounded-lg transition-colors mb-0.5
                ${primary ? 'text-brand-700 bg-brand-50 hover:bg-brand-100 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
              <span>{icon}</span>{label}
            </Link>
          ))}
        </div>
      </div>

      {/* Peringatan stok rendah */}
      {lowStock.length > 0 && (
        <div className="bg-white rounded-xl border border-orange-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm text-orange-700">
              ⚠ Peringatan Stok Rendah ({lowStock.length} produk)
            </h2>
            <Link to="/owner/stock" className="text-xs text-brand-600 hover:underline">
              Lihat semua →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {lowStock.slice(0, 6).map(p => (
              <div key={p.id} className="flex items-center justify-between bg-orange-50 rounded-lg px-3 py-2">
                <span className="text-sm font-medium text-gray-800 truncate">{p.name}</span>
                <span className={`text-xs font-bold ml-2 shrink-0 ${
                  p.stock_qty <= 0 ? 'text-red-600' : 'text-orange-600'
                }`}>
                  {Number(p.stock_qty).toLocaleString('id-ID')} {p.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <RecentOrdersTable orders={orders} basePath="/owner/orders" label="Transaksi Terbaru" showStatus={false} />
    </>
  );
}

// ── Tabel order/transaksi terbaru (shared) ──────────────────────────────────
function RecentOrdersTable({ orders, basePath, label, showStatus }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-sm text-gray-800">{label}</h2>
        <Link to={basePath} className="text-xs text-brand-600 hover:underline">Lihat semua →</Link>
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">Belum ada data</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[400px]">
            <thead>
              <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                <th className="pb-2 font-medium">Nomor</th>
                <th className="pb-2 font-medium">Pelanggan</th>
                {showStatus && <th className="pb-2 font-medium">Status</th>}
                <th className="pb-2 font-medium text-right">Total</th>
                <th className="pb-2 font-medium text-right">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map(o => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="py-2.5">
                    <Link to={`${basePath}/${o.id}`} className="font-medium text-brand-600 hover:underline">
                      {o.order_number}
                    </Link>
                  </td>
                  <td className="py-2.5 text-gray-700">{o.customer_name ?? 'Walk-in'}</td>
                  {showStatus && (
                    <td className="py-2.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                        o.status === 'ready' || o.status === 'done' ? 'bg-green-100 text-green-700' :
                        o.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        'bg-blue-100 text-blue-700'}`}>
                        {ORDER_STATUS_LABEL[o.status] ?? o.status}
                      </span>
                    </td>
                  )}
                  <td className="py-2.5 text-right font-medium">{formatRupiah(o.total_amount)}</td>
                  <td className="py-2.5 text-right text-xs text-gray-400">{formatRelative(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Dashboard untuk kost ────────────────────────────────────────────────────
function KostDashboard({ kostStats }) {
  const { rooms, invoices } = kostStats;
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Kamar Terisi"
          value={`${rooms.occupied} / ${rooms.total}`}
          sub={`${rooms.available} tersedia`}
          accent="blue"
          to="/owner/rooms"
        />
        <MetricCard
          label="Belum Lunas"
          value={parseInt(invoices.unpaid_count)}
          sub={invoices.overdue_count > 0 ? `${invoices.overdue_count} jatuh tempo` : 'semua aman'}
          accent={invoices.overdue_count > 0 ? 'red' : 'green'}
          to="/owner/invoices"
        />
        <MetricCard
          label="Pendapatan Bulan Ini"
          value={formatRupiah(invoices.revenue_this_month)}
          accent="green"
        />
        <MetricCard
          label="Kamar Maintenance"
          value={parseInt(rooms.maintenance)}
          sub={rooms.maintenance > 0 ? 'perlu cek' : 'semua ok'}
          accent={rooms.maintenance > 0 ? 'orange' : 'green'}
          to="/owner/rooms"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 grid grid-cols-3 gap-3">
          {[
            { status: 'available',   label: 'Tersedia',    color: 'text-green-600', bg: 'bg-green-50 border-green-100' },
            { status: 'occupied',    label: 'Terisi',      color: 'text-blue-600',  bg: 'bg-blue-50 border-blue-100' },
            { status: 'maintenance', label: 'Maintenance', color: 'text-yellow-600',bg: 'bg-yellow-50 border-yellow-100' },
          ].map(({ status, label, color, bg }) => (
            <div key={status} className={`rounded-xl border p-4 text-center ${bg}`}>
              <p className={`text-3xl font-bold ${color}`}>{parseInt(rooms[status])}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800 mb-2">Aksi Cepat</h2>
          {[
            { to: '/kasir/kost',      icon: '💰', label: 'Terima Pembayaran', primary: true },
            { to: '/owner/invoices',  icon: '🧾', label: 'Tagihan Sewa' },
            { to: '/owner/residents', icon: '👥', label: 'Penghuni' },
            { to: '/owner/rooms',     icon: '🚪', label: 'Manajemen Kamar' },
          ].map(({ to, icon, label, primary }) => (
            <Link key={to} to={to}
              className={`flex items-center gap-2.5 text-sm px-3 py-2.5 rounded-lg transition-colors mb-0.5
                ${primary ? 'text-brand-700 bg-brand-50 hover:bg-brand-100 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
              <span>{icon}</span>{label}
            </Link>
          ))}
        </div>
      </div>

      {parseInt(invoices.overdue_count) > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <span className="text-red-500 shrink-0">⚠</span>
          <p className="text-sm text-red-700">
            <strong>{invoices.overdue_count} tagihan</strong> sudah melewati jatuh tempo.{' '}
            <Link to="/owner/invoices?status=overdue" className="underline hover:no-underline">Lihat sekarang →</Link>
          </p>
        </div>
      )}
    </>
  );
}

// ── Main ────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const tenant   = useAuthStore(s => s.tenant);
  const isToko   = tenant?.module_type === 'toko';
  const isKost   = tenant?.module_type === 'kost';

  const [stats,     setStats]     = useState(null);
  const [orders,    setOrders]    = useState([]);
  const [lowStock,  setLowStock]  = useState([]);
  const [kostStats, setKostStats] = useState(null);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    const requests = [
      api.get('/tenant/stats'),
    ];
    if (!isKost) requests.push(api.get('/orders', { params: { limit: 6 } }));
    if (isToko)  requests.push(api.get('/products/low-stock'));
    if (isKost)  requests.push(api.get('/kost/stats'));

    Promise.all(requests)
      .then(results => {
        const [s, second, third] = results;
        setStats(s.data.data);
        if (!isKost && second) setOrders(second.data.data);
        if (isToko  && third)  setLowStock(third.data.data);
        if (isKost  && second) setKostStats(second.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isToko, isKost]);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-5 max-w-5xl">
      {isKost && kostStats
        ? <KostDashboard kostStats={kostStats} />
        : isToko && stats
        ? <TokoDashboard stats={stats} orders={orders} lowStock={lowStock} />
        : stats
        ? <JasaDashboard stats={stats} orders={orders} />
        : null
      }
    </div>
  );
}
