import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';

const TYPE_LABEL = { in: 'Masuk', out: 'Keluar', adjustment: 'Penyesuaian' };
const TYPE_COLOR = {
  in:         'bg-green-100 text-green-700',
  out:        'bg-red-100 text-red-700',
  adjustment: 'bg-yellow-100 text-yellow-700',
};

function AddStockModal({ product, onClose, onSaved }) {
  const toast = useToast();
  const [qty,    setQty]    = useState('');
  const [note,   setNote]   = useState('');
  const [mode,   setMode]   = useState('in');   // 'in' | 'adjust'
  const [saving, setSaving] = useState(false);

  async function save() {
    const n = parseFloat(qty);
    if (!n || n <= 0) { toast.error('Masukkan jumlah yang valid'); return; }
    setSaving(true);
    try {
      if (mode === 'in') {
        await api.post(`/products/${product.id}/stock/add`, { qty: n, note: note || undefined });
      } else {
        await api.post(`/products/${product.id}/stock/adjust`, { qty: n, note: note || undefined });
      }
      toast.success('Stok diperbarui');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal memperbarui stok');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Update Stok — {product.name}</h2>
        <p className="text-sm text-gray-500">Stok saat ini: <strong>{Number(product.stock_qty).toLocaleString('id-ID')} {product.unit}</strong></p>

        <div className="flex gap-2">
          {['in','adjust'].map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                mode === m ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600'
              }`}>
              {m === 'in' ? '+ Stok Masuk' : '⟳ Penyesuaian'}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {mode === 'in' ? 'Jumlah yang masuk' : 'Stok aktual sekarang'}
          </label>
          <input type="number" min="0" value={qty} onChange={e => setQty(e.target.value)}
            placeholder={mode === 'in' ? 'mis. 24' : 'mis. 100'}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan (opsional)</label>
          <input value={note} onChange={e => setNote(e.target.value)}
            placeholder="Restok dari supplier, opname, dll"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>

        <div className="flex gap-3 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button className="flex-1" loading={saving} onClick={save}>Simpan</Button>
        </div>
      </div>
    </div>
  );
}

export default function StockPage() {
  const toast = useToast();
  const [products,   setProducts]   = useState([]);
  const [movements,  setMovements]  = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [tab,        setTab]        = useState('products');
  const [selected,   setSelected]   = useState(null);
  const [loading,    setLoading]    = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, m] = await Promise.all([
        api.get('/products', { params: { active: 'true' } }),
        api.get('/products/stock/movements', { params: { type: typeFilter || undefined, limit: 200 } }),
      ]);
      setProducts(p.data.data);
      setMovements(m.data.data);
    } catch { toast.error('Gagal memuat data stok'); }
    finally { setLoading(false); }
  }, [typeFilter]);

  useEffect(() => { fetchAll(); }, [typeFilter]);

  const lowStock = products.filter(p => p.min_stock > 0 && p.stock_qty <= p.min_stock);

  const [exporting, setExporting] = useState(false);
  async function handleExport(endpoint, filename) {
    setExporting(true);
    try {
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url  = URL.createObjectURL(res.data);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Gagal export'); }
    finally { setExporting(false); }
  }

  return (
    <div className="space-y-4 max-w-5xl">

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {[['products','Daftar Stok'],['movements','Riwayat']].map(([k,l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === k ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-semibold text-gray-800">
              {products.length} produk{lowStock.length > 0 && <span className="ml-2 text-xs font-medium text-red-600">({lowStock.length} menipis)</span>}
            </p>
            <Button variant="secondary" size="sm" loading={exporting}
              onClick={() => handleExport('/reports/export/products', `stok_produk_${Date.now()}.xlsx`)}>
              Export Excel
            </Button>
          </div>
          {loading ? (
            <div className="text-center text-gray-400 py-12 text-sm">Memuat...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 text-left">
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium text-right">Stok</th>
                  <th className="px-4 py-3 font-medium text-right">Min</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map(p => {
                  const low = p.min_stock > 0 && p.stock_qty <= p.min_stock;
                  return (
                    <tr key={p.id} className={low ? 'bg-red-50' : ''}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{p.name}</p>
                        {p.category_name && <p className="text-xs text-gray-400">{p.category_name}</p>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-semibold ${low ? 'text-red-600' : 'text-gray-900'}`}>
                          {Number(p.stock_qty).toLocaleString('id-ID')} {p.unit}
                        </span>
                        {low && <span className="ml-1 text-[10px] text-red-500 font-medium">MENIPIS</span>}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 text-xs">
                        {p.min_stock > 0 ? `${Number(p.min_stock).toLocaleString('id-ID')} ${p.unit}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => setSelected(p)}
                          className="text-xs font-medium text-brand-600 hover:underline">
                          Update Stok
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'movements' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            {['','in','out','adjustment'].map(t => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  typeFilter === t ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}>
                {t === '' ? 'Semua' : TYPE_LABEL[t]}
              </button>
            ))}
            <div className="ml-auto">
              <Button variant="secondary" size="sm" loading={exporting}
                onClick={() => handleExport(`/reports/export/stock${typeFilter ? `?type=${typeFilter}` : ''}`, `riwayat_stok_${Date.now()}.xlsx`)}>
                Export Excel
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {loading ? (
              <div className="text-center text-gray-400 py-12 text-sm">Memuat...</div>
            ) : movements.length === 0 ? (
              <div className="text-center text-gray-400 py-12 text-sm">Belum ada riwayat stok</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr className="text-xs text-gray-500 text-left">
                    <th className="px-4 py-3 font-medium">Produk</th>
                    <th className="px-4 py-3 font-medium">Tipe</th>
                    <th className="px-4 py-3 font-medium text-right">Jumlah</th>
                    <th className="px-4 py-3 font-medium text-right">Sebelum → Sesudah</th>
                    <th className="px-4 py-3 font-medium">Keterangan</th>
                    <th className="px-4 py-3 font-medium">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {movements.map(m => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-medium text-gray-900">{m.product_name}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLOR[m.type]}`}>
                          {TYPE_LABEL[m.type]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {m.type === 'out' ? '-' : '+'}{Math.abs(Number(m.qty)).toLocaleString('id-ID')} {m.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500 text-xs">
                        {Number(m.stock_before).toLocaleString('id-ID')} → {Number(m.stock_after).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{m.note ?? '—'}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                        {formatDateTime(m.created_at)}
                        {m.created_by_name && <p>{m.created_by_name}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {selected && (
        <AddStockModal
          product={selected}
          onClose={() => setSelected(null)}
          onSaved={() => { setSelected(null); fetchAll(); }}
        />
      )}
    </div>
  );
}
