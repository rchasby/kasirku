import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import api from '@/lib/api';
import { formatRelative } from '@/lib/format';
import Spinner from '@/components/ui/Spinner';
import OrderCard from '../components/OrderCard';

const TERMINAL = new Set(['picked_up', 'paid', 'cancelled']);
const POLL_MS  = 10_000;

function getActiveStatuses(orderStatuses) {
  const flow = Array.isArray(orderStatuses) ? orderStatuses : [];
  return flow.filter(s => !TERMINAL.has(s));
}

export default function KasirHomePage() {
  const tenant       = useAuthStore(s => s.tenant);
  const moduleType   = tenant?.module_type ?? 'laundry';
  const orderStatuses = tenant?.order_statuses;

  const [orders, setOrders]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const timerRef = useRef(null);

  const statusParam = getActiveStatuses(orderStatuses).join(',');

  const fetchOrders = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await api.get('/orders', { params: { status: statusParam, limit: 100 } });
      setOrders(res.data.data);
      setLastUpdated(new Date());
    } catch {
      // keep stale data on background refresh failure
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [statusParam]);

  useEffect(() => {
    fetchOrders(true);
    timerRef.current = setInterval(() => fetchOrders(false), POLL_MS);
    return () => clearInterval(timerRef.current);
  }, [fetchOrders]);

  const readyOrders      = orders.filter(o => o.status === 'ready' || o.status === 'done');
  const inProgressOrders = orders.filter(o => o.status !== 'ready' && o.status !== 'done');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* Header bar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">
            {orders.length > 0 ? `${orders.length} order aktif` : 'Tidak ada order aktif'}
          </span>
          {readyOrders.length > 0 && (
            <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full">
              {readyOrders.length} siap diambil
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-gray-400 hidden sm:block">
              Diperbarui {formatRelative(lastUpdated.toISOString())}
            </span>
          )}
          <button
            onClick={() => fetchOrders(false)}
            className="text-xs text-brand-600 hover:text-brand-700 font-medium"
          >
            ↻ Refresh
          </button>
          <Link
            to="/kasir/order/new"
            className="bg-brand-600 text-white text-sm font-medium px-4 py-2 rounded-lg
              hover:bg-brand-700 transition-colors"
          >
            + Order Baru
          </Link>
        </div>
      </div>

      {/* Empty state */}
      {orders.length === 0 && (
        <div className="flex flex-col items-center justify-center h-56 text-gray-400 bg-white rounded-xl border border-gray-200">
          <p className="text-4xl mb-3">📋</p>
          <p className="font-medium text-gray-500">Tidak ada order aktif</p>
          <p className="text-sm mt-1">Tekan <strong>+ Order Baru</strong> untuk mulai</p>
        </div>
      )}

      {/* Siap diambil — highlighted section */}
      {readyOrders.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-2 flex items-center gap-1">
            <span>✅</span> Siap Diambil ({readyOrders.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {readyOrders.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                moduleType={moduleType}
                orderStatuses={orderStatuses}
                onUpdated={() => fetchOrders(false)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Dalam proses */}
      {inProgressOrders.length > 0 && (
        <section>
          {readyOrders.length > 0 && (
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Dalam Proses ({inProgressOrders.length})
            </h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {inProgressOrders.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                moduleType={moduleType}
                orderStatuses={orderStatuses}
                onUpdated={() => fetchOrders(false)}
              />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
