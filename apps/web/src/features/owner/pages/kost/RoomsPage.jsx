import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';
import Input  from '@/components/ui/Input';

const STATUS_LABEL = { available: 'Tersedia', occupied: 'Terisi', maintenance: 'Maintenance' };
const STATUS_COLOR = {
  available:   'bg-green-100 text-green-700',
  occupied:    'bg-blue-100 text-blue-700',
  maintenance: 'bg-yellow-100 text-yellow-700',
};

function RoomModal({ room, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    number:        room?.number        ?? '',
    type:          room?.type          ?? 'Standar',
    floor:         room?.floor         ?? '',
    price_monthly: room?.price_monthly ?? '',
    facilities:    room?.facilities    ?? '',
    status:        room?.status        ?? 'available',
    notes:         room?.notes         ?? '',
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const TYPES = ['Standar', 'AC', 'Non-AC', 'Deluxe', 'VIP'];

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price_monthly: parseFloat(form.price_monthly) || 0,
                        floor: form.floor ? parseInt(form.floor) : null };
      if (room) await api.put(`/kost/rooms/${room.id}`, payload);
      else       await api.post('/kost/rooms', payload);
      toast.success('Kamar disimpan');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan kamar');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">{room ? 'Edit Kamar' : 'Tambah Kamar'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <form onSubmit={save} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="No. Kamar *" value={form.number} onChange={set('number')} placeholder="101" required />
            <Input label="Lantai" type="number" min="1" value={form.floor} onChange={set('floor')} placeholder="1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipe</label>
              <select value={form.type} onChange={set('type')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={form.status} onChange={set('status')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {Object.entries(STATUS_LABEL).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <Input label="Harga Sewa/Bulan (Rp) *" type="number" min="0" value={form.price_monthly}
            onChange={set('price_monthly')} placeholder="800000" required />
          <Input label="Fasilitas" value={form.facilities} onChange={set('facilities')}
            placeholder="AC, kamar mandi dalam, WiFi, ..." />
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

export default function RoomsPage() {
  const toast = useToast();
  const [rooms,   setRooms]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null); // null | 'new' | room obj
  const [statusFilter, setStatusFilter] = useState('');

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/kost/rooms', { params: { status: statusFilter || undefined } });
      setRooms(res.data.data);
    } catch { toast.error('Gagal memuat kamar'); }
    finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  async function deleteRoom(room) {
    if (!window.confirm(`Hapus kamar ${room.number}?`)) return;
    try {
      await api.delete(`/kost/rooms/${room.id}`);
      toast.success('Kamar dihapus');
      fetchRooms();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menghapus');
    }
  }

  const counts = {
    available:   rooms.filter(r => r.status === 'available').length,
    occupied:    rooms.filter(r => r.status === 'occupied').length,
    maintenance: rooms.filter(r => r.status === 'maintenance').length,
  };

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        {[['available','Tersedia','text-green-600'],['occupied','Terisi','text-blue-600'],['maintenance','Maintenance','text-yellow-600']].map(([s,l,c]) => (
          <div key={s} className="bg-white rounded-xl border border-gray-200 px-4 py-3 text-center">
            <p className={`text-2xl font-bold ${c}`}>{counts[s]}</p>
            <p className="text-xs text-gray-500 mt-0.5">{l}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        {[['','Semua'],['available','Tersedia'],['occupied','Terisi'],['maintenance','Maintenance']].map(([v,l]) => (
          <button key={v} onClick={() => setStatusFilter(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              statusFilter === v ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>{l}</button>
        ))}
        <div className="ml-auto">
          <Button size="sm" onClick={() => setModal('new')}>+ Tambah Kamar</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center text-gray-400 py-12 text-sm">Memuat...</div>
        ) : rooms.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <p className="text-3xl mb-3">🚪</p>
            <p className="font-medium">Belum ada kamar</p>
            <p className="text-sm mt-1">Klik <strong>+ Tambah Kamar</strong> untuk mulai</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-xs text-gray-500 text-left">
                <th className="px-4 py-3 font-medium">Kamar</th>
                <th className="px-4 py-3 font-medium">Tipe</th>
                <th className="px-4 py-3 font-medium">Fasilitas</th>
                <th className="px-4 py-3 font-medium text-right">Harga/Bulan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rooms.map(r => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900">No. {r.number}</p>
                    {r.floor && <p className="text-xs text-gray-400">Lantai {r.floor}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.type}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs max-w-[200px] truncate">{r.facilities || '—'}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{formatRupiah(r.price_monthly)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[r.status]}`}>
                      {STATUS_LABEL[r.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setModal(r)} className="text-xs text-brand-600 hover:underline">Edit</button>
                      <button onClick={() => deleteRoom(r)} className="text-xs text-red-500 hover:underline">Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <RoomModal
          room={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); fetchRooms(); }}
        />
      )}
    </div>
  );
}
