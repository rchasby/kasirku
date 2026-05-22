import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/format';
import { useToast } from '@/hooks/useToast';
import Button from '@/components/ui/Button';
import Input  from '@/components/ui/Input';

const STATUS_LABEL = { unpaid: 'Belum Lunas', paid: 'Lunas', overdue: 'Jatuh Tempo' };
const STATUS_COLOR = {
  unpaid:  'bg-yellow-100 text-yellow-700',
  paid:    'bg-green-100 text-green-700',
  overdue: 'bg-red-100 text-red-700',
};
const MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

function GenerateModal({ residents, onClose, onSaved }) {
  const toast = useToast();
  const now = new Date();
  const [form, setForm] = useState({
    resident_id:   '',
    period_month:  now.getMonth() + 1,
    period_year:   now.getFullYear(),
    extra_charges: '',
    extra_notes:   '',
    discount:      '',
    notes:         '',
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const selected = residents.find(r => r.id === form.resident_id);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/kost/invoices', {
        ...form,
        period_month:  parseInt(form.period_month),
        period_year:   parseInt(form.period_year),
        extra_charges: parseFloat(form.extra_charges) || 0,
        discount:      parseFloat(form.discount) || 0,
      });
      toast.success('Tagihan dibuat');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal membuat tagihan');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Buat Tagihan</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Penghuni *</label>
          <select value={form.resident_id} onChange={set('resident_id')} required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
            <option value="">— Pilih Penghuni —</option>
            {residents.map(r => (
              <option key={r.id} value={r.id}>{r.name} — Kamar {r.room_number ?? '?'}</option>
            ))}
          </select>
        </div>
        {selected && (
          <p className="text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
            Harga sewa: <strong>{formatRupiah(selected.monthly_price)}</strong>/bulan
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bulan</label>
            <select value={form.period_month} onChange={set('period_month')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
              {MONTHS.map((m,i) => <option key={i+1} value={i+1}>{m}</option>)}
            </select>
          </div>
          <Input label="Tahun" type="number" min="2020" value={form.period_year} onChange={set('period_year')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Biaya Tambahan (Rp)" type="number" min="0" value={form.extra_charges}
            onChange={set('extra_charges')} placeholder="0" helper="Listrik, air, dll" />
          <Input label="Diskon (Rp)" type="number" min="0" value={form.discount}
            onChange={set('discount')} placeholder="0" />
        </div>
        <Input label="Keterangan Biaya Tambahan" value={form.extra_notes} onChange={set('extra_notes')}
          placeholder="Listrik 50kWh, air, ..." />
        <Input label="Catatan" value={form.notes} onChange={set('notes')} placeholder="Opsional" />
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button className="flex-1" loading={saving} onClick={save} disabled={!form.resident_id}>Buat Tagihan</Button>
        </div>
      </div>
    </div>
  );
}

function PayModal({ invoice, onClose, onSaved }) {
  const toast = useToast();
  const [method, setMethod] = useState('cash');
  const [notes,  setNotes]  = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await api.post(`/kost/invoices/${invoice.id}/pay`, { payment_method: method, notes: notes || undefined });
      toast.success('Tagihan ditandai lunas');
      onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal');
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <h2 className="font-bold text-gray-900">Tandai Lunas</h2>
        <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm space-y-1">
          <p><span className="text-gray-500">Penghuni:</span> <strong>{invoice.resident_name}</strong></p>
          <p><span className="text-gray-500">Kamar:</span> <strong>No. {invoice.room_number}</strong></p>
          <p><span className="text-gray-500">Periode:</span> <strong>{MONTHS[invoice.period_month-1]} {invoice.period_year}</strong></p>
          <p><span className="text-gray-500">Total:</span> <strong className="text-brand-600">{formatRupiah(invoice.total_amount)}</strong></p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Metode Pembayaran</label>
          <div className="flex gap-2">
            {[['cash','Tunai'],['transfer','Transfer'],['qris','QRIS']].map(([v,l]) => (
              <button key={v} type="button" onClick={() => setMethod(v)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                  method === v ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600'
                }`}>{l}</button>
            ))}
          </div>
        </div>
        <Input label="Catatan (opsional)" value={notes} onChange={e => setNotes(e.target.value)} />
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Batal</Button>
          <Button className="flex-1" loading={saving} onClick={save}>Konfirmasi Lunas</Button>
        </div>
      </div>
    </div>
  );
}

export default function InvoicesPage() {
  const toast = useToast();
  const [invoices,  setInvoices]  = useState([]);
  const [residents, setResidents] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const [payTarget,    setPayTarget]    = useState(null);

  const now = new Date();
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter,  setYearFilter]  = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [inv, res] = await Promise.all([
        api.get('/kost/invoices', {
          params: {
            status: statusFilter || undefined,
            month:  monthFilter  || undefined,
            year:   yearFilter   || undefined,
          }
        }),
        api.get('/kost/residents', { params: { active: 'true' } }),
      ]);
      setInvoices(inv.data.data);
      setResidents(res.data.data);
    } catch { toast.error('Gagal memuat tagihan'); }
    finally { setLoading(false); }
  }, [statusFilter, monthFilter, yearFilter]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const totalUnpaid = invoices.filter(i => i.status !== 'paid').reduce((s,i) => s + parseFloat(i.total_amount), 0);
  const totalPaid   = invoices.filter(i => i.status === 'paid').reduce((s,i) => s + parseFloat(i.total_amount), 0);

  return (
    <div className="space-y-4 max-w-6xl">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
          <p className="text-xs text-gray-500">Belum Lunas</p>
          <p className="text-xl font-bold text-red-600 mt-0.5">{formatRupiah(totalUnpaid)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
          <p className="text-xs text-gray-500">Sudah Lunas (filter ini)</p>
          <p className="text-xl font-bold text-green-600 mt-0.5">{formatRupiah(totalPaid)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {[['','Semua'],['unpaid','Belum Lunas'],['overdue','Jatuh Tempo'],['paid','Lunas']].map(([v,l]) => (
          <button key={v} onClick={() => setStatusFilter(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              statusFilter === v ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}>{l}</button>
        ))}
        <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs text-gray-600">
          <option value="">Semua Bulan</option>
          {MONTHS.map((m,i) => <option key={i+1} value={i+1}>{m}</option>)}
        </select>
        <input type="number" value={yearFilter} onChange={e => setYearFilter(e.target.value)}
          placeholder={String(now.getFullYear())} min="2020"
          className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs text-gray-600 w-20" />
        <div className="ml-auto">
          <Button size="sm" onClick={() => setShowGenerate(true)}>+ Buat Tagihan</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center text-gray-400 py-12 text-sm">Memuat...</div>
        ) : invoices.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <p className="text-3xl mb-3">🧾</p>
            <p className="font-medium">Belum ada tagihan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-xs text-gray-500 text-left">
                  <th className="px-4 py-3 font-medium">No. Tagihan</th>
                  <th className="px-4 py-3 font-medium">Penghuni</th>
                  <th className="px-4 py-3 font-medium">Kamar</th>
                  <th className="px-4 py-3 font-medium">Periode</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-4 py-3 font-medium">Jatuh Tempo</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{inv.invoice_number}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{inv.resident_name}</td>
                    <td className="px-4 py-3 text-gray-600">No. {inv.room_number}</td>
                    <td className="px-4 py-3 text-gray-600">{MONTHS[inv.period_month-1]} {inv.period_year}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatRupiah(inv.total_amount)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(inv.due_date)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[inv.status]}`}>
                        {STATUS_LABEL[inv.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {inv.status !== 'paid' && (
                        <button onClick={() => setPayTarget(inv)} className="text-xs text-brand-600 hover:underline font-medium">
                          Tandai Lunas
                        </button>
                      )}
                      {inv.status === 'paid' && (
                        <span className="text-xs text-gray-400">{inv.paid_by_name ?? '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showGenerate && (
        <GenerateModal
          residents={residents}
          onClose={() => setShowGenerate(false)}
          onSaved={() => { setShowGenerate(false); fetchAll(); }}
        />
      )}
      {payTarget && (
        <PayModal
          invoice={payTarget}
          onClose={() => setPayTarget(null)}
          onSaved={() => { setPayTarget(null); fetchAll(); }}
        />
      )}
    </div>
  );
}
