import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';

const TABS = [
  { id: 'profile', label: 'Profil Usaha' },
  { id: 'notif',   label: 'Log Notifikasi' },
];

function ProfileTab() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const { register, reset, handleSubmit, formState: { errors, isDirty } } = useForm();

  useEffect(() => {
    api.get('/tenant/me').then(r => {
      const t = r.data.data;
      reset({
        name:            t.name ?? '',
        phone:           t.phone ?? '',
        address:         t.address ?? '',
        city:            t.city ?? '',
        province:        t.province ?? '',
        google_maps_url: t.google_maps_url ?? '',
      });
    }).catch(() => toast.error('Gagal memuat pengaturan'))
      .finally(() => setLoading(false));
  }, []);

  async function onSubmit(data) {
    setSaving(true);
    try {
      await api.put('/tenant/me', data);
      toast.success('Pengaturan berhasil disimpan');
      reset(data);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan');
    } finally { setSaving(false); }
  }

  if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-lg">
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Profil Usaha</h2>

        <Input label="Nama Usaha" required placeholder="Laundry Bersih Jaya"
          error={errors.name?.message} {...register('name', { required: 'Nama wajib diisi' })} />

        <Input label="No HP Usaha" placeholder="08xxx"
          helper="Nomor yang bisa dihubungi pelanggan"
          error={errors.phone?.message} {...register('phone')} />

        <Input label="Alamat" placeholder="Jl. Merdeka No. 10"
          error={errors.address?.message} {...register('address')} />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Kota" placeholder="Surabaya" {...register('city')} />
          <Input label="Provinsi" placeholder="Jawa Timur" {...register('province')} />
        </div>

        <Input label="Google Maps URL" placeholder="https://maps.google.com/..."
          helper="Opsional — untuk tombol 'Lihat di Maps' di website"
          {...register('google_maps_url')} />
      </div>

      <Button type="submit" loading={saving} disabled={!isDirty} className="w-full" size="lg">
        Simpan Pengaturan
      </Button>
    </form>
  );
}

const CHANNEL_LABEL = { whatsapp: 'WhatsApp', email: 'Email' };
const STATUS_COLOR  = { sent: 'bg-green-100 text-green-700', failed: 'bg-red-100 text-red-600' };

function NotifTab() {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tenant/notifications')
      .then(r => setLogs(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center items-center h-48"><Spinner /></div>;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-semibold text-gray-800 text-sm">Log Notifikasi WhatsApp</h2>
        <span className="text-xs text-gray-400">{logs.length} pesan terakhir</span>
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">
          <p className="text-3xl mb-2">📭</p>
          <p>Belum ada notifikasi terkirim</p>
          <p className="text-xs mt-1">Notifikasi WA dikirim otomatis saat order dibuat atau selesai</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {logs.map(log => (
            <div key={log.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[log.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {log.status === 'sent' ? 'Terkirim' : 'Gagal'}
                  </span>
                  <span className="text-xs text-gray-500 truncate">{log.recipient}</span>
                  {log.order_number && (
                    <span className="text-xs font-mono text-brand-600 shrink-0">{log.order_number}</span>
                  )}
                </div>
                <span className="text-xs text-gray-400 shrink-0 whitespace-nowrap">
                  {new Date(log.sent_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1.5 leading-relaxed line-clamp-2 pl-1">{log.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState('profile');

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-gray-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && <ProfileTab />}
      {tab === 'notif'   && <NotifTab />}
    </div>
  );
}
