import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/format';
import Spinner from '@/components/ui/Spinner';

const STATUS_COLORS = {
  active:    'bg-green-100 text-green-700',
  trial:     'bg-blue-100 text-blue-700',
  suspended: 'bg-red-100 text-red-700',
  expired:   'bg-gray-100 text-gray-500',
};
const STATUS_LABEL = { active: 'Aktif', trial: 'Trial', suspended: 'Suspended', expired: 'Expired' };

function TabBtn({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
        active ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
      }`}
    >
      {label}
    </button>
  );
}

export default function ResellerDashboardPage() {
  const [tab, setTab]           = useState('overview');
  const [profile, setProfile]   = useState(null);
  const [clients, setClients]   = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/reseller/me'),
      api.get('/reseller/clients'),
      api.get('/reseller/commissions'),
    ]).then(([p, c, cm]) => {
      setProfile(p.data.data);
      setClients(c.data.data);
      setCommissions(cm.data.data);
    }).catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
  if (!profile) return <p className="text-sm text-gray-400 text-center py-12">Gagal memuat data</p>;

  const { stats } = profile;

  return (
    <div className="space-y-4 max-w-4xl">

      {/* Profile header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-bold text-lg text-gray-900">{profile.name}</p>
            <p className="text-sm text-gray-500">{profile.phone} · {profile.city ?? '—'}</p>
            <span className={`mt-1 inline-block text-xs px-2 py-0.5 rounded-full capitalize font-medium bg-yellow-100 text-yellow-700`}>
              Level: {profile.level}
            </span>
          </div>
          <div className="text-right text-sm">
            <p className="text-xs text-gray-400">Komisi rate</p>
            <p className="text-xl font-bold text-brand-600">{profile.commission_rate}%</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-gray-900">{stats?.client_count ?? 0}</p>
            <p className="text-xs text-gray-500">Klien</p>
          </div>
          <div className="bg-yellow-50 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-yellow-700">{formatRupiah(stats?.pending_commission ?? 0)}</p>
            <p className="text-xs text-gray-500">Komisi Pending</p>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-green-700">{formatRupiah(stats?.paid_commission ?? 0)}</p>
            <p className="text-xs text-gray-500">Komisi Dibayar</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <TabBtn label="Klien Saya" active={tab === 'clients'}     onClick={() => setTab('clients')} />
        <TabBtn label="Komisi"     active={tab === 'commissions'} onClick={() => setTab('commissions')} />
      </div>

      {/* Clients */}
      {tab === 'clients' && (
        <div className="bg-white rounded-xl border border-gray-200">
          {clients.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-12">Belum ada klien</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[500px]">
                <thead>
                  <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                    <th className="px-4 py-2 font-medium">Nama Usaha</th>
                    <th className="py-2 font-medium">Owner</th>
                    <th className="py-2 font-medium text-center">Status</th>
                    <th className="py-2 font-medium text-right">Order</th>
                    <th className="py-2 font-medium text-right pr-4">Bergabung</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {clients.map(c => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{c.name}</p>
                        <p className="text-xs text-gray-400 capitalize">{c.module_type} · {c.city ?? '—'}</p>
                      </td>
                      <td className="py-3 text-gray-700">{c.owner_name ?? '—'}</td>
                      <td className="py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[c.status] ?? ''}`}>
                          {STATUS_LABEL[c.status] ?? c.status}
                        </span>
                      </td>
                      <td className="py-3 text-right text-gray-700">{c.total_orders}</td>
                      <td className="py-3 text-right text-xs text-gray-400 pr-4">{formatDate(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Commissions */}
      {tab === 'commissions' && (
        <div className="bg-white rounded-xl border border-gray-200">
          {commissions.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-12">Belum ada komisi</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[500px]">
                <thead>
                  <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                    <th className="px-4 py-2 font-medium">Tenant</th>
                    <th className="py-2 font-medium">Invoice</th>
                    <th className="py-2 font-medium text-right">Komisi</th>
                    <th className="py-2 font-medium text-center">Status</th>
                    <th className="py-2 font-medium text-right pr-4">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {commissions.map(c => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{c.tenant_name}</td>
                      <td className="py-3 text-gray-500 text-xs">{c.invoice_number}</td>
                      <td className="py-3 text-right font-semibold text-gray-900">{formatRupiah(c.amount)}</td>
                      <td className="py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          c.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {c.status === 'paid' ? 'Dibayar' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 text-right text-xs text-gray-400 pr-4">{formatDate(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
