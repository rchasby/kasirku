import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import useAuthStore from '@/store/authStore';
import Spinner from '@/components/ui/Spinner';
import Button  from '@/components/ui/Button';

const PERIODS = [
  { value: 'today',      label: 'Hari Ini' },
  { value: 'week',       label: '7 Hari' },
  { value: 'month',      label: 'Bulan Ini' },
  { value: 'last_month', label: 'Bulan Lalu' },
];

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1.5">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function BarChart({ data, valueKey, labelFn }) {
  if (!data?.length) return <p className="text-sm text-gray-400 text-center py-8">Belum ada data</p>;
  const max = Math.max(...data.map(d => d[valueKey]), 1);
  return (
    <div className="flex items-end gap-1 h-32 pt-4">
      {data.map((d, i) => {
        const pct = Math.round((d[valueKey] / max) * 100);
        const val = d[valueKey];
        const display = valueKey === 'revenue'
          ? (val >= 1000000 ? `${(val/1000000).toFixed(1)}jt` : val >= 1000 ? `${Math.round(val/1000)}k` : val)
          : val;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
            {val > 0 && <span className="text-xs text-gray-500 leading-none truncate w-full text-center">{display}</span>}
            <div
              title={valueKey === 'revenue' ? formatRupiah(val) : String(val)}
              className="w-full rounded-t bg-brand-500 hover:bg-brand-600 transition-colors"
              style={{ height: `${Math.max(pct, val ? 4 : 0)}%`, minHeight: val ? '4px' : '0' }}
            />
            <span className="text-xs text-gray-400 truncate w-full text-center leading-tight">{labelFn(d)}</span>
          </div>
        );
      })}
    </div>
  );
}

const dateLabel = d => new Date(d.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

// ── Tabel Produk Terlaris (toko) ─────────────────────────────────────────────
function ProductsTable({ items, totalRevenue }) {
  if (!items.length) return (
    <p className="text-sm text-gray-400 text-center py-6">Belum ada data periode ini</p>
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[480px]">
        <thead>
          <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
            <th className="pb-2 font-medium">Produk</th>
            <th className="pb-2 font-medium text-right">Terjual</th>
            <th className="pb-2 font-medium text-right">Transaksi</th>
            <th className="pb-2 font-medium text-right">Pendapatan</th>
            <th className="pb-2 font-medium text-right w-28">%</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {items.map((p, i) => {
            const pct = totalRevenue ? Math.round((p.total_revenue / totalRevenue) * 100) : 0;
            return (
              <tr key={i}>
                <td className="py-2.5">
                  <p className="font-medium text-gray-800">{p.product_name}</p>
                  {p.unit && <p className="text-xs text-gray-400">{p.unit}</p>}
                </td>
                <td className="py-2.5 text-right text-gray-600">
                  {Number(p.total_qty).toLocaleString('id-ID')}
                </td>
                <td className="py-2.5 text-right text-gray-600">{p.order_count}</td>
                <td className="py-2.5 text-right font-medium">{formatRupiah(p.total_revenue)}</td>
                <td className="py-2.5 text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[4rem]">
                      <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-gray-500 w-7 text-right">{pct}%</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Tabel Layanan Terlaris (jasa) ────────────────────────────────────────────
function ServicesTable({ items, totalRevenue }) {
  if (!items.length) return (
    <p className="text-sm text-gray-400 text-center py-6">Belum ada data periode ini</p>
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[400px]">
        <thead>
          <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
            <th className="pb-2 font-medium">Layanan</th>
            <th className="pb-2 font-medium text-right">Order</th>
            <th className="pb-2 font-medium text-right">Total Qty</th>
            <th className="pb-2 font-medium text-right">Pendapatan</th>
            <th className="pb-2 font-medium text-right w-28">%</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {items.map((s, i) => {
            const pct = totalRevenue ? Math.round((s.total_revenue / totalRevenue) * 100) : 0;
            return (
              <tr key={i}>
                <td className="py-2.5 font-medium text-gray-800">{s.service_name}</td>
                <td className="py-2.5 text-right text-gray-600">{s.order_count}</td>
                <td className="py-2.5 text-right text-gray-600">{Number(s.total_qty).toFixed(1)}</td>
                <td className="py-2.5 text-right font-medium">{formatRupiah(s.total_revenue)}</td>
                <td className="py-2.5 text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[4rem]">
                      <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-gray-500 w-7 text-right">{pct}%</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function ReportsPage() {
  const tenant = useAuthStore(s => s.tenant);
  const isToko = tenant?.module_type === 'toko';

  const [period, setPeriod]       = useState('month');
  const [summary, setSummary]     = useState(null);
  const [items, setItems]         = useState([]);
  const [daily, setDaily]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const res = await api.get('/reports/export', {
        params: { period },
        responseType: 'blob',
      });
      const url  = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href  = url;
      link.download = res.headers['content-disposition']?.split('filename="')[1]?.replace('"', '')
        ?? `laporan_${period}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
    } finally { setExporting(false); }
  }

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const itemsEndpoint = isToko ? '/reports/products' : '/reports/services';
      const [s, it, d] = await Promise.all([
        api.get('/reports/summary',  { params: { period } }),
        api.get(itemsEndpoint,       { params: { period } }),
        api.get('/reports/daily',    { params: { period } }),
      ]);
      setSummary(s.data.data);
      setItems(it.data.data);
      setDaily(d.data.data);
    } catch {
    } finally { setLoading(false); }
  }, [period, isToko]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return (
    <div className="space-y-5 max-w-5xl">

      {/* Period selector */}
      <div className="flex items-center gap-2 flex-wrap justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          {PERIODS.map(p => (
            <button key={p.value} onClick={() => setPeriod(p.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                period === p.value
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {p.label}
            </button>
          ))}
          {loading && <Spinner />}
        </div>
        <Button variant="secondary" size="sm" loading={exporting} onClick={handleExport}>
          Export Excel
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={isToko ? 'Total Transaksi' : 'Total Order'}
          value={summary?.total_orders ?? '—'}
          sub={`${summary?.cancelled_orders ?? 0} dibatalkan`}
        />
        <StatCard
          label="Total Pendapatan"
          value={formatRupiah(summary?.total_revenue ?? 0)}
          sub={`rata-rata ${formatRupiah(summary?.avg_order_value ?? 0)}`}
        />
        <StatCard
          label={isToko ? 'Transaksi Lunas' : 'Order Lunas'}
          value={summary?.paid_orders ?? '—'}
        />
        <StatCard label="Pelanggan Unik" value={summary?.unique_customers ?? '—'} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800">Tren Pendapatan Harian</h2>
          <BarChart data={daily} valueKey="revenue" labelFn={dateLabel} />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800">
            {isToko ? 'Jumlah Transaksi Harian' : 'Jumlah Order Harian'}
          </h2>
          <BarChart data={daily} valueKey="orders" labelFn={dateLabel} />
        </div>
      </div>

      {/* Items breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h2 className="font-semibold text-sm text-gray-800 mb-3">
          {isToko ? 'Produk Terlaris' : 'Layanan Terlaris'}
        </h2>
        {isToko
          ? <ProductsTable items={items} totalRevenue={summary?.total_revenue ?? 0} />
          : <ServicesTable items={items} totalRevenue={summary?.total_revenue ?? 0} />
        }
      </div>

    </div>
  );
}
