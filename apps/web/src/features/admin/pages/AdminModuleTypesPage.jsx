import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Spinner from '@/components/ui/Spinner';

const PRICING_OPTIONS = [
  { value: 'per_kg',   label: 'Per Kg' },
  { value: 'per_item', label: 'Per Item' },
  { value: 'flat',     label: 'Harga Tetap' },
  { value: 'per_hour', label: 'Per Jam' },
];

// ── Default service row editor ────────────────────────────────────────────────

function ServiceRow({ svc, onChange, onRemove }) {
  const set = k => e => onChange({ ...svc, [k]: e.target.value });
  return (
    <div className="grid grid-cols-12 gap-2 items-center py-1.5 border-b border-gray-50 last:border-0">
      <input className="col-span-3 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
        placeholder="Nama layanan" value={svc.name} onChange={set('name')} />
      <select className="col-span-3 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
        value={svc.pricing_type} onChange={set('pricing_type')}>
        {PRICING_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <input className="col-span-2 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
        type="number" placeholder="Harga" value={svc.base_price} onChange={set('base_price')} />
      <input className="col-span-2 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
        placeholder="Satuan" value={svc.unit_label ?? ''} onChange={set('unit_label')} />
      <input className="col-span-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
        type="number" placeholder="Menit" value={svc.duration_minutes ?? ''} onChange={set('duration_minutes')} />
      <button onClick={onRemove} className="col-span-1 text-red-400 hover:text-red-600 text-lg leading-none text-center">✕</button>
    </div>
  );
}

// ── Modal form (shared for create & edit) ─────────────────────────────────────

const EMPTY_FORM = {
  slug: '', label: '', icon: '🏪', description: '',
  order_statuses: '', pricing_types: [],
  default_services: [], sort_order: 0,
};

function ModuleTypeModal({ initial, onClose, onSaved }) {
  const toast   = useToast();
  const isEdit  = !!initial?.id;
  const [form, setForm]   = useState(() => initial ? {
    ...initial,
    order_statuses: Array.isArray(initial.order_statuses)
      ? initial.order_statuses.join(', ')
      : initial.order_statuses,
    pricing_types: initial.pricing_types ?? [],
    default_services: initial.default_services ?? [],
  } : { ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  const set    = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const setNum = k => e => setForm(f => ({ ...f, [k]: Number(e.target.value) }));

  function togglePricing(v) {
    setForm(f => ({
      ...f,
      pricing_types: f.pricing_types.includes(v)
        ? f.pricing_types.filter(x => x !== v)
        : [...f.pricing_types, v],
    }));
  }

  function addService() {
    setForm(f => ({
      ...f,
      default_services: [...f.default_services, {
        name: '', pricing_type: 'flat', base_price: 0, unit_label: null, duration_minutes: null,
      }],
    }));
  }

  function updateService(i, svc) {
    setForm(f => {
      const arr = [...f.default_services];
      arr[i] = svc;
      return { ...f, default_services: arr };
    });
  }

  function removeService(i) {
    setForm(f => ({ ...f, default_services: f.default_services.filter((_, idx) => idx !== i) }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const statuses = form.order_statuses
        .split(',').map(s => s.trim().toLowerCase().replace(/\s+/g, '_')).filter(Boolean);

      const services = form.default_services.map(s => ({
        ...s,
        base_price:       Number(s.base_price) || 0,
        unit_label:       s.unit_label || null,
        duration_minutes: s.duration_minutes ? Number(s.duration_minutes) : null,
      }));

      const payload = {
        label:            form.label,
        icon:             form.icon || '🏪',
        description:      form.description || null,
        order_statuses:   statuses,
        pricing_types:    form.pricing_types,
        default_services: services,
        sort_order:       Number(form.sort_order) || 0,
        ...(!isEdit && { slug: form.slug }),
      };

      if (isEdit) {
        await api.put(`/module-types/admin/${initial.id}`, payload);
      } else {
        await api.post('/module-types/admin', payload);
      }

      toast.success(isEdit ? 'Jenis usaha diperbarui' : 'Jenis usaha berhasil ditambahkan');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="font-semibold text-gray-900">{isEdit ? 'Edit Jenis Usaha' : 'Tambah Jenis Usaha'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>

        <form onSubmit={submit} className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* Basic info */}
          <div className="grid grid-cols-2 gap-4">
            <Input label="Slug (ID unik)" required placeholder="toko_buku"
              value={form.slug} onChange={set('slug')} disabled={isEdit}
              helper={isEdit ? 'Slug tidak bisa diubah' : 'Huruf kecil, angka, underscore'} />
            <Input label="Label" required placeholder="Toko Buku"
              value={form.label} onChange={set('label')} />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input label="Icon (emoji)" placeholder="📚"
              value={form.icon} onChange={set('icon')} />
            <Input label="Urutan" type="number"
              value={form.sort_order} onChange={setNum('sort_order')} />
            <Input label="Deskripsi singkat" placeholder="Buku, alat tulis..."
              value={form.description} onChange={set('description')} />
          </div>

          {/* Order statuses */}
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">
              Tahap Status Order <span className="text-red-500">*</span>
            </label>
            <input
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="new, proses, selesai  (pisah dengan koma)"
              value={form.order_statuses}
              onChange={set('order_statuses')}
              required
            />
            <p className="text-xs text-gray-400 mt-1">
              Contoh: <code>new, preparing, ready, done</code> — tulis dengan koma, spasi otomatis diabaikan
            </p>
            {form.order_statuses && (
              <div className="flex gap-1.5 flex-wrap mt-2">
                {form.order_statuses.split(',').map(s => s.trim()).filter(Boolean).map((s, i) => (
                  <span key={i} className="text-xs bg-brand-50 text-brand-700 border border-brand-200 px-2 py-0.5 rounded-full">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Pricing types */}
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">
              Tipe Harga yang Diizinkan <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2 flex-wrap">
              {PRICING_OPTIONS.map(o => (
                <button
                  key={o.value} type="button"
                  onClick={() => togglePricing(o.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                    form.pricing_types.includes(o.value)
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Default services */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">
                Layanan Default (otomatis ditambahkan saat tenant baru daftar)
              </label>
              <Button type="button" size="sm" variant="outline" onClick={addService}>+ Tambah</Button>
            </div>

            {form.default_services.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4 border border-dashed border-gray-200 rounded-lg">
                Belum ada layanan default
              </p>
            ) : (
              <div className="border border-gray-200 rounded-lg p-2">
                <div className="grid grid-cols-12 gap-2 text-xs text-gray-400 font-medium px-0 pb-1.5 border-b border-gray-100">
                  <span className="col-span-3">Nama</span>
                  <span className="col-span-3">Tipe Harga</span>
                  <span className="col-span-2">Harga</span>
                  <span className="col-span-2">Satuan</span>
                  <span className="col-span-1">Menit</span>
                  <span className="col-span-1"></span>
                </div>
                {form.default_services.map((svc, i) => (
                  <ServiceRow
                    key={i}
                    svc={svc}
                    onChange={v => updateService(i, v)}
                    onRemove={() => removeService(i)}
                  />
                ))}
              </div>
            )}
          </div>

        </form>

        <div className="flex gap-2 px-6 py-4 border-t border-gray-100 shrink-0">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
          <Button className="flex-1" loading={saving} onClick={submit}>
            {isEdit ? 'Simpan Perubahan' : 'Tambah Jenis Usaha'}
          </Button>
        </div>

      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AdminModuleTypesPage() {
  const toast = useToast();
  const [types, setTypes]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function fetchTypes() {
    setLoading(true);
    try {
      const res = await api.get('/module-types/admin');
      setTypes(res.data.data);
    } catch {
    } finally { setLoading(false); }
  }

  useEffect(() => { fetchTypes(); }, []);

  async function toggleActive(mt) {
    setToggling(mt.id);
    try {
      await api.put(`/module-types/admin/${mt.id}`, { is_active: !mt.is_active });
      toast.success(mt.is_active ? `${mt.label} dinonaktifkan` : `${mt.label} diaktifkan`);
      fetchTypes();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal mengubah status');
    } finally { setToggling(null); }
  }

  async function handleDelete(mt) {
    if (!window.confirm(`Hapus jenis usaha "${mt.label}"? Ini tidak bisa dibatalkan.`)) return;
    setDeleting(mt.id);
    try {
      await api.delete(`/module-types/admin/${mt.id}`);
      toast.success(`${mt.label} berhasil dihapus`);
      fetchTypes();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menghapus');
    } finally { setDeleting(null); }
  }

  return (
    <div className="space-y-4 max-w-4xl">

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{types.length} jenis usaha</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>+ Tambah Jenis Usaha</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : types.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">Belum ada jenis usaha</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {types.map(mt => (
              <li key={mt.id} className={`flex items-center gap-4 px-5 py-4 ${!mt.is_active ? 'opacity-50' : ''}`}>
                <span className="text-2xl shrink-0">{mt.icon}</span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900">{mt.label}</p>
                    <span className="text-xs text-gray-400 font-mono bg-gray-100 px-1.5 py-0.5 rounded">
                      {mt.slug}
                    </span>
                    {!mt.is_active && (
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Nonaktif</span>
                    )}
                  </div>
                  {mt.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{mt.description}</p>
                  )}
                  <div className="flex gap-1.5 flex-wrap mt-1.5">
                    {(Array.isArray(mt.order_statuses) ? mt.order_statuses : []).map(s => (
                      <span key={s} className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelected(mt)}
                  >
                    Edit
                  </Button>
                  <button
                    onClick={() => toggleActive(mt)}
                    disabled={toggling === mt.id}
                    className={`text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors ${
                      mt.is_active
                        ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                        : 'border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    {toggling === mt.id ? '...' : mt.is_active ? 'Aktif' : 'Nonaktif'}
                  </button>
                  <button
                    onClick={() => handleDelete(mt)}
                    disabled={deleting === mt.id}
                    className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                  >
                    {deleting === mt.id ? '...' : 'Hapus'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showCreate && (
        <ModuleTypeModal
          onClose={() => setShowCreate(false)}
          onSaved={() => { setShowCreate(false); fetchTypes(); }}
        />
      )}

      {selected && (
        <ModuleTypeModal
          initial={selected}
          onClose={() => setSelected(null)}
          onSaved={() => { setSelected(null); fetchTypes(); }}
        />
      )}
    </div>
  );
}
