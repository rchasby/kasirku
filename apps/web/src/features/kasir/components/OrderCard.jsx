import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { formatRupiah, formatRelative } from '@/lib/format';
import { ORDER_STATUS, ORDER_STATUS_LABEL } from '@/lib/constants';

// ORDER_STATUS from constants is used as fallback when tenant.order_statuses not available
const STATUS_STYLE = {
  new:        'bg-blue-100 text-blue-700',
  received:   'bg-indigo-100 text-indigo-700',
  washing:    'bg-sky-100 text-sky-700',
  drying:     'bg-orange-100 text-orange-700',
  folding:    'bg-teal-100 text-teal-700',
  ready:      'bg-green-100 text-green-700',
  picked_up:  'bg-gray-100 text-gray-500',
  diagnosing: 'bg-yellow-100 text-yellow-700',
  repairing:  'bg-orange-100 text-orange-700',
  test_drive: 'bg-teal-100 text-teal-700',
  booked:     'bg-blue-100 text-blue-700',
  confirmed:  'bg-indigo-100 text-indigo-700',
  in_service: 'bg-orange-100 text-orange-700',
  done:       'bg-green-100 text-green-700',
  paid:       'bg-gray-100 text-gray-500',
  cancelled:  'bg-red-100 text-red-700',
  on_hold:    'bg-yellow-100 text-yellow-700',
};

function getNextStatus(moduleType, currentStatus, orderStatuses) {
  const statuses = (Array.isArray(orderStatuses) && orderStatuses.length)
    ? orderStatuses
    : (ORDER_STATUS[moduleType] ?? []);
  const idx = statuses.indexOf(currentStatus);
  return idx >= 0 && idx < statuses.length - 1 ? statuses[idx + 1] : null;
}

const NEEDS_PAYMENT_BEFORE = new Set(['picked_up', 'paid']);

export default function OrderCard({ order, moduleType, orderStatuses, onUpdated }) {
  const [updating, setUpdating] = useState(false);
  const toast = useToast();

  const nextStatus   = getNextStatus(moduleType, order.status, orderStatuses);
  const isReady      = order.status === 'ready' || order.status === 'done';
  const unpaid       = order.payment_status !== 'paid';
  const blockedByPayment = nextStatus && NEEDS_PAYMENT_BEFORE.has(nextStatus) && unpaid;

  async function handleAdvance() {
    if (!nextStatus || updating || blockedByPayment) return;
    setUpdating(true);
    try {
      await api.patch(`/orders/${order.id}/status`, { status: nextStatus });
      onUpdated?.();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal update status');
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className={`bg-white rounded-xl border p-4 flex flex-col gap-3 shadow-sm transition-shadow hover:shadow-md
      ${isReady ? 'border-green-300' : 'border-gray-200'}`}>

      {/* Header: order number + status badge */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900">{order.order_number}</p>
          <p className="text-xs text-gray-400 mt-0.5">{formatRelative(order.created_at)}</p>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap
          ${STATUS_STYLE[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
          {ORDER_STATUS_LABEL[order.status] ?? order.status}
        </span>
      </div>

      {/* Customer */}
      <div className="flex items-center gap-2 text-sm text-gray-700 min-w-0">
        <span className="shrink-0">👤</span>
        <span className="truncate">{order.customer_name ?? 'Walk-in'}</span>
        {order.customer_phone && (
          <span className="text-gray-400 text-xs ml-auto shrink-0">{order.customer_phone}</span>
        )}
      </div>

      {/* Items count + total */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400 text-xs">
          {order.items_count ?? 0} item
        </span>
        <span className="font-semibold text-gray-900">{formatRupiah(order.total_amount)}</span>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-1 border-t border-gray-100">
        {blockedByPayment ? (
          <Link
            to={`/kasir/order/${order.id}`}
            className="flex-1 text-xs font-medium text-center bg-amber-500 text-white rounded-lg py-2 px-3
              hover:bg-amber-600 transition-colors"
          >
            💳 Bayar Dulu
          </Link>
        ) : nextStatus ? (
          <button
            onClick={handleAdvance}
            disabled={updating}
            className="flex-1 text-xs font-medium bg-brand-600 text-white rounded-lg py-2 px-3
              hover:bg-brand-700 disabled:opacity-60 transition-colors"
          >
            {updating ? 'Menyimpan…' : `→ ${ORDER_STATUS_LABEL[nextStatus] ?? nextStatus}`}
          </button>
        ) : (
          <div className="flex-1" />
        )}

        {blockedByPayment && (
          <p className="text-[10px] text-amber-600 text-center leading-tight">
            Order belum lunas — selesaikan pembayaran sebelum diambil
          </p>
        )}

        <Link
          to={`/kasir/order/${order.id}`}
          className="text-xs font-medium text-brand-600 border border-brand-200 rounded-lg py-2 px-3
            hover:bg-brand-50 transition-colors whitespace-nowrap text-center"
        >
          Detail
        </Link>
      </div>
    </div>
  );
}
