import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { ORDER_STATUS, ORDER_STATUS_LABEL } from '@/lib/constants';
import { formatRupiah, formatDateTime } from '@/lib/format';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/v1';

function Timeline({ moduleType, currentStatus, statusLogs = [] }) {
  const flow = ORDER_STATUS[moduleType] ?? [];
  const logMap = {};
  statusLogs.forEach(l => { if (l.to_status && !logMap[l.to_status]) logMap[l.to_status] = l; });

  const currentIdx   = flow.indexOf(currentStatus);
  const isCancelled  = currentStatus === 'cancelled';
  const isTerminal   = ['picked_up', 'paid'].includes(currentStatus);

  return (
    <ol className="relative border-l-2 border-gray-200 ml-3 space-y-5 mt-2">
      {flow.map((status, idx) => {
        const isTerminalStatus = ['picked_up', 'paid'].includes(status);
        const isDone   = !isCancelled && (idx < currentIdx || (idx === currentIdx && isTerminalStatus));
        const isActive = !isCancelled && idx === currentIdx && !isTerminalStatus;
        const log      = logMap[status];

        return (
          <li key={status} className="ml-5">
            <span className={`absolute -left-[9px] w-4 h-4 rounded-full flex items-center justify-center
              ${isDone   ? 'bg-green-500' :
                isActive ? 'bg-brand-600 ring-4 ring-brand-100' :
                'bg-gray-200'}`}>
              {isDone && (
                <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            <p className={`text-sm leading-tight ${
              isActive ? 'font-bold text-brand-700' :
              isDone   ? 'text-gray-600' : 'text-gray-400'}`}>
              {ORDER_STATUS_LABEL[status] ?? status}
            </p>
            {log && (
              <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(log.created_at)}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function TrackingPage() {
  const { token }   = useParams();
  const [order, setOrder]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    axios.get(`${BASE_URL}/orders/track/${token}`)
      .then(r => setOrder(r.data.data))
      .catch(() => setError('Order tidak ditemukan. Periksa kode tracking Anda.'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <p className="text-5xl mb-4">🔍</p>
        <h1 className="font-bold text-gray-900 text-xl mb-2">Order Tidak Ditemukan</h1>
        <p className="text-gray-500 text-sm">{error}</p>
      </div>
    </div>
  );

  const isCancelled = order.status === 'cancelled';
  const isReady     = order.status === 'ready' || order.status === 'done';
  const isDone      = order.status === 'picked_up' || order.status === 'paid';

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-4 text-center">
        <p className="font-bold text-brand-600 text-lg">KasirKu</p>
        <p className="text-xs text-gray-400">Tracking Order</p>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-4">

        {/* Status banner */}
        {isReady && (
          <div className="bg-green-500 text-white rounded-2xl p-4 text-center animate-pulse">
            <p className="text-2xl mb-1">🎉</p>
            <p className="font-bold text-lg">Pesanan Siap Diambil!</p>
            <p className="text-sm opacity-90 mt-0.5">Silakan ke {order.tenant_name} untuk mengambil pesanan Anda</p>
          </div>
        )}
        {isDone && (
          <div className="bg-gray-700 text-white rounded-2xl p-4 text-center">
            <p className="text-2xl mb-1">✅</p>
            <p className="font-bold text-lg">Pesanan Selesai</p>
            <p className="text-sm opacity-80 mt-0.5">Terima kasih sudah menggunakan layanan kami!</p>
          </div>
        )}
        {isCancelled && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-center">
            <p className="text-2xl mb-1">❌</p>
            <p className="font-bold text-red-700">Pesanan Dibatalkan</p>
          </div>
        )}

        {/* Order info card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-gray-900 text-lg">{order.order_number}</p>
              <p className="text-xs text-gray-400">{order.tenant_name}</p>
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              isReady ? 'bg-green-100 text-green-700' :
              isDone  ? 'bg-gray-100 text-gray-600' :
              isCancelled ? 'bg-red-100 text-red-700' :
              'bg-blue-100 text-blue-700'}`}>
              {ORDER_STATUS_LABEL[order.status] ?? order.status}
            </span>
          </div>

          <div className="text-sm space-y-1.5 pt-1 border-t border-gray-100">
            {order.customer_name && (
              <div className="flex justify-between">
                <span className="text-gray-500">Pelanggan</span>
                <span className="font-medium text-gray-900">{order.customer_name}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">Total</span>
              <span className="font-bold text-gray-900">{formatRupiah(order.total_amount)}</span>
            </div>
            {order.scheduled_at && (
              <div className="flex justify-between">
                <span className="text-gray-500">Jadwal Ambil</span>
                <span className="text-gray-700">{formatDateTime(order.scheduled_at)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <h2 className="font-semibold text-sm text-gray-800 mb-3">Progress Pesanan</h2>
          {isCancelled ? (
            <p className="text-sm text-red-600">Pesanan ini telah dibatalkan.</p>
          ) : (
            <Timeline
              moduleType={order.module_type}
              currentStatus={order.status}
              statusLogs={order.status_logs}
            />
          )}
        </div>

      </main>
    </div>
  );
}
