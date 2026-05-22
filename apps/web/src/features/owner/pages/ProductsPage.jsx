import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';
import Input  from '@/components/ui/Input';

function CategoryModal({ cat, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(cat?.name ?? '');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (cat) await api.put(`/products/categories/${cat.id}`, { name });
      else     await api.post('/products/categories', { name });
      toast.success('Kategori disimpan');
      onSaved();
    } catch { toast.error('Gagal menyimpan kategori'); }
    finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900">{cat ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
        <Input label="Nama Kategori" value={name} onChange={e => setName(e.target.value)} placeholder="Minuman, Makanan, dll" autoFocus />
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button className="flex-1" loading={saving} onClick={save}>Simpan</Button>
        </div>
      </div>
    </div>
  );
}

function ProductModal({ product, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: product?.name ?? '',
    category_id: product?.category_id ?? '',
    sku: product?.sku ?? '',
    barcode: product?.barcode ?? '',
    price: product?.price ?? '',
    unit: product?.unit ?? 'pcs',
    stock_qty: product?.stock_qty ?? 0,
    min_stock: product?.min_stock ?? 0,
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price) || 0, stock_qty: parseFloat(form.stock_qty) || 0, min_stock: parseFloat(form.min_stock) || 0 };
      if (product) await api.put(`/products/${product.id}`, payload);
      else         await api.post('/products', payload);
      toast.success('Produk disimpan');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyimpan produk');
    } finally { setSaving(false); }
  }

  const UNITS = ['pcs', 'kg', 'liter', 'lusin', 'karton', 'pak', 'botol', 'dus'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="font-bold text-gray-900">{product ? 'Edit Produk' : 'Tambah Produk'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <form onSubmit={save} className="p-6 space-y-4">
          <Input label="Nama Produk *" value={form.name} onChange={set('name')} placeholder="Aqua 600ml" required />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
              <select value={form.category_id} onChange={set('category_id')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                <option value="">Tanpa Kategori</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Satuan</label>
              <select value={form.unit} onChange={set('unit')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Harga Jual (Rp) *" type="number" min="0" value={form.price} onChange={set('price')} placeholder="5000" required />
            {!product && <Input label="Stok Awal" type="number" min="0" value={form.stock_qty} onChange={set('stock_qty')} placeholder="0" />}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="SKU" value={form.sku} onChange={set('sku')} placeholder="AQ-600" />
            <Input label="Barcode" value={form.barcode} onChange={set('barcode')} placeholder="8991234567890" />
          </div>

          <Input label="Stok Minimum (alert)" type="number" min="0" value={form.min_stock} onChange={set('min_stock')}
            helper="Notifikasi muncul jika stok ≤ nilai ini" />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
            <Button type="submit" className="flex-1" loading={saving}>Simpan</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const toast = useToast();
  const [products,   setProducts]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [search,     setSearch]     = useState('');
  const [catFilter,  setCatFilter]  = useState('');
  const [loading,    setLoading]    = useState(true);
  const [showProduct, setShowProduct] = useState(null);  // null=closed, 'new', or product obj
  const [showCat,     setShowCat]     = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        api.get('/products', { params: { search: search || undefined, category_id: catFilter || undefined } }),
        api.get('/products/categories'),
      ]);
      setProducts(p.data.data);
      setCategories(c.data.data);
    } catch { toast.error('Gagal memuat produk'); }
    finally { setLoading(false); }
  }, [search, catFilter]);

  useEffect(() => { fetchAll(); }, [catFilter]);

  async function toggleActive(product) {
    try {
      await api.put(`/products/${product.id}`, { is_active: !product.is_active });
      fetchAll();
    } catch { toast.error('Gagal mengubah status'); }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Hapus produk "${product.name}"?`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      toast.success('Produk dihapus');
      fetchAll();
    } catch { toast.error('Gagal menghapus'); }
  }

  const lowStock = products.filter(p => p.is_active && p.min_stock > 0 && p.stock_qty <= p.min_stock);

  const [exporting, setExporting] = useState(false);
  async function handleExport() {
    setExporting(true);
    try {
      const res = await api.get('/reports/export/products', { responseType: 'blob' });
      const url  = URL.createObjectURL(res.data);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `produk_${Date.now()}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Gagal export'); }
    finally { setExporting(false); }
  }

  return (
    <div className="space-y-4 max-w-6xl">

      {lowStock.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2">
          <span className="text-amber-500 shrink-0 mt-0.5">⚠</span>
          <p className="text-sm text-amber-700">
            <strong>{lowStock.length} produk</strong> stok menipis: {lowStock.map(p => p.name).join(', ')}
          </p>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <input value={search} onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && fetchAll()}
          placeholder="Cari produk..."
          className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
          <option value="">Semua Kategori</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Button variant="secondary" size="sm" onClick={() => setShowCat('new')}>+ Kategori</Button>
        <Button variant="secondary" size="sm" loading={exporting} onClick={handleExport}>Export Excel</Button>
        <Button size="sm" onClick={() => setShowProduct('new')}>+ Produk</Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center text-gray-400 py-12 text-sm">Memuat...</div>
        ) : products.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <p className="text-3xl mb-3">📦</p>
            <p className="font-medium">Belum ada produk</p>
            <p className="text-sm mt-1">Klik <strong>+ Produk</strong> untuk menambahkan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 text-left">
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium text-right">Harga</th>
                  <th className="px-4 py-3 font-medium text-right">Stok</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map(p => {
                  const lowStk = p.is_active && p.min_stock > 0 && p.stock_qty <= p.min_stock;
                  return (
                    <tr key={p.id} className={!p.is_active ? 'opacity-50' : ''}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{p.name}</p>
                        {p.sku && <p className="text-xs text-gray-400">SKU: {p.sku}</p>}
                        {p.barcode && <p className="text-xs text-gray-400 font-mono">{p.barcode}</p>}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{p.category_name ?? '—'}</td>
                      <td className="px-4 py-3 text-right font-medium text-gray-900">{formatRupiah(p.price)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-medium ${lowStk ? 'text-red-600' : 'text-gray-900'}`}>
                          {Number(p.stock_qty).toLocaleString('id-ID')} {p.unit}
                        </span>
                        {lowStk && <p className="text-[10px] text-red-500">Stok menipis!</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {p.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => setShowProduct(p)} className="text-xs text-brand-600 hover:underline">Edit</button>
                          <button onClick={() => toggleActive(p)} className="text-xs text-gray-500 hover:underline">
                            {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button onClick={() => deleteProduct(p)} className="text-xs text-red-500 hover:underline">Hapus</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showProduct && (
        <ProductModal
          product={showProduct === 'new' ? null : showProduct}
          categories={categories}
          onClose={() => setShowProduct(null)}
          onSaved={() => { setShowProduct(null); fetchAll(); }}
        />
      )}
      {showCat && (
        <CategoryModal
          cat={showCat === 'new' ? null : showCat}
          onClose={() => setShowCat(null)}
          onSaved={() => { setShowCat(null); fetchAll(); }}
        />
      )}
    </div>
  );
}
