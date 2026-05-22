import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/lib/format';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';

const schema = z.object({
  name:     z.string().min(2, 'Nama minimal 2 karakter'),
  phone:    z.string().regex(/^08\d{8,12}$/, 'Format: 08xxx, 10–14 digit'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

function AddStaffModal({ onClose, onSaved }) {
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data) {
    try {
      await api.post('/tenant/staff', { ...data, role: 'kasir' });
      toast.success('Karyawan berhasil ditambahkan');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menambahkan karyawan');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Tambah Kasir</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-3">
          <Input label="Nama" required placeholder="Nama kasir"
            error={errors.name?.message} {...register('name')} />
          <Input label="No HP" required placeholder="08xxx"
            error={errors.phone?.message} {...register('phone')} />
          <Input label="Password" required type="password" placeholder="Min. 6 karakter"
            error={errors.password?.message} {...register('password')} />
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
            <Button type="submit" loading={isSubmitting} className="flex-1">Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function StaffPage() {
  const toast = useToast();
  const [staff, setStaff]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [toggling, setToggling]   = useState(null);

  async function fetchStaff() {
    try {
      const res = await api.get('/tenant/staff');
      setStaff(res.data.data);
    } catch {
    } finally { setLoading(false); }
  }

  useEffect(() => { fetchStaff(); }, []);

  async function toggleActive(member) {
    setToggling(member.id);
    try {
      await api.patch(`/tenant/staff/${member.id}`, { is_active: !member.is_active });
      toast.success(member.is_active ? 'Karyawan dinonaktifkan' : 'Karyawan diaktifkan');
      fetchStaff();
    } catch {
      toast.error('Gagal mengubah status');
    } finally { setToggling(null); }
  }

  if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;

  const owners = staff.filter(s => s.role === 'owner');
  const kasirs = staff.filter(s => s.role === 'kasir');

  return (
    <div className="space-y-4 max-w-2xl">

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{kasirs.length} kasir terdaftar</p>
        <Button onClick={() => setShowModal(true)}>+ Tambah Kasir</Button>
      </div>

      {/* Owners */}
      {owners.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Pemilik</h2>
          </div>
          {owners.map(m => (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold text-sm shrink-0">
                {m.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900 truncate">{m.name}</p>
                <p className="text-xs text-gray-500">{m.phone}</p>
              </div>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                Owner
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Kasirs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Kasir / Karyawan</h2>
        </div>

        {kasirs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <p className="text-2xl">👤</p>
            <p className="text-sm text-gray-500">Belum ada kasir</p>
            <Button size="sm" variant="outline" onClick={() => setShowModal(true)}>Tambah sekarang</Button>
          </div>
        ) : (
          kasirs.map(m => (
            <div key={m.id} className={`flex items-center gap-3 px-4 py-3.5 border-b border-gray-50 last:border-0 ${!m.is_active ? 'opacity-50' : ''}`}>
              <div className="w-9 h-9 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-semibold text-sm shrink-0">
                {m.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900 truncate">{m.name}</p>
                <p className="text-xs text-gray-500">
                  {m.phone}
                  {m.last_login_at && <> · Login {formatDate(m.last_login_at)}</>}
                </p>
              </div>
              <button
                onClick={() => toggleActive(m)}
                disabled={toggling === m.id}
                className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${
                  m.is_active
                    ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                    : 'border-gray-200 bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
                {toggling === m.id ? '...' : m.is_active ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <AddStaffModal
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchStaff(); }}
        />
      )}
    </div>
  );
}
