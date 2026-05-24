import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/format';
import Spinner from '@/components/ui/Spinner';

function StatCard({ label, value, sub, color = 'gray' }) {
  const colors = {
    blue:   'bg-blue-50 border-blue-200 text-blue-700',
    green:  'bg-green-50 border-green-200 text-green-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    red:    'bg-red-50 border-red-200 text-red-700',
    gray:   'bg-gray-50 border-gray-200 text-gray-700',
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs opacity-60 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then(r => setStats(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
  if (!stats)  return <p className="text-sm text-gray-400 text-center py-12">Gagal memuat data</p>;

  const { tenants, revenue } = stats;

  return (
    <div className="space-y-6 max-w-5xl">

      {/* Revenue */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="MRR" value={formatRupiah(revenue.mrr)} sub="bulan ini" color="green" />
        <StatCard label="Total Revenue" value={formatRupiah(revenue.total)} color="blue" />
        <StatCard label="Invoice Unpaid" value={revenue.unpaid_invoices} sub="belum dibayar" color="yellow" />
      </div>

      {/* Banner tenant baru hari ini */}
      {tenants.new_today > 0 && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          <span className="text-2xl">🎉</span>
          <div>
            <p className="font-semibold text-green-800 text-sm">
              {tenants.new_today} tenant baru hari ini!
            </p>
            <p className="text-xs text-green-600">Total bulan ini: {tenants.new_this_month} tenant</p>
          </div>
          <a href="/admin/tenants" className="ml-auto text-xs font-medium text-green-700 underline">Lihat →</a>
        </div>
      )}

      {/* Tenant counts */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="Total Tenant" value={tenants.total} color="blue" />
        <StatCard label="Aktif" value={tenants.active} color="green" />
        <StatCard label="Trial" value={tenants.trial} color="yellow" />
        <StatCard label="Suspended" value={tenants.suspended} color="red" />
        <StatCard label="Expired" value={tenants.expired} color="gray" />
      </div>

      {/* Quick links */}
      <div className="flex gap-3 flex-wrap">
        <Link to="/admin/tenants"
          className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors">
          Kelola Semua Tenant
        </Link>
        <Link to="/admin/resellers"
          className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
          Kelola Reseller
        </Link>
      </div>

      {/* Signup trend */}
      {stats.signups_daily?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800 mb-3">Pendaftaran 30 Hari Terakhir</h2>
          <div className="flex items-end gap-1 h-24">
            {stats.signups_daily.map((d, i) => {
              const max = Math.max(...stats.signups_daily.map(x => x.count), 1);
              const pct = Math.round((d.count / max) * 100);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-0.5 min-w-0">
                  <div
                    className="w-full rounded-t bg-brand-500"
                    title={`${formatDate(d.date)}: ${d.count} signup`}
                    style={{ height: `${Math.max(pct, d.count ? 8 : 0)}%` }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
