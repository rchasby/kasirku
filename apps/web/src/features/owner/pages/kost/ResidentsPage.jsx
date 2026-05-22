import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';
import Input  from '@/components/ui/Input';

function ResidentModal({ resident, rooms, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    room_id:       resident?.room_id       ?? '',
    name:          resident?.name          ?? '',
    phone:         resident?.phone         ?? '',
    id_card:       resident?.id_card       ?? '',
    check_in:      resident?.check_in?.slice(0,10) ?? new Date().toISOString().slice(0,10),
    check_out:     resident?.check_out?.slice(0,10) ?? '',
    monthly_price: resident?.monthly_price ?? '',
    due_day:       resident?.due_day       ?? 1,
    deposit:       resident?.deposit       ?? 0,
    notes:         resident?.notes         ?? '',
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        room_id:       form.room_id || null,
        check_out:     form.check_out || null,
        monthly_price: parseFloat(form.monthly_price) || 0,
        due_day:       parseInt(form.due_day) || 1,
        deposit:       parseFloat(form.deposit) || 0,
      };
      if (resident) await api.put(`/kost/residents/${resident.id}`, payload);
      else           await api.post('/kost/residents', payload);
      toast.success('Penghuni disimpan');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan penghuni');
    } finally { setSaving(false); }
  }

  const availableRooms = rooms.filter(r => r.status === 'available' || r.id === resident?.room_id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="font-bold text-gray-900">{resident ? 'Edit Penghuni' : 'Tambah Penghuni'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={save} className="p-6 space-y-4">
          <Input label="Nama Lengkap *" value={form.name} onChange={set('name')} placeholder="Budi Santoso" required />
          <div className="grid grid-cols-2 gap-3">
            <Input label="No HP" value={form.phone} onChange={set('phone')} placeholder="08xxx" />
            <Input label="No KTP" value={form.id_card} onChange={set('id_card')} placeholder="3271xxx" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kamar</label>
            <select value={form.room_id} onChange={set('room_id')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
              <option value="">— Pilih Kamar —</option>
              {availableRooms.map(r => (
                <option key={r.id} value={r.id}>No. {r.number} — {r.type} — {formatRupiah(r.price_monthly)}/bln</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Tanggal Masuk *" type="date" value={form.check_in} onChange={set('check_in')} required />
            <Input label="Tanggal Keluar" type="date" value={form.check_out} onChange={set('check_out')} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Harga Sewa/Bulan (Rp) *" type="number" min="0" value={form.monthly_price}
              onChange={set('monthly_price')} placeholder="800000" required />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Jatuh Tempo (tgl)</label>
              <select value={form.due_day} onChange={set('due_day')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {Array.from({length:28},(_,i)=>i+1).map(d=><option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <Input label="Deposit (Rp)" type="number" min="0" value={form.deposit}
            onChange={set('deposit')} placeholder="0" />
          <Input label="Catatan" value={form.notes} onChange={set('notes')} placeholder="Opsional" />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
            <Button type="submit" className="flex-1" loading={saving}>Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CheckoutModal({ resident, onClose, onSaved }) {
  const toast = useToast();
  const [checkOut, setCheckOut] = useState(new Date().toISOString().slice(0,10));
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await api.post(`/kost/residents/${resident.id}/checkout`, { check_out: checkOut });
      toast.success('Penghuni sudah checkout');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal checkout');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Checkout Penghuni</h2>
        <p className="text-sm text-gray-600"><strong>{resident.name}</strong> — Kamar {resident.room_number}</p>
        <Input label="Tanggal Keluar" type="date" value={checkOut} onChange={e => setCheckOut(e.target.value)} />
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button className="flex-1" loading={saving} onClick={save}>Konfirmasi Checkout</Button>
        </div>
      </div>
    </div>
  );
}

export default function ResidentsPage() {
  const toast = useToast();
  const [residents, setResidents] = useState([]);
  const [rooms,     setRooms]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [activeFilter, setActiveFilter] = useState('true');
  const [modal,        setModal]        = useState(null);
  const [checkoutTarget, setCheckoutTarget] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [r, ro] = await Promise.all([
        api.get('/kost/residents', { params: { active: activeFilter } }),
        api.get('/kost/rooms'),
      ]);
      setResidents(r.data.data);
      setRooms(ro.data.data);
    } catch { toast.error('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [activeFilter]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex items-center gap-2 flex-wrap">
        {[['true','Aktif'],['false','Sudah Keluar'],['','Semua']].map(([v,l]) => (
          <button key={v} onClick={() => setActiveFilter(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeFilter === v ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>{l}</button>
        ))}
        <div className="ml-auto">
          <Button size="sm" onClick={() => setModal('new')}>+ Tambah Penghuni</Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center text-gray-400 py-12 text-sm">Memuat...</div>
        ) : residents.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <p className="text-3xl mb-3">👥</p>
            <p className="font-medium">Belum ada penghuni</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 text-left">
                  <th className="px-4 py-3 font-medium">Penghuni</th>
                  <th className="px-4 py-3 font-medium">Kamar</th>
                  <th className="px-4 py-3 font-medium">Masuk</th>
                  <th className="px-4 py-3 font-medium">Jatuh Tempo</th>
                  <th className="px-4 py-3 font-medium text-right">Sewa/Bulan</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {residents.map(r => (
                  <tr key={r.id} className={!r.is_active ? 'opacity-50' : ''}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{r.name}</p>
                      {r.phone && <p className="text-xs text-gray-400">{r.phone}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {r.room_number
                        ? <span className="font-medium">No. {r.room_number}</span>
                        : <span className="text-gray-400 text-xs">—</span>}
                      {r.room_type && <p className="text-xs text-gray-400">{r.room_type}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {r.check_in ? formatDate(r.check_in) : '—'}
                      {r.check_out && <p className="text-red-500">Keluar: {formatDate(r.check_out)}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">Tgl {r.due_day}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">{formatRupiah(r.monthly_price)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setModal(r)} className="text-xs text-brand-600 hover:underline">Edit</button>
                        {r.is_active && (
                          <button onClick={() => setCheckoutTarget(r)} className="text-xs text-red-500 hover:underline">Checkout</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <ResidentModal
          resident={modal === 'new' ? null : modal}
          rooms={rooms}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchAll(); }}
        />
      )}
      {checkoutTarget && (
        <CheckoutModal
          resident={checkoutTarget}
          onClose={() => setCheckoutTarget(null)}
          onSaved={() => { setCheckoutTarget(null); fetchAll(); }}
        />
      )}
    </div>
  );
}
