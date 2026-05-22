import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';

const schema = z.object({
  withCustomer: z.boolean(),
  name:         z.string().optional(),
  phone:        z.string().optional(),
  address:      z.string().optional(),
  notes:        z.string().optional(),
  scheduled_at: z.string().optional(),
}).superRefine((d, ctx) => {
  if (!d.withCustomer) return;
  if (!d.name || d.name.trim().length < 2)
    ctx.addIssue({ code: 'custom', path: ['name'], message: 'Nama minimal 2 karakter' });
  if (!d.phone || !/^08\d{8,12}$/.test(d.phone))
    ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Format: 08xxx, 10–14 digit' });
});

function calcSubtotal(service, qty) {
  if (service.pricing_type === 'flat') return service.base_price;
  return Math.round(service.base_price * qty);
}

function qtyStep(pricingType) {
  return pricingType === 'per_kg' || pricingType === 'per_hour' ? 0.5 : 1;
}

function ServiceCard({ service, item, onAdd, onUpdateQty, onRemove }) {
  const isFlat     = service.pricing_type === 'flat';
  const step       = qtyStep(service.pricing_type);
  const isSelected = !!item;

  return (
    <div
      className={`rounded-xl border p-3 transition-colors
        ${isSelected ? 'border-brand-400 bg-brand-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm text-gray-900 truncate">{service.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {formatRupiah(service.base_price)}
            {!isFlat && service.unit_label && ` / ${service.unit_label}`}
          </p>
        </div>
        {isSelected ? (
          <button
            type="button"
            onClick={() => onRemove(service.id)}
            className="shrink-0 w-7 h-7 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs hover:bg-red-200"
          >✕</button>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(service)}
            className="shrink-0 w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-bold hover:bg-brand-700"
          >+</button>
        )}
      </div>

      {isSelected && !isFlat && (
        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={() => onUpdateQty(service.id, Math.max(step, +(item.quantity - step).toFixed(1)))}
            className="w-7 h-7 rounded-lg border border-gray-300 text-gray-700 flex items-center justify-center font-bold hover:bg-gray-100"
          >−</button>
          <span className="flex-1 text-center text-sm font-semibold">
            {step < 1 ? item.quantity.toFixed(1) : item.quantity}
            {service.unit_label && (
              <span className="text-xs font-normal text-gray-500 ml-1">{service.unit_label}</span>
            )}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQty(service.id, +(item.quantity + step).toFixed(1))}
            className="w-7 h-7 rounded-lg border border-gray-300 text-gray-700 flex items-center justify-center font-bold hover:bg-gray-100"
          >+</button>
        </div>
      )}

      {isSelected && (
        <p className="text-right text-xs font-semibold text-brand-700 mt-2">
          {formatRupiah(calcSubtotal(service, item.quantity))}
        </p>
      )}
    </div>
  );
}

export default function LaundryOrderForm({ onSuccess }) {
  const [services, setServices]       = useState([]);
  const [svcLoading, setSvcLoading]   = useState(true);
  const [items, setItems]             = useState([]);
  const [submitting, setSubmitting]   = useState(false);
  const [serverError, setServerError] = useState('');
  const [discountType,  setDiscountType]  = useState('percent');
  const [discountInput, setDiscountInput] = useState('');

  const { register, watch, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { withCustomer: false },
  });

  const withCustomer = watch('withCustomer');

  useEffect(() => {
    api.get('/services')
      .then(r => setServices(r.data.data))
      .catch(() => {})
      .finally(() => setSvcLoading(false));
  }, []);

  function addItem(service) {
    setItems(prev => prev.find(i => i.service.id === service.id)
      ? prev
      : [...prev, { service, quantity: 1 }]
    );
  }

  function removeItem(serviceId) {
    setItems(prev => prev.filter(i => i.service.id !== serviceId));
  }

  function updateQty(serviceId, quantity) {
    setItems(prev => prev.map(i => i.service.id === serviceId ? { ...i, quantity } : i));
  }

  const subtotal       = items.reduce((sum, i) => sum + calcSubtotal(i.service, i.quantity), 0);
  const dVal           = parseFloat(discountInput) || 0;
  const discountAmount = discountType === 'percent'
    ? Math.round(subtotal * Math.min(dVal, 100) / 100)
    : Math.min(dVal, subtotal);
  const total = subtotal - discountAmount;

  async function onSubmit(formData) {
    if (items.length === 0) { setServerError('Pilih minimal 1 layanan'); return; }
    setServerError('');
    setSubmitting(true);
    try {
      const payload = {
        items: items.map(i => ({ service_id: i.service.id, quantity: i.quantity })),
        notes: formData.notes || undefined,
        scheduled_at: formData.scheduled_at || undefined,
        discount_type:  dVal > 0 ? discountType : undefined,
        discount_value: dVal > 0 ? dVal : undefined,
      };
      if (formData.withCustomer) {
        payload.customer = {
          name:    formData.name.trim(),
          phone:   formData.phone.trim(),
          address: formData.address?.trim() || undefined,
        };
      }
      const res = await api.post('/orders', payload);
      onSuccess?.(res.data.data);
    } catch (err) {
      setServerError(err?.response?.data?.error?.message ?? 'Gagal membuat order');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Kiri: form fields ──────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Data Pelanggan */}
          <section className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-sm text-gray-800">Data Pelanggan</h2>
              <label className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer select-none">
                <input type="checkbox" className="rounded accent-brand-600" {...register('withCustomer')} />
                Isi data pelanggan
              </label>
            </div>

            {withCustomer ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Nama" required placeholder="Nama pelanggan"
                  error={errors.name?.message} {...register('name')}
                />
                <Input
                  label="No HP" required placeholder="08xxx"
                  error={errors.phone?.message} {...register('phone')}
                />
                <Input
                  label="Alamat" placeholder="Alamat (opsional)"
                  wrapperClassName="sm:col-span-2" {...register('address')}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">Walk-in — tanpa data pelanggan</p>
            )}
          </section>

          {/* Pilih Layanan */}
          <section className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-sm text-gray-800 mb-3">
              Pilih Layanan <span className="text-red-500">*</span>
            </h2>

            {svcLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : services.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">Belum ada layanan aktif</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {services.map(svc => (
                  <ServiceCard
                    key={svc.id}
                    service={svc}
                    item={items.find(i => i.service.id === svc.id)}
                    onAdd={addItem}
                    onUpdateQty={updateQty}
                    onRemove={removeItem}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Catatan */}
          <section className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-sm text-gray-800 mb-3">Catatan Order</h2>
            <textarea
              rows={3}
              placeholder="Catatan khusus (opsional)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500"
              {...register('notes')}
            />
          </section>

          {/* Jadwal */}
          <section className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-sm text-gray-800 mb-3">
              Jadwal Pengambilan{' '}
              <span className="text-gray-400 text-xs font-normal">(opsional)</span>
            </h2>
            <Input type="datetime-local" {...register('scheduled_at')} />
          </section>
        </div>

        {/* ── Kanan: ringkasan + submit ──────────────────────── */}
        <div className="lg:col-span-1">
          <div className="sticky top-4 bg-white rounded-xl border border-gray-200 p-4 space-y-4">
            <h2 className="font-semibold text-sm text-gray-800">Ringkasan Order</h2>

            {items.length === 0 ? (
              <p className="text-sm text-gray-400 italic py-2">Belum ada layanan dipilih</p>
            ) : (
              <ul className="space-y-2.5">
                {items.map(({ service, quantity }) => (
                  <li key={service.id} className="flex justify-between items-start gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="text-gray-800 font-medium truncate">{service.name}</p>
                      {service.pricing_type !== 'flat' && (
                        <p className="text-xs text-gray-400">
                          {service.pricing_type === 'per_kg' || service.pricing_type === 'per_hour'
                            ? quantity.toFixed(1) : quantity}
                          {' '}{service.unit_label} × {formatRupiah(service.base_price)}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold text-gray-900">
                      {formatRupiah(calcSubtotal(service, quantity))}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {/* Diskon */}
            <div className="border-t border-gray-100 pt-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 flex-1">Diskon</span>
                <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
                  {['percent', 'fixed'].map(t => (
                    <button key={t} type="button" onClick={() => { setDiscountType(t); setDiscountInput(''); }}
                      className={`px-2 py-1 font-medium transition-colors ${discountType === t ? 'bg-brand-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                      {t === 'percent' ? '%' : 'Rp'}
                    </button>
                  ))}
                </div>
                <input
                  type="number" min="0" value={discountInput}
                  onChange={e => setDiscountInput(e.target.value)}
                  placeholder={discountType === 'percent' ? '0' : '0'}
                  className="w-20 border border-gray-300 rounded-lg px-2 py-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500"
                />
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-sm text-green-600 font-medium">
                  <span>Diskon {discountType === 'percent' ? `${dVal}%` : ''}</span>
                  <span>−{formatRupiah(discountAmount)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center">
              <span className="font-semibold text-gray-700">Total</span>
              <span className="font-bold text-lg text-gray-900">{formatRupiah(total)}</span>
            </div>

            {serverError && (
              <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{serverError}</p>
            )}

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={items.length === 0}
              className="w-full"
            >
              Buat Order
            </Button>
          </div>
        </div>

      </div>
    </form>
  );
}
