import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import useAuthStore from '@/store/authStore';
import Input   from '@/components/ui/Input';
import Button  from '@/components/ui/Button';

const DAYS = [
  { key: 'senin',  label: 'Senin' },
  { key: 'selasa', label: 'Selasa' },
  { key: 'rabu',   label: 'Rabu' },
  { key: 'kamis',  label: 'Kamis' },
  { key: 'jumat',  label: "Jum'at" },
  { key: 'sabtu',  label: 'Sabtu' },
  { key: 'minggu', label: 'Minggu' },
];

const DEFAULT_HOURS = {
  senin: '08:00–21:00', selasa: '08:00–21:00', rabu: '08:00–21:00',
  kamis: '08:00–21:00', jumat: '08:00–21:00',  sabtu: '08:00–21:00',
  minggu: '09:00–18:00',
};

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">{title}</h2>
      {children}
    </div>
  );
}

export default function WebsitePage() {
  const toast  = useToast();
  const tenant = useAuthStore(s => s.tenant);
  const siteUrl = tenant?.slug ? `/u/${tenant.slug}` : null;

  const [loading, setLoading]   = useState(true);
  const [saving,  setSaving]    = useState(false);

  const [tagline,        setTagline]        = useState('');
  const [aboutText,      setAboutText]      = useState('');
  const [seoTitle,       setSeoTitle]       = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [isPublished,    setIsPublished]    = useState(false);

  const [hours,   setHours]   = useState(DEFAULT_HOURS);
  const [social,  setSocial]  = useState({ instagram: '', tiktok: '', facebook: '', whatsapp: '' });

  useEffect(() => {
    api.get('/website').then(r => {
      const d = r.data.data;
      if (!d) return;
      setTagline(d.tagline ?? '');
      setAboutText(d.about_text ?? '');
      setSeoTitle(d.seo_title ?? '');
      setSeoDescription(d.seo_description ?? '');
      setIsPublished(d.is_published ?? false);
      if (d.operating_hours) setHours({ ...DEFAULT_HOURS, ...d.operating_hours });
      if (d.social_links)    setSocial({ instagram: '', tiktok: '', facebook: '', whatsapp: '', ...d.social_links });
    }).catch(() => {
      toast.error('Gagal memuat konfigurasi website');
    }).finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/website', {
        tagline,
        about_text:      aboutText,
        seo_title:       seoTitle,
        seo_description: seoDescription,
        is_published:    isPublished,
        operating_hours: hours,
        social_links:    social,
      });
      toast.success('Konfigurasi website disimpan');
    } catch {
      toast.error('Gagal menyimpan konfigurasi');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Memuat...</div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl mx-auto space-y-6">

      {/* Publish toggle + URL */}
      <div className="bg-white rounded-xl border border-gray-200 px-6 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-800">Status Website</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {isPublished ? 'Website aktif dan dapat diakses pelanggan' : 'Website tidak ditampilkan ke publik'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPublished(v => !v)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isPublished ? 'bg-brand-600' : 'bg-gray-200'
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isPublished ? 'translate-x-6' : 'translate-x-1'
            }`} />
          </button>
        </div>

        {siteUrl && (
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
            <span className="text-xs text-gray-500 truncate flex-1">
              🌐 {window.location.origin}{siteUrl}
            </span>
            <a
              href={siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-xs font-medium text-brand-600 hover:text-brand-700 underline"
            >
              Lihat →
            </a>
          </div>
        )}
      </div>

      {/* General info */}
      <Section title="Informasi Umum">
        <div className="space-y-4">
          <Input
            label="Tagline"
            placeholder="Laundry bersih, cepat, dan terpercaya"
            value={tagline}
            onChange={e => setTagline(e.target.value)}
            helper="Kalimat singkat di bawah nama usaha (maks. 200 karakter)"
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tentang Usaha
            </label>
            <textarea
              rows={4}
              value={aboutText}
              onChange={e => setAboutText(e.target.value)}
              placeholder="Ceritakan sedikit tentang usaha Anda..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">{aboutText.length}/2000 karakter</p>
          </div>
        </div>
      </Section>

      {/* Operating hours */}
      <Section title="Jam Operasional">
        <div className="space-y-2">
          {DAYS.map(({ key, label }) => (
            <div key={key} className="flex items-center gap-3">
              <span className="w-16 text-sm text-gray-600 shrink-0">{label}</span>
              <input
                type="text"
                value={hours[key] ?? ''}
                onChange={e => setHours(h => ({ ...h, [key]: e.target.value }))}
                placeholder="Tutup"
                className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              />
            </div>
          ))}
          <p className="text-xs text-gray-400 mt-2">Format: 08:00–21:00 atau kosongkan jika tutup</p>
        </div>
      </Section>

      {/* Social links */}
      <Section title="Media Sosial & Kontak">
        <div className="space-y-3">
          {[
            { key: 'instagram', label: 'Instagram', placeholder: '@nama_usaha' },
            { key: 'tiktok',    label: 'TikTok',    placeholder: '@nama_usaha' },
            { key: 'facebook',  label: 'Facebook',  placeholder: 'url atau nama halaman' },
            { key: 'whatsapp',  label: 'WhatsApp',  placeholder: '08xxxxxxxxxx' },
          ].map(({ key, label, placeholder }) => (
            <Input
              key={key}
              label={label}
              placeholder={placeholder}
              value={social[key] ?? ''}
              onChange={e => setSocial(s => ({ ...s, [key]: e.target.value }))}
            />
          ))}
        </div>
      </Section>

      {/* SEO */}
      <Section title="SEO (Mesin Pencari)">
        <div className="space-y-4">
          <Input
            label="Judul SEO"
            placeholder="Laundry Bersih Jaya – Cuci Kiloan Murah"
            value={seoTitle}
            onChange={e => setSeoTitle(e.target.value)}
            helper={`${seoTitle.length}/160 karakter`}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Deskripsi SEO
            </label>
            <textarea
              rows={2}
              value={seoDescription}
              onChange={e => setSeoDescription(e.target.value)}
              placeholder="Deskripsi singkat yang muncul di hasil pencarian Google..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">{seoDescription.length}/320 karakter</p>
          </div>
        </div>
      </Section>

      <div className="flex justify-end pb-6">
        <Button type="submit" loading={saving} size="lg">
          Simpan Perubahan
        </Button>
      </div>
    </form>
  );
}
