import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/format';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';
import useAuthStore from '@/store/authStore';
import { useToast } from '@/hooks/useToast';

const STATUS_CONFIG = {
  unpaid:  { label: 'Belum Bayar', cls: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  paid:    { label: 'Lunas',       cls: 'bg-green-100 text-green-700 border-green-200' },
  expired: { label: 'Kadaluarsa', cls: 'bg-gray-100 text-gray-500 border-gray-200' },
};

const TIER_PRICE = { basic: 149000, pro: 299000, business: 499000 };
const TIER_LABEL = { basic: 'Basic', pro: 'Pro', business: 'Business' };

function SubscriptionBanner({ tenant }) {
  const isExpiring = tenant?.status === 'trial' && tenant?.trial_ends_at
    && (new Date(tenant.trial_ends_at) - Date.now()) < 3 * 86400 * 1000;

  if (tenant?.status === 'active') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <p className="text-sm font-semibold text-green-800">Langganan Aktif</p>
        <p className="text-xs text-green-600 mt-0.5">
          Paket {TIER_LABEL[tenant.tier] ?? tenant.tier} · {formatRupiah(TIER_PRICE[tenant.tier] ?? 0)}/bulan
        </p>
      </div>
    );
  }

  if (tenant?.status === 'trial') {
    const daysLeft = tenant.trial_ends_at
      ? Math.max(0, Math.ceil((new Date(tenant.trial_ends_at) - Date.now()) / 86400000))
      : 0;
    return (
      <div className={`border rounded-xl p-4 ${isExpiring ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'}`}>
        <p className={`text-sm font-semibold ${isExpiring ? 'text-red-800' : 'text-blue-800'}`}>
          {isExpiring ? 'Trial hampir habis!' : 'Masa Trial'}
        </p>
        <p className={`text-xs mt-0.5 ${isExpiring ? 'text-red-600' : 'text-blue-600'}`}>
          {daysLeft} hari tersisa — bayar invoice di bawah untuk melanjutkan layanan
        </p>
      </div>
    );
  }

  if (tenant?.status === 'suspended' || tenant?.status === 'expired') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <p className="text-sm font-semibold text-red-800">Akun {tenant.status === 'suspended' ? 'Disuspend' : 'Expired'}</p>
        <p className="text-xs text-red-600 mt-0.5">Bayar invoice di bawah untuk mengaktifkan kembali</p>
      </div>
    );
  }

  return null;
}

export default function BillingPage() {
  const toast    = useToast();
  const tenant   = useAuthStore(s => s.tenant);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [paying, setPaying]     = useState(null);

  useEffect(() => {
    api.get('/payment/invoices')
      .then(r => setInvoices(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handlePay(invoice) {
    setPaying(invoice.id);
    try {
      const res = await api.post(`/payment/invoices/${invoice.id}/pay`);
      const { redirect_url, token } = res.data.data;

      // If Midtrans Snap.js is loaded, use pop-up; otherwise open redirect URL
      if (window.snap && token) {
        window.snap.pay(token, {
          onSuccess: () => { toast.success('Pembayaran berhasil'); window.location.reload(); },
          onError:   () => toast.error('Pembayaran gagal'),
          onClose:   () => {},
        });
      } else if (redirect_url) {
        window.open(redirect_url, '_blank');
      }
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal membuat link pembayaran');
    } finally { setPaying(null); }
  }

  if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-4 max-w-2xl">

      <SubscriptionBanner tenant={tenant} />

      {/* Invoice list */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="font-semibold text-sm text-gray-800">Riwayat Invoice</h2>
        </div>

        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <p className="text-2xl">🧾</p>
            <p className="text-sm text-gray-500">Belum ada invoice</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {invoices.map(inv => {
              const cfg = STATUS_CONFIG[inv.status] ?? STATUS_CONFIG.unpaid;
              return (
                <li key={inv.id} className="flex items-center gap-4 px-4 py-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-gray-900">{inv.invoice_number}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {formatDate(inv.period_start)} – {formatDate(inv.period_end)}
                    </p>
                    {inv.paid_at && (
                      <p className="text-xs text-green-600 mt-0.5">Dibayar {formatDate(inv.paid_at)}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-gray-900">{formatRupiah(inv.amount)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${cfg.cls}`}>
                      {cfg.label}
                    </span>
                  </div>
                  {inv.status === 'unpaid' && (
                    <Button
                      size="sm"
                      loading={paying === inv.id}
                      onClick={() => handlePay(inv)}
                    >
                      Bayar
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Midtrans Snap.js — load lazily */}
      <script
        type="text/javascript"
        src={`https://app${import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === 'true' ? '' : '.sandbox'}.midtrans.com/snap/snap.js`}
        data-client-key={import.meta.env.VITE_MIDTRANS_CLIENT_KEY ?? ''}
      />
    </div>
  );
}
