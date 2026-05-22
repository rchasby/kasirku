import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate, formatRelative } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/constants';
import Input from '@/components/ui/Input';
import Spinner from '@/components/ui/Spinner';
import Button from '@/components/ui/Button';
import { Link } from 'react-router-dom';

function CustomerDrawer({ customer, onClose }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/customers/${customer.id}/orders`)
      .then(r => setOrders(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [customer.id]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      <div className="fixed inset-0 bg-black/30" />
      <div
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <p className="font-semibold text-gray-900">{customer.name}</p>
            <p className="text-sm text-gray-500">{customer.phone}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 p-4 border-b border-gray-100">
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-gray-900">{customer.total_orders}</p>
            <p className="text-xs text-gray-500">Total Order</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-gray-900">{formatRupiah(customer.total_spend)}</p>
            <p className="text-xs text-gray-500">Total Belanja</p>
          </div>
        </div>

        {/* Address */}
        {customer.address && (
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="text-xs text-gray-500 mb-0.5">Alamat</p>
            <p className="text-sm text-gray-700">{customer.address}</p>
          </div>
        )}

        {/* Order history */}
        <div className="flex-1 overflow-y-auto p-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Riwayat Order</h3>
          {loading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : orders.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">Belum ada order</p>
          ) : (
            <ul className="space-y-2">
              {orders.map(o => (
                <li key={o.id}>
                  <Link to={`/owner/orders/${o.id}`} onClick={onClose}
                    className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
                    <div>
                      <p className="font-medium text-sm text-brand-600">{o.order_number}</p>
                      <p className="text-xs text-gray-400">{formatDate(o.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm text-gray-900">{formatRupiah(o.total_amount)}</p>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                        o.status === 'ready' || o.status === 'done' ? 'bg-green-100 text-green-700' :
                        o.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        'bg-blue-100 text-blue-700'}`}>
                        {ORDER_STATUS_LABEL[o.status] ?? o.status}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [selected, setSelected]   = useState(null);

  const PAGE_SIZE = 20;

  const fetchCustomers = useCallback(async (p = 1, q = search) => {
    setLoading(true);
    try {
      const res = await api.get('/customers', { params: { search: q || undefined, page: p, limit: PAGE_SIZE } });
      setCustomers(res.data.data);
      setTotal(res.data.meta.total);
      setPage(p);
    } catch {
    } finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchCustomers(1); }, []);

  function handleSearch(e) {
    e.preventDefault();
    fetchCustomers(1, search);
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-4 max-w-4xl">

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          placeholder="Cari nama atau nomor HP..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          wrapperClassName="flex-1"
        />
        <Button type="submit" variant="outline">Cari</Button>
        {search && (
          <Button type="button" variant="ghost" onClick={() => { setSearch(''); fetchCustomers(1, ''); }}>
            Reset
          </Button>
        )}
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <p className="text-sm text-gray-500">{total} pelanggan</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : customers.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">Tidak ada pelanggan ditemukan</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100 text-left">
                  <th className="px-4 py-2 font-medium">Nama</th>
                  <th className="py-2 font-medium">No HP</th>
                  <th className="py-2 font-medium text-right">Order</th>
                  <th className="py-2 font-medium text-right">Total Belanja</th>
                  <th className="py-2 font-medium text-right pr-4">Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {customers.map(c => (
                  <tr key={c.id}
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => setSelected(c)}>
                    <td className="px-4 py-3 font-medium text-gray-900">{c.name}</td>
                    <td className="py-3 text-gray-600">{c.phone}</td>
                    <td className="py-3 text-right text-gray-700 font-medium">{c.total_orders}</td>
                    <td className="py-3 text-right font-semibold text-gray-900">{formatRupiah(c.total_spend)}</td>
                    <td className="py-3 text-right text-xs text-gray-400 pr-4">{formatDate(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Hal. {page} / {totalPages}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => fetchCustomers(page - 1)}>← Prev</Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => fetchCustomers(page + 1)}>Next →</Button>
            </div>
          </div>
        )}
      </div>

      {selected && <CustomerDrawer customer={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
