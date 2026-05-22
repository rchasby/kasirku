import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatDate } from '@/lib/format';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';
import { useToast } from '@/hooks/useToast';

const STATUS_COLORS = {
  active:    'bg-green-100 text-green-700 border-green-200',
  trial:     'bg-blue-100 text-blue-700 border-blue-200',
  suspended: 'bg-red-100 text-red-700 border-red-200',
  expired:   'bg-gray-100 text-gray-500 border-gray-200',
};
const STATUS_LABEL = { active: 'Aktif', trial: 'Trial', suspended: 'Suspended', expired: 'Expired' };
const TIER_LABEL   = { basic: 'Basic', pro: 'Pro', business: 'Business' };

function TenantDetailModal({ tenant, onClose, onUpdated }) {
  const toast = useToast();
  const [status,     setStatus]     = useState(tenant.status);
  const [tier,       setTier]       = useState(tenant.tier);
  const [moduleType, setModuleType] = useState(tenant.module_type);
  const [moduleTypes, setModuleTypes] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/module-types/admin')
      .then(r => setModuleTypes(r.data.data.filter(m => m.is_active)))
      .catch(() => {});
  }, []);

  async function save() {
    setSaving(true);
    try {
      await api.patch(`/admin/tenants/${tenant.id}`, { status, tier, module_type: moduleType });
      toast.success('Tenant diperbarui');
      onUpdated();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Detail Tenant</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <p className="font-semibold text-gray-900">{tenant.name}</p>
            <p className="text-sm text-gray-500">{tenant.slug} · {tenant.module_type}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-xs text-gray-400">Owner</p><p className="font-medium">{tenant.owner_name ?? '—'}</p></div>
            <div><p className="text-xs text-gray-400">HP Owner</p><p className="font-medium">{tenant.owner_phone ?? '—'}</p></div>
            <div><p className="text-xs text-gray-400">Total Order</p><p className="font-medium">{tenant.total_orders}</p></div>
            <div><p className="text-xs text-gray-400">Karyawan</p><p className="font-medium">{tenant.user_count}</p></div>
            <div><p className="text-xs text-gray-400">Bergabung</p><p className="font-medium">{formatDate(tenant.created_at)}</p></div>
            <div><p className="text-xs text-gray-400">Trial Ends</p><p className="font-medium">{tenant.trial_ends_at ? formatDate(tenant.trial_ends_at) : '—'}</p></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">Tier</label>
              <select value={tier} onChange={e => setTier(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {Object.entries(TIER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Jenis Usaha</label>
            <select value={moduleType} onChange={e => setModuleType(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
              {moduleTypes.map(m => (
                <option key={m.slug} value={m.slug}>{m.icon} {m.label}</option>
              ))}
            </select>
            {moduleType !== tenant.module_type && (
              <p className="text-xs text-amber-600 mt-1">
                ⚠ Mengubah jenis usaha akan mengubah tampilan & fitur yang tersedia untuk tenant ini.
              </p>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
            <Button className="flex-1" loading={saving} onClick={save}>Simpan</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateTenantModal({ onClose, onSaved }) {
  const toast = useToast();
  const [moduleTypes, setModuleTypes] = useState([]);
  const [form, setForm] = useState({
    name: '', module_type: '', tier: 'basic',
    owner_name: '', owner_phone: '', password: '', trial_days: 14,
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    api.get('/module-types/admin')
      .then(r => {
        const active = r.data.data.filter(m => m.is_active);
        setModuleTypes(active);
        if (active.length) setForm(f => ({ ...f, module_type: active[0].slug }));
      })
      .catch(() => {
        // fallback
        const fb = [
          { slug: 'laundry', label: 'Laundry' },
          { slug: 'bengkel', label: 'Bengkel Motor' },
          { slug: 'salon',   label: 'Salon / Barbershop' },
          { slug: 'kafe',    label: 'Kafe / Warung Makan' },
        ];
        setModuleTypes(fb);
        setForm(f => ({ ...f, module_type: 'laundry' }));
      });
  }, []);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/tenants', form);
      toast.success('Tenant berhasil dibuat');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal membuat tenant');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">Buat Tenant Baru</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          <Input label="Nama Usaha" required value={form.name} onChange={set('name')} placeholder="Laundry Bersih" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">Jenis Usaha</label>
              <select value={form.module_type} onChange={set('module_type')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {moduleTypes.map(m => (
                  <option key={m.slug} value={m.slug}>{m.icon ? `${m.icon} ` : ''}{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">Tier</label>
              <select value={form.tier} onChange={set('tier')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                <option value="basic">Basic</option>
                <option value="pro">Pro</option>
                <option value="business">Business</option>
              </select>
            </div>
          </div>
          <Input label="Nama Owner" required value={form.owner_name} onChange={set('owner_name')} placeholder="Budi Santoso" />
          <Input label="HP Owner" required value={form.owner_phone} onChange={set('owner_phone')} placeholder="08xxx" />
          <Input label="Password" required type="password" value={form.password} onChange={set('password')} placeholder="Min. 8 karakter" />
          <Input label="Trial (hari)" type="number" value={form.trial_days} onChange={set('trial_days')} />
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
            <Button type="submit" loading={saving} className="flex-1">Buat Tenant</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminTenantsPage() {
  const [tenants, setTenants]   = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [search, setSearch]     = useState('');
  const [statusFilter, setStatus] = useState('');
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const PAGE_SIZE = 20;

  const fetchTenants = useCallback(async (p = 1, q = search, s = statusFilter) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/tenants', {
        params: { search: q || undefined, status: s || undefined, page: p, limit: PAGE_SIZE },
      });
      setTenants(res.data.data);
      setTotal(res.data.meta.total);
      setPage(p);
    } catch {
    } finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { fetchTenants(1); }, []);

  function handleSearch(e) { e.preventDefault(); fetchTenants(1, search, statusFilter); }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4 max-w-6xl">

      <div className="flex items-center justify-between flex-wrap gap-3">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-0">
          <Input placeholder="Cari nama atau slug..." value={search} onChange={e => setSearch(e.target.value)} wrapperClassName="flex-1" />
          <select value={statusFilter} onChange={e => { setStatus(e.target.value); fetchTenants(1, search, e.target.value); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none">
            <option value="">Semua Status</option>
            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Button type="submit" variant="outline">Cari</Button>
        </form>
        <Button onClick={() => setShowCreate(true)}>+ Buat Tenant</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-100">
          <p className="text-sm text-gray-500">{total} tenant</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : tenants.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">Tidak ada tenant</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                  <th className="px-4 py-2 font-medium">Nama</th>
                  <th className="py-2 font-medium">Tipe</th>
                  <th className="py-2 font-medium">Owner</th>
                  <th className="py-2 font-medium text-center">Status</th>
                  <th className="py-2 font-medium text-center">Tier</th>
                  <th className="py-2 font-medium text-right">Order</th>
                  <th className="py-2 font-medium text-right pr-4">Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {tenants.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(t)}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{t.name}</p>
                      <p className="text-xs text-gray-400">{t.slug}</p>
                    </td>
                    <td className="py-3 text-gray-600 capitalize">{t.module_type}</td>
                    <td className="py-3 text-gray-700">{t.owner_name ?? '—'}</td>
                    <td className="py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[t.status] ?? ''}`}>
                        {STATUS_LABEL[t.status] ?? t.status}
                      </span>
                    </td>
                    <td className="py-3 text-center text-xs text-gray-500">{TIER_LABEL[t.tier] ?? t.tier}</td>
                    <td className="py-3 text-right text-gray-700">{t.total_orders}</td>
                    <td className="py-3 text-right text-xs text-gray-400 pr-4">{formatDate(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Hal. {page} / {totalPages}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => fetchTenants(page - 1)}>← Prev</Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => fetchTenants(page + 1)}>Next →</Button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <TenantDetailModal
          tenant={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => { setSelected(null); fetchTenants(page); }}
        />
      )}

      {showCreate && (
        <CreateTenantModal
          onClose={() => setShowCreate(false)}
          onSaved={() => { setShowCreate(false); fetchTenants(1); }}
        />
      )}
    </div>
  );
}
