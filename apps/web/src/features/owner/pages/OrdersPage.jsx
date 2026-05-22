import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { ORDER_STATUS, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@/lib/constants';
import { formatRupiah, formatDateTime } from '@/lib/format';
import Spinner from '@/components/ui/Spinner';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';

const PAGE_SIZE = 20;

export default function OrdersPage() {
  const tenant     = useAuthStore(s => s.tenant);
  const moduleType = tenant?.module_type ?? 'laundry';

  const [orders, setOrders]     = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);

  const [status, setStatus]   = useState('');
  const [from, setFrom]       = useState('');
  const [to, setTo]           = useState('');

  const statusOptions = [
    { value: '', label: 'Semua Status' },
    ...[...ORDER_STATUS[moduleType] ?? [], ...ORDER_STATUS.universal ?? []].map(s => ({
      value: s, label: ORDER_STATUS_LABEL[s] ?? s,
    })),
  ];

  const fetch = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const params = { page: p, limit: PAGE_SIZE };
      if (status) params.status = status;
      if (from)   params.from   = from;
      if (to)     params.to     = to + 'T23:59:59';
      const res = await api.get('/orders', { params });
      setOrders(res.data.data);
      setTotal(res.data.meta.total);
      setPage(p);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [status, from, to]);

  useEffect(() => { fetch(1); }, [fetch]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4 max-w-5xl">

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <Select
            label="Status"
            options={statusOptions}
            value={status}
            onChange={e => setStatus(e.target.value)}
            wrapperClassName="w-44"
          />
          <Input label="Dari Tanggal" type="date" value={from}
            onChange={e => setFrom(e.target.value)} wrapperClassName="w-40" />
          <Input label="Sampai Tanggal" type="date" value={to}
            onChange={e => setTo(e.target.value)} wrapperClassName="w-40" />
          <Button variant="outline" size="md" onClick={() => { setStatus(''); setFrom(''); setTo(''); }}>
            Reset
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-gray-500">{total} order ditemukan</p>
          <Link to="/kasir/order/new"
            className="text-sm font-medium bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700 transition-colors">
            + Order Baru
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : orders.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">Tidak ada order</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                  <th className="pb-2 font-medium">Nomor</th>
                  <th className="pb-2 font-medium">Pelanggan</th>
                  <th className="pb-2 font-medium">Kasir</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Bayar</th>
                  <th className="pb-2 font-medium text-right">Total</th>
                  <th className="pb-2 font-medium text-right">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="py-2.5">
                      <Link to={`/owner/orders/${o.id}`} className="font-medium text-brand-600 hover:underline">
                        {o.order_number}
                      </Link>
                    </td>
                    <td className="py-2.5 text-gray-700">{o.customer_name ?? <span className="text-gray-400">Walk-in</span>}</td>
                    <td className="py-2.5 text-gray-500 text-xs">{o.kasir_name ?? '—'}</td>
                    <td className="py-2.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                        o.status === 'ready' || o.status === 'done' ? 'bg-green-100 text-green-700' :
                        o.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        o.status === 'on_hold'   ? 'bg-yellow-100 text-yellow-700' :
                        'bg-blue-100 text-blue-700'}`}>
                        {ORDER_STATUS_LABEL[o.status] ?? o.status}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        o.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                        {PAYMENT_STATUS_LABEL[o.payment_status] ?? o.payment_status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-medium">{formatRupiah(o.total_amount)}</td>
                    <td className="py-2.5 text-right text-xs text-gray-400">{formatDateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              Hal. {page} dari {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => fetch(page - 1)}>← Prev</Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => fetch(page + 1)}>Next →</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
