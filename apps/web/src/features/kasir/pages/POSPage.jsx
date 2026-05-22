import { useState, useEffect, useRef, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import useAuthStore from '@/store/authStore';

const PAYMENT_METHODS = [
  { value: 'cash',     label: 'Tunai',    icon: '💵' },
  { value: 'transfer', label: 'Transfer', icon: '🏦' },
  { value: 'qris',     label: 'QRIS',     icon: '📱' },
];

const PRINT_STYLE = `
  @media print {
    body > *:not(#struk-print) { display: none !important; }
    #struk-print { display: block !important; position: static; width: 72mm; margin: 0 auto; font-family: monospace; font-size: 11px; }
    #struk-print .no-print { display: none !important; }
  }
  #struk-print { display: none; }
`;

function Receipt({ order, onClose, tenantName }) {
  function handlePrint() {
    window.print();
  }

  const now = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });

  return (
    <>
      <style>{PRINT_STYLE}</style>

      {/* Print area — hidden on screen, visible on print */}
      <div id="struk-print">
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <strong style={{ fontSize: 13 }}>{tenantName}</strong>
          <div>══════════════════════</div>
          <div>{order.order_number}</div>
          <div>{now}</div>
          <div>══════════════════════</div>
        </div>
        {order.items.map((item, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{item.service_name} ×{item.quantity}</span>
            <span>{parseInt(item.subtotal).toLocaleString('id-ID')}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px dashed #000', marginTop: 6, paddingTop: 6, display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
          <span>TOTAL</span>
          <span>Rp {parseInt(order.total_amount).toLocaleString('id-ID')}</span>
        </div>
        <div style={{ textAlign: 'center', marginTop: 10, fontSize: 10 }}>
          Terima kasih sudah berbelanja!<br />
          ══════════════════════
        </div>
      </div>

      {/* Modal UI */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 no-print">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">✅</span>
            </div>
            <h2 className="font-bold text-gray-900 text-lg">Transaksi Berhasil</h2>
            <p className="text-sm text-gray-500 mt-1">{order.order_number}</p>
          </div>

          <div className="border-t border-b border-dashed border-gray-200 py-3 space-y-2">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-gray-700">{item.service_name} × {item.quantity}</span>
                <span className="font-medium">{formatRupiah(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between font-bold text-gray-900">
            <span>Total</span>
            <span className="text-lg">{formatRupiah(order.total_amount)}</span>
          </div>

          <p className="text-center text-xs text-gray-400">{now}</p>

          <div className="flex gap-2">
            <button onClick={handlePrint}
              className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-medium text-sm hover:bg-gray-50 transition-colors">
              🖨️ Cetak Struk
            </button>
            <button onClick={onClose}
              className="flex-1 py-2.5 bg-brand-600 text-white rounded-xl font-medium text-sm hover:bg-brand-700 transition-colors">
              Transaksi Baru
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function POSPage() {
  const toast      = useToast();
  const tenant     = useAuthStore(s => s.tenant);
  const barcodeRef = useRef(null);

  const [products,   setProducts]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [catFilter,  setCatFilter]  = useState('');
  const [search,     setSearch]     = useState('');
  const [cart,       setCart]       = useState([]);
  const [payMethod,     setPayMethod]     = useState('cash');
  const [cashInput,     setCashInput]     = useState('');
  const [discountType,  setDiscountType]  = useState('percent');
  const [discountInput, setDiscountInput] = useState('');
  const [loading,       setLoading]       = useState(true);
  const [checking,      setChecking]      = useState(false);
  const [receipt,       setReceipt]       = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        api.get('/products', { params: { active: 'true', category_id: catFilter || undefined } }),
        api.get('/products/categories'),
      ]);
      setProducts(p.data.data);
      setCategories(c.data.data);
    } catch { toast.error('Gagal memuat produk'); }
    finally { setLoading(false); }
  }, [catFilter]);

  useEffect(() => { fetchProducts(); }, [catFilter]);

  // Barcode scan handler
  async function handleBarcodeSearch(barcode) {
    if (!barcode.trim()) return;
    try {
      const res = await api.get(`/products/barcode/${barcode.trim()}`);
      addToCart(res.data.data);
      setSearch('');
    } catch {
      toast.error('Produk tidak ditemukan untuk barcode ini');
    }
  }

  function addToCart(product) {
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      const totalInCart = existing ? existing.qty + 1 : 1;
      if (totalInCart > product.stock_qty) {
        toast.error(`Stok ${product.name} tidak cukup (${product.stock_qty} ${product.unit})`);
        return prev;
      }
      if (existing) {
        return prev.map(i => i.product_id === product.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, {
        product_id: product.id,
        name:       product.name,
        price:      parseFloat(product.price),
        unit:       product.unit,
        stock_qty:  parseFloat(product.stock_qty),
        qty:        1,
      }];
    });
  }

  function updateQty(productId, delta) {
    setCart(prev => prev
      .map(i => {
        if (i.product_id !== productId) return i;
        const newQty = i.qty + delta;
        if (newQty > i.stock_qty) { toast.error('Melebihi stok'); return i; }
        return newQty <= 0 ? null : { ...i, qty: newQty };
      })
      .filter(Boolean)
    );
  }

  function removeItem(productId) {
    setCart(prev => prev.filter(i => i.product_id !== productId));
  }

  const subtotal       = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const dVal           = parseFloat(discountInput) || 0;
  const discountAmount = discountType === 'percent'
    ? Math.round(subtotal * Math.min(dVal, 100) / 100)
    : Math.min(dVal, subtotal);
  const total  = subtotal - discountAmount;
  const cash   = parseFloat(cashInput) || 0;
  const change = payMethod === 'cash' ? cash - total : 0;

  const filtered = products.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  );

  async function handleCheckout() {
    if (!cart.length) { toast.error('Keranjang kosong'); return; }
    if (payMethod === 'cash' && cash < total) { toast.error('Uang tidak cukup'); return; }
    setChecking(true);
    try {
      const res = await api.post('/products/pos/checkout', {
        items: cart.map(i => ({ product_id: i.product_id, qty: i.qty })),
        payment_method: payMethod,
        discount_type:  dVal > 0 ? discountType : undefined,
        discount_value: dVal > 0 ? dVal : undefined,
      });
      setReceipt(res.data.data);
      setCart([]);
      setCashInput('');
      setDiscountInput('');
      fetchProducts(); // refresh stok
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Transaksi gagal');
    } finally { setChecking(false); }
  }

  function clearReceipt() {
    setReceipt(null);
    barcodeRef.current?.focus();
  }

  return (
    <div className="flex h-full gap-4 min-h-0">

      {/* ── Kiri: Produk ── */}
      <div className="flex-1 flex flex-col min-w-0 space-y-3">

        {/* Search + Barcode */}
        <div className="flex gap-2">
          <input
            ref={barcodeRef}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleBarcodeSearch(search);
            }}
            placeholder="🔍 Cari produk atau scan barcode lalu Enter..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            autoFocus
          />
        </div>

        {/* Category filter */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button onClick={() => setCatFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              catFilter === '' ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>Semua</button>
          {categories.map(c => (
            <button key={c.id} onClick={() => setCatFilter(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                catFilter === c.id ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}>{c.name}</button>
          ))}
        </div>

        {/* Product grid */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">Memuat produk...</div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filtered.map(p => {
                const inCart    = cart.find(i => i.product_id === p.id);
                const noStock   = p.stock_qty <= 0;
                return (
                  <button
                    key={p.id}
                    onClick={() => !noStock && addToCart(p)}
                    disabled={noStock}
                    className={`relative bg-white rounded-xl border-2 p-3 text-left transition-all flex flex-col gap-1 ${
                      noStock    ? 'opacity-40 cursor-not-allowed border-gray-100' :
                      inCart     ? 'border-brand-400 bg-brand-50 shadow-sm' :
                                   'border-gray-200 hover:border-brand-300 hover:shadow-sm'
                    }`}
                  >
                    <p className="text-xs font-semibold text-gray-800 leading-snug line-clamp-2">{p.name}</p>
                    <p className="text-sm font-bold text-brand-700 mt-auto">{formatRupiah(p.price)}</p>
                    <p className={`text-[10px] ${noStock ? 'text-red-500' : 'text-gray-400'}`}>
                      {noStock ? 'Habis' : `Stok: ${Number(p.stock_qty).toLocaleString('id-ID')} ${p.unit}`}
                    </p>
                    {inCart && (
                      <span className="absolute top-2 right-2 bg-brand-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        ×{inCart.qty}
                      </span>
                    )}
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="col-span-full text-center text-gray-400 py-16 text-sm">
                  Tidak ada produk ditemukan
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Kanan: Keranjang + Bayar ── */}
      <div className="w-72 lg:w-80 flex flex-col bg-white rounded-xl border border-gray-200 shrink-0">

        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900 text-sm">Keranjang ({cart.length} item)</h2>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm py-12">
              <span className="text-3xl mb-2">🛒</span>
              <p>Keranjang kosong</p>
              <p className="text-xs mt-1">Klik produk untuk menambahkan</p>
            </div>
          ) : cart.map(item => (
            <div key={item.product_id} className="px-4 py-3">
              <div className="flex justify-between items-start gap-2">
                <p className="text-xs font-medium text-gray-900 leading-snug flex-1">{item.name}</p>
                <button onClick={() => removeItem(item.product_id)} className="text-gray-300 hover:text-red-400 text-xs shrink-0">✕</button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(item.product_id, -1)}
                    className="w-6 h-6 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold flex items-center justify-center">−</button>
                  <span className="text-sm font-semibold w-6 text-center">{item.qty}</span>
                  <button onClick={() => updateQty(item.product_id, +1)}
                    className="w-6 h-6 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold flex items-center justify-center">+</button>
                </div>
                <span className="text-sm font-bold text-gray-900">{formatRupiah(item.price * item.qty)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Payment section */}
        <div className="border-t border-gray-200 p-4 space-y-3">

          {/* Diskon */}
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-xs text-gray-500 flex-1">Diskon</span>
              <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
                {['percent', 'fixed'].map(t => (
                  <button key={t} type="button" onClick={() => { setDiscountType(t); setDiscountInput(''); }}
                    className={`px-2 py-1 font-medium transition-colors ${discountType === t ? 'bg-brand-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                    {t === 'percent' ? '%' : 'Rp'}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number" min="0" value={discountInput}
              onChange={e => setDiscountInput(e.target.value)}
              placeholder={discountType === 'percent' ? 'Contoh: 10 (%)' : 'Contoh: 5000'}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Subtotal / diskon / total */}
          {discountAmount > 0 ? (
            <div className="space-y-1">
              <div className="flex justify-between text-sm text-gray-500">
                <span>Subtotal</span><span>{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-green-600 font-medium">
                <span>Diskon {discountType === 'percent' ? `${dVal}%` : ''}</span>
                <span>−{formatRupiah(discountAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-100">
                <span>Total</span>
                <span className="text-lg text-brand-700">{formatRupiah(total)}</span>
              </div>
            </div>
          ) : (
            <div className="flex justify-between font-bold text-gray-900">
              <span>Total</span>
              <span className="text-lg text-brand-700">{formatRupiah(total)}</span>
            </div>
          )}

          {/* Payment method */}
          <div className="grid grid-cols-3 gap-1.5">
            {PAYMENT_METHODS.map(m => (
              <button key={m.value} onClick={() => setPayMethod(m.value)}
                className={`py-2 rounded-lg text-xs font-medium transition-colors border-2 ${
                  payMethod === m.value ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}>
                {m.icon} {m.label}
              </button>
            ))}
          </div>

          {/* Cash input */}
          {payMethod === 'cash' && (
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Uang diterima</label>
              <input type="number" value={cashInput} onChange={e => setCashInput(e.target.value)}
                placeholder="0"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
              {cash >= total && cash > 0 && (
                <p className="text-xs text-green-600 font-medium mt-1">
                  Kembalian: {formatRupiah(change)}
                </p>
              )}
            </div>
          )}

          <button
            onClick={handleCheckout}
            disabled={checking || !cart.length || (payMethod === 'cash' && cash < total)}
            className="w-full py-3 bg-brand-600 text-white rounded-xl font-semibold text-sm hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {checking ? 'Memproses...' : `Bayar ${formatRupiah(total)}`}
          </button>

          {cart.length > 0 && (
            <button onClick={() => setCart([])}
              className="w-full py-2 text-xs text-gray-400 hover:text-red-500 transition-colors">
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {receipt && <Receipt order={receipt} onClose={clearReceipt} tenantName={tenant?.name ?? 'Toko'} />}
    </div>
  );
}
