import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { serviceSchema } from '@/lib/validators';
import { formatRupiah } from '@/lib/format';
import { PRICING_TYPE_LABEL } from '@/lib/constants';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';

const PRICING_OPTIONS = Object.entries(PRICING_TYPE_LABEL).map(([value, label]) => ({ value, label }));

function ServiceModal({ service, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = !!service;

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: isEdit ? {
      name:             service.name,
      pricing_type:     service.pricing_type,
      base_price:       service.base_price,
      unit_label:       service.unit_label ?? '',
      duration_minutes: service.duration_minutes ? Math.round(service.duration_minutes / 1440) : '',
      description:      service.description ?? '',
    } : { pricing_type: 'per_kg' },
  });

  const pricingType = watch('pricing_type');
  const showUnit    = pricingType !== 'flat';

  async function onSubmit(data) {
    try {
      const payload = {
        ...data,
        base_price:       Number(data.base_price),
        duration_minutes: data.duration_minutes ? Math.round(Number(data.duration_minutes) * 1440) : null,
        unit_label:       showUnit ? (data.unit_label || null) : null,
      };
      if (isEdit) {
        await api.put(`/services/${service.id}`, payload);
        toast.success('Layanan diperbarui');
      } else {
        await api.post('/services', payload);
        toast.success('Layanan ditambahkan');
      }
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan layanan');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{isEdit ? 'Edit Layanan' : 'Tambah Layanan'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-3">
          <Input label="Nama Layanan" required placeholder="cth. Cuci Kiloan"
            error={errors.name?.message} {...register('name')} />

          <Select label="Tipe Harga" required options={PRICING_OPTIONS}
            error={errors.pricing_type?.message} {...register('pricing_type')} />

          <div className="grid grid-cols-2 gap-3">
            <Input label="Harga (Rp)" required type="number" min="0" placeholder="5000"
              error={errors.base_price?.message} {...register('base_price', { valueAsNumber: true })} />
            {showUnit && (
              <Input label="Satuan" placeholder="kg / pasang / item"
                error={errors.unit_label?.message} {...register('unit_label')} />
            )}
          </div>

          <Input label="Estimasi (hari)" type="number" min="1" max="90" placeholder="2"
            helper="Opsional — estimasi lama pengerjaan"
            error={errors.duration_minutes?.message} {...register('duration_minutes', { valueAsNumber: true })} />

          <Input label="Deskripsi" placeholder="Keterangan singkat (opsional)"
            error={errors.description?.message} {...register('description')} />

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
            <Button type="submit" loading={isSubmitting} className="flex-1">Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | 'add' | service object

  async function fetchServices() {
    try {
      const res = await api.get('/services', { params: { all: 'true' } });
      setServices(res.data.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchServices(); }, []);

  async function toggleActive(svc) {
    try {
      await api.put(`/services/${svc.id}`, { is_active: !svc.is_active });
      toast.success(svc.is_active ? 'Layanan dinonaktifkan' : 'Layanan diaktifkan');
      fetchServices();
    } catch {
      toast.error('Gagal mengubah status layanan');
    }
  }

  async function handleDelete(svc) {
    if (!window.confirm(`Hapus layanan "${svc.name}"?`)) return;
    try {
      await api.delete(`/services/${svc.id}`);
      toast.success('Layanan dihapus');
      fetchServices();
    } catch {
      toast.error('Gagal menghapus layanan');
    }
  }

  function handleSaved() {
    setModal(null);
    fetchServices();
  }

  if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-4 max-w-3xl">

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{services.filter(s => s.is_active).length} layanan aktif</p>
        <Button onClick={() => setModal('add')}>+ Tambah Layanan</Button>
      </div>

      {services.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-16 gap-2">
          <p className="text-3xl">🛠️</p>
          <p className="font-medium text-gray-600">Belum ada layanan</p>
          <Button onClick={() => setModal('add')} variant="outline" size="sm">Tambah sekarang</Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {services.map(svc => (
            <div key={svc.id} className={`flex items-center gap-3 px-4 py-3.5 ${!svc.is_active ? 'opacity-50' : ''}`}>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900 truncate">{svc.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {PRICING_TYPE_LABEL[svc.pricing_type]} · {formatRupiah(svc.base_price)}
                  {svc.unit_label && ` / ${svc.unit_label}`}
                  {svc.duration_minutes && ` · ~${Math.round(svc.duration_minutes / 1440)} hari`}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleActive(svc)}
                  title={svc.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  className={`text-xs px-2 py-1 rounded-full border font-medium transition-colors ${
                    svc.is_active
                      ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                      : 'border-gray-200 bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
                  {svc.is_active ? 'Aktif' : 'Nonaktif'}
                </button>
                <button onClick={() => setModal(svc)}
                  className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors text-sm">
                  ✏️
                </button>
                <button onClick={() => handleDelete(svc)}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm">
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <ServiceModal
          service={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
