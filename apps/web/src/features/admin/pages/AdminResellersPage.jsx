import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { formatDate } from '@/lib/format';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Spinner from '@/components/ui/Spinner';
import { useToast } from '@/hooks/useToast';

function CreateResellerModal({ onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: '', phone: '', password: '',
    level: 'pemula', commission_rate: 20, city: '', bank_name: '', bank_account: '',
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/resellers', form);
      toast.success('Reseller berhasil ditambahkan');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menambahkan reseller');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">Tambah Reseller</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          <Input label="Nama" required value={form.name} onChange={set('name')} placeholder="Nama reseller" />
          <Input label="No HP / Login" required value={form.phone} onChange={set('phone')} placeholder="08xxx" />
          <Input label="Password" required type="password" value={form.password} onChange={set('password')} placeholder="Min. 6 karakter" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 block mb-1">Level</label>
              <select value={form.level} onChange={set('level')}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {['pemula', 'silver', 'gold', 'master'].map(l => <option key={l} value={l} className="capitalize">{l}</option>)}
              </select>
            </div>
            <Input label="Komisi (%)" type="number" value={form.commission_rate} onChange={set('commission_rate')} />
          </div>
          <Input label="Kota" value={form.city} onChange={set('city')} placeholder="Surabaya" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nama Bank" value={form.bank_name} onChange={set('bank_name')} placeholder="BCA" />
            <Input label="No Rekening" value={form.bank_account} onChange={set('bank_account')} placeholder="1234567890" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
            <Button type="submit" loading={saving} className="flex-1">Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

const LEVEL_COLORS = {
  pemula: 'bg-gray-100 text-gray-600',
  silver: 'bg-blue-100 text-blue-700',
  gold:   'bg-yellow-100 text-yellow-700',
  master: 'bg-purple-100 text-purple-700',
};

export default function AdminResellersPage() {
  const [resellers, setResellers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  async function fetchResellers() {
    setLoading(true);
    try {
      const res = await api.get('/admin/resellers');
      setResellers(res.data.data);
    } catch {
    } finally { setLoading(false); }
  }

  useEffect(() => { fetchResellers(); }, []);

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{resellers.length} reseller</p>
        <Button onClick={() => setShowCreate(true)}>+ Tambah Reseller</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : resellers.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">Belum ada reseller</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                  <th className="px-4 py-2 font-medium">Nama</th>
                  <th className="py-2 font-medium">Kota</th>
                  <th className="py-2 font-medium text-center">Level</th>
                  <th className="py-2 font-medium text-right">Klien</th>
                  <th className="py-2 font-medium text-right">Komisi Pending</th>
                  <th className="py-2 font-medium text-right pr-4">Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {resellers.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{r.name}</p>
                      <p className="text-xs text-gray-400">{r.phone}</p>
                    </td>
                    <td className="py-3 text-gray-600">{r.city ?? '—'}</td>
                    <td className="py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full capitalize font-medium ${LEVEL_COLORS[r.level] ?? ''}`}>
                        {r.level}
                      </span>
                    </td>
                    <td className="py-3 text-right text-gray-700">{r.client_count}</td>
                    <td className="py-3 text-right font-medium text-gray-900">
                      {Number(r.pending_commission) > 0 ? `Rp ${Number(r.pending_commission).toLocaleString('id-ID')}` : '—'}
                    </td>
                    <td className="py-3 text-right text-xs text-gray-400 pr-4">{formatDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateResellerModal
          onClose={() => setShowCreate(false)}
          onSaved={() => { setShowCreate(false); fetchResellers(); }}
        />
      )}
    </div>
  );
}
