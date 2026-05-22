import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { useRole } from '@/hooks/useRole';
import { useToast } from '@/hooks/useToast';
import { ORDER_STATUS, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@/lib/constants';
import { formatRupiah, formatDateTime } from '@/lib/format';
import Spinner from '@/components/ui/Spinner';
import Button from '@/components/ui/Button';
import StatusStepper from '../components/StatusStepper';

const TERMINAL = new Set(['picked_up', 'paid', 'cancelled']);
const NEEDS_PAYMENT_BEFORE = new Set(['picked_up', 'paid']);

const UNIT_LABEL = { per_kg: 'kg', per_item: 'item', per_hour: 'jam', flat: '' };

function getNextStatus(moduleType, currentStatus) {
  const flow = ORDER_STATUS[moduleType] ?? [];
  const idx  = flow.indexOf(currentStatus);
  return idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : null;
}

const PAYMENT_METHODS = [
  { value: 'cash',     label: 'Tunai' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'qris',     label: 'QRIS' },
];

function PaymentModal({ order, onClose, onPaid }) {
  const toast = useToast();
  const [method, setMethod]   = useState('cash');
  const [saving, setSaving]   = useState(false);

  async function handlePay() {
    setSaving(true);
    try {
      await api.patch(`/orders/${order.id}/payment`, { payment_method: method });
      toast.success('Pembayaran berhasil dicatat');
      onPaid();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal mencatat pembayaran');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-5">
        <h2 className="font-bold text-gray-900 text-lg">Terima Pembayaran</h2>

        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-500 mb-1">Total Tagihan</p>
          <p className="text-3xl font-bold text-gray-900">
            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(order.total_amount)}
          </p>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Metode Pembayaran</p>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map(m => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMethod(m.value)}
                className={`py-2.5 rounded-xl border-2 text-sm font-medium transition-colors ${
                  method === m.value
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            onClick={handlePay}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Menyimpan…' : 'Konfirmasi Bayar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const toast     = useToast();
  const { isOwner } = useRole();
  const tenant    = useAuthStore(s => s.tenant);
  const moduleType = tenant?.module_type ?? 'laundry';

  const [order, setOrder]         = useState(null);
  const [loading, setLoading]     = useState(true);
  const [updating, setUpdating]   = useState(false);
  const [cancelling, setCancelling]   = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data.data);
    } catch {
      toast.error('Order tidak ditemukan');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchOrder(); }, [fetchOrder]);

  async function handleAdvance() {
    const next = getNextStatus(moduleType, order.status);
    if (!next || updating) return;
    setUpdating(true);
    try {
      await api.patch(`/orders/${id}/status`, { status: next });
      await fetchOrder();
      toast.success(`Status → ${ORDER_STATUS_LABEL[next]}`);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal update status');
    } finally {
      setUpdating(false);
    }
  }

  async function handleCancel() {
    if (!window.confirm('Batalkan order ini? Tindakan tidak bisa diurungkan.')) return;
    setCancelling(true);
    try {
      await api.delete(`/orders/${id}`);
      await fetchOrder();
      toast.success('Order dibatalkan');
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal membatalkan order');
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>
  );
  if (!order) return null;

  const nextStatus       = getNextStatus(moduleType, order.status);
  const isTerminal       = TERMINAL.has(order.status);
  const canCancel        = isOwner && !isTerminal;
  const unpaid           = order.payment_status !== 'paid';
  const blockedByPayment = nextStatus && NEEDS_PAYMENT_BEFORE.has(nextStatus) && unpaid;
  const canPay           = unpaid && !isTerminal;

  const statusBadgeClass =
    order.status === 'ready' || order.status === 'done' ? 'bg-green-100 text-green-700' :
    order.status === 'cancelled'                        ? 'bg-red-100 text-red-700' :
    order.status === 'on_hold'                          ? 'bg-yellow-100 text-yellow-700' :
    isTerminal                                          ? 'bg-gray-100 text-gray-500' :
                                                          'bg-blue-100 text-blue-700';

  return (
    <div className="space-y-4 max-w-4xl mx-auto">

      {/* ── Header ── */}
      <div className="flex items-start gap-3 flex-wrap">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-400 hover:text-gray-600 text-sm mt-1 shrink-0"
        >
          ← Kembali
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-bold text-gray-900 text-lg">{order.order_number}</h1>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusBadgeClass}`}>
              {ORDER_STATUS_LABEL[order.status] ?? order.status}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(order.created_at)}</p>
        </div>

        <div className="flex gap-2 shrink-0 flex-wrap">
          {canCancel && (
            <Button variant="outline" size="sm" loading={cancelling} onClick={handleCancel}>
              Batalkan
            </Button>
          )}
          {canPay && (
            <Button variant="secondary" size="sm" onClick={() => setShowPayModal(true)}>
              💳 Terima Pembayaran
            </Button>
          )}
          {nextStatus && !blockedByPayment && (
            <Button size="sm" loading={updating} onClick={handleAdvance}>
              → {ORDER_STATUS_LABEL[nextStatus]}
            </Button>
          )}
          {blockedByPayment && (
            <span className="text-xs text-amber-600 font-medium px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
              ⚠ Lunas dulu sebelum diambil
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* ── Kiri: info + items + log ── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Info order */}
          <section className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-sm text-gray-800 mb-3">Informasi Order</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
              <dt className="text-gray-500">Pelanggan</dt>
              <dd className="text-gray-900 font-medium">{order.customer_name ?? 'Walk-in'}</dd>

              {order.customer_phone && <>
                <dt className="text-gray-500">No HP</dt>
                <dd className="text-gray-900">{order.customer_phone}</dd>
              </>}

              <dt className="text-gray-500">Kasir</dt>
              <dd className="text-gray-900">{order.kasir_name ?? '—'}</dd>

              <dt className="text-gray-500">Pembayaran</dt>
              <dd>
                <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                  order.payment_status === 'paid'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-orange-100 text-orange-700'
                }`}>
                  {PAYMENT_STATUS_LABEL[order.payment_status] ?? order.payment_status}
                </span>
              </dd>

              {order.scheduled_at && <>
                <dt className="text-gray-500">Jadwal Ambil</dt>
                <dd className="text-gray-900">{formatDateTime(order.scheduled_at)}</dd>
              </>}

              <dt className="text-gray-500">Kode Lacak</dt>
              <dd>
                <span className="font-mono text-xs text-gray-700 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded">
                  {order.tracking_token}
                </span>
              </dd>

              {order.notes && <>
                <dt className="text-gray-500">Catatan</dt>
                <dd className="text-gray-700">{order.notes}</dd>
              </>}
            </dl>
          </section>

          {/* Detail layanan */}
          <section className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-sm text-gray-800 mb-3">Detail Layanan</h2>
            <div className="overflow-x-auto -mx-1">
              <table className="w-full text-sm min-w-[360px]">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-500 text-left">
                    <th className="pb-2 font-medium pl-1">Layanan</th>
                    <th className="pb-2 font-medium text-right">Qty</th>
                    <th className="pb-2 font-medium text-right">Harga</th>
                    <th className="pb-2 font-medium text-right pr-1">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {order.items?.map(item => {
                    const unit = UNIT_LABEL[item.pricing_type] ?? '';
                    const qty  = item.pricing_type === 'per_kg' || item.pricing_type === 'per_hour'
                      ? Number(item.quantity).toFixed(1)
                      : item.quantity;
                    return (
                      <tr key={item.id}>
                        <td className="py-2.5 text-gray-800 pl-1">
                          {item.service_name}
                          {item.notes && <p className="text-xs text-gray-400">{item.notes}</p>}
                        </td>
                        <td className="py-2.5 text-right text-gray-600">
                          {item.pricing_type !== 'flat' ? `${qty} ${unit}` : '—'}
                        </td>
                        <td className="py-2.5 text-right text-gray-600">
                          {item.pricing_type !== 'flat' ? formatRupiah(item.unit_price) : '—'}
                        </td>
                        <td className="py-2.5 text-right font-medium text-gray-900 pr-1">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-200">
                    <td colSpan={3} className="pt-3 text-right font-semibold text-gray-700">Total</td>
                    <td className="pt-3 text-right font-bold text-base text-gray-900 pr-1">
                      {formatRupiah(order.total_amount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Riwayat status */}
          {order.status_logs?.length > 0 && (
            <section className="bg-white rounded-xl border border-gray-200 p-4">
              <h2 className="font-semibold text-sm text-gray-800 mb-3">Riwayat Status</h2>
              <ul className="space-y-3">
                {order.status_logs.map(log => (
                  <li key={log.id} className="flex items-start gap-3 text-sm">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-brand-400 shrink-0" />
                    <div>
                      <p className="text-gray-700">
                        {log.from_status
                          ? <>{ORDER_STATUS_LABEL[log.from_status]} → <strong>{ORDER_STATUS_LABEL[log.to_status]}</strong></>
                          : <strong>{ORDER_STATUS_LABEL[log.to_status]}</strong>}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatDateTime(log.created_at)}
                        {log.changed_by_name && <> · {log.changed_by_name}</>}
                      </p>
                      {log.note && <p className="text-xs text-gray-500 italic mt-0.5">{log.note}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* ── Kanan: StatusStepper ── */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-sm text-gray-800 mb-4">Progress Order</h2>
            <StatusStepper
              moduleType={moduleType}
              currentStatus={order.status}
              statusLogs={order.status_logs}
            />
          </div>
        </div>

      </div>

      {showPayModal && (
        <PaymentModal
          order={order}
          onClose={() => setShowPayModal(false)}
          onPaid={() => { setShowPayModal(false); fetchOrder(); }}
        />
      )}
    </div>
  );
}
