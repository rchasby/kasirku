import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';

const MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const STATUS_COLOR = {
  unpaid:  'bg-yellow-100 text-yellow-700',
  overdue: 'bg-red-100 text-red-700',
};

const PRINT_STYLE = `
  @media print {
    body > *:not(#kwitansi-print) { display: none !important; }
    #kwitansi-print { display: block !important; position: static; width: 72mm; margin: 0 auto; font-family: monospace; font-size: 11px; }
  }
  #kwitansi-print { display: none; }
`;

function Kwitansi({ invoice, tenantName, onClose }) {
  const now = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
  return (
    <>
      <style>{PRINT_STYLE}</style>
      {/* Hidden print view */}
      <div id="kwitansi-print">
        <p style={{textAlign:'center',fontWeight:'bold'}}>{tenantName}</p>
        <p style={{textAlign:'center'}}>KWITANSI PEMBAYARAN SEWA</p>
        <p>{'─'.repeat(32)}</p>
        <p>No   : {invoice.invoice_number}</p>
        <p>Nama : {invoice.resident_name}</p>
        <p>Kamar: {invoice.room_number}</p>
        <p>Bulan: {MONTHS[invoice.period_month-1]} {invoice.period_year}</p>
        <p>{'─'.repeat(32)}</p>
        <p>Sewa : {formatRupiah(invoice.amount)}</p>
        {parseFloat(invoice.extra_charges) > 0 && (
          <p>Biaya Tambahan: {formatRupiah(invoice.extra_charges)}</p>
        )}
        {parseFloat(invoice.discount) > 0 && (
          <p>Diskon: -{formatRupiah(invoice.discount)}</p>
        )}
        <p style={{fontWeight:'bold'}}>TOTAL: {formatRupiah(invoice.total_amount)}</p>
        <p>Bayar: {invoice.payment_method?.toUpperCase()}</p>
        <p>{'─'.repeat(32)}</p>
        <p style={{textAlign:'center'}}>{now}</p>
        <p style={{textAlign:'center'}}>Terima kasih!</p>
      </div>

      {/* Screen modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
          <div className="text-center">
            <p className="text-3xl mb-2">✅</p>
            <h2 className="font-bold text-gray-900">Pembayaran Berhasil!</h2>
          </div>
          <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-gray-500">Penghuni</span><span className="font-medium">{invoice.resident_name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Kamar</span><span className="font-medium">No. {invoice.room_number}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Periode</span><span className="font-medium">{MONTHS[invoice.period_month-1]} {invoice.period_year}</span></div>
            <div className="flex justify-between border-t border-gray-200 pt-1.5 mt-1.5">
              <span className="font-semibold">Total</span>
              <span className="font-bold text-brand-600">{formatRupiah(invoice.total_amount)}</span>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => window.print()}>🖨️ Cetak Kwitansi</Button>
            <Button className="flex-1" onClick={onClose}>Selesai</Button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function KostKasirPage() {
  const toast = useToast();
  const [residents,     setResidents]     = useState([]);
  const [selected,      setSelected]      = useState(null);
  const [invoices,      setInvoices]      = useState([]);
  const [loadingRes,    setLoadingRes]    = useState(true);
  const [loadingInv,    setLoadingInv]    = useState(false);
  const [payTarget,     setPayTarget]     = useState(null);
  const [payMethod,     setPayMethod]     = useState('cash');
  const [paying,        setPaying]        = useState(false);
  const [paidInvoice,   setPaidInvoice]   = useState(null);
  const [search,        setSearch]        = useState('');

  useEffect(() => {
    api.get('/kost/residents', { params: { active: 'true' } })
      .then(r => setResidents(r.data.data))
      .catch(() => toast.error('Gagal memuat penghuni'))
      .finally(() => setLoadingRes(false));
  }, []);

  const loadInvoices = useCallback(async (residentId) => {
    setLoadingInv(true);
    setInvoices([]);
    try {
      const res = await api.get(`/kost/residents/${residentId}/invoices/unpaid`);
      setInvoices(res.data.data);
    } catch { toast.error('Gagal memuat tagihan'); }
    finally { setLoadingInv(false); }
  }, []);

  function selectResident(r) {
    setSelected(r);
    setPayTarget(null);
    loadInvoices(r.id);
  }

  async function confirmPay() {
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await api.post(`/kost/invoices/${payTarget.id}/pay`, { payment_method: payMethod });
      setPaidInvoice(res.data.data);
      setPayTarget(null);
      loadInvoices(selected.id);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal');
    } finally { setPaying(false); }
  }

  const filtered = residents.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    (r.room_number && r.room_number.includes(search))
  );

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Kiri: pilih penghuni */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col" style={{maxHeight:'70vh'}}>
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-semibold text-gray-800 mb-2">Pilih Penghuni</p>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Cari nama atau no kamar..."
              className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <div className="overflow-y-auto flex-1">
            {loadingRes ? (
              <div className="text-center text-gray-400 py-8 text-sm">Memuat...</div>
            ) : filtered.length === 0 ? (
              <div className="text-center text-gray-400 py-8 text-sm">Tidak ada penghuni aktif</div>
            ) : (
              filtered.map(r => (
                <button key={r.id} onClick={() => selectResident(r)}
                  className={`w-full px-4 py-3 text-left border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                    selected?.id === r.id ? 'bg-brand-50 border-l-4 border-l-brand-500' : ''
                  }`}>
                  <p className="font-medium text-sm text-gray-900">{r.name}</p>
                  <p className="text-xs text-gray-400">Kamar {r.room_number ?? '—'} · Tgl {r.due_day}</p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Kanan: tagihan */}
        <div className="lg:col-span-3 space-y-3">
          {!selected ? (
            <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center" style={{minHeight:'200px'}}>
              <div className="text-center text-gray-400">
                <p className="text-3xl mb-2">💰</p>
                <p className="text-sm">Pilih penghuni untuk melihat tagihan</p>
              </div>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
                <p className="font-semibold text-gray-900">{selected.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">Kamar {selected.room_number ?? '—'} · {selected.room_type ?? ''}</p>
              </div>

              {loadingInv ? (
                <div className="bg-white rounded-xl border border-gray-200 text-center text-gray-400 py-10 text-sm">Memuat tagihan...</div>
              ) : invoices.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 text-center text-gray-400 py-10">
                  <p className="text-2xl mb-2">✅</p>
                  <p className="text-sm font-medium">Semua tagihan lunas</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {invoices.map(inv => (
                    <div key={inv.id}
                      className={`bg-white rounded-xl border-2 p-4 transition-colors ${
                        payTarget?.id === inv.id ? 'border-brand-400' : 'border-gray-200'
                      }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-gray-900">{MONTHS[inv.period_month-1]} {inv.period_year}</p>
                          <p className="text-xs text-gray-400 font-mono">{inv.invoice_number}</p>
                          <p className="text-xs text-gray-500 mt-1">Jatuh tempo: {formatDate(inv.due_date)}</p>
                          {parseFloat(inv.extra_charges) > 0 && (
                            <p className="text-xs text-gray-500">+{formatRupiah(inv.extra_charges)} biaya tambahan</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900">{formatRupiah(inv.total_amount)}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[inv.status]}`}>
                            {inv.status === 'overdue' ? 'Jatuh Tempo' : 'Belum Lunas'}
                          </span>
                        </div>
                      </div>
                      <button onClick={() => setPayTarget(payTarget?.id === inv.id ? null : inv)}
                        className={`mt-3 w-full py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          payTarget?.id === inv.id
                            ? 'bg-brand-600 text-white'
                            : 'border border-brand-300 text-brand-600 hover:bg-brand-50'
                        }`}>
                        {payTarget?.id === inv.id ? '✓ Dipilih' : 'Bayar Tagihan Ini'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Payment panel */}
              {payTarget && (
                <div className="bg-brand-50 rounded-xl border border-brand-200 p-4 space-y-3">
                  <p className="text-sm font-semibold text-brand-800">
                    Konfirmasi Pembayaran — {MONTHS[payTarget.period_month-1]} {payTarget.period_year}
                  </p>
                  <p className="text-lg font-bold text-brand-600">{formatRupiah(payTarget.total_amount)}</p>
                  <div className="flex gap-2">
                    {[['cash','Tunai'],['transfer','Transfer'],['qris','QRIS']].map(([v,l]) => (
                      <button key={v} onClick={() => setPayMethod(v)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                          payMethod === v ? 'border-brand-500 bg-white text-brand-700' : 'border-brand-200 text-brand-600'
                        }`}>{l}</button>
                    ))}
                  </div>
                  <Button className="w-full" loading={paying} onClick={confirmPay}>
                    Konfirmasi Pembayaran
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {paidInvoice && (
        <Kwitansi
          invoice={paidInvoice}
          tenantName="Kost"
          onClose={() => setPaidInvoice(null)}
        />
      )}
    </div>
  );
}
