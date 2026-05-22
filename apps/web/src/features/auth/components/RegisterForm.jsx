import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { registerSchema } from '@/lib/validators';
import Input  from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function RegisterForm() {
  const { register: registerAccount, apiMessage } = useAuth();
  const [serverError, setServerError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [moduleOptions, setModuleOptions] = useState([]);

  // Load module types from API so admin can add new ones without code changes
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL ?? '/v1';
    axios.get(`${base}/module-types`)
      .then(r => setModuleOptions(r.data.data))
      .catch(() => {
        // Fallback to hardcoded if API fails
        setModuleOptions([
          { slug: 'laundry', label: 'Laundry',            icon: '🧺', description: 'Cuci kiloan, express, sepatu' },
          { slug: 'bengkel', label: 'Bengkel Motor',       icon: '🔧', description: 'Servis, ganti oli, sparepart' },
          { slug: 'salon',   label: 'Salon / Barbershop',  icon: '✂️', description: 'Potong rambut, perawatan' },
          { slug: 'kafe',    label: 'Kafe / Warung Makan', icon: '☕', description: 'Minuman, makanan, kasir meja' },
        ]);
      });
  }, []);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema) });

  async function onSubmit(data) {
    setServerError('');
    try {
      await registerAccount(data);
    } catch (err) {
      setServerError(apiMessage(err));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

      {/* Module type — card radio */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">
          Jenis Usaha <span className="text-red-500">*</span>
        </p>
        <Controller
          name="module_type"
          control={control}
          render={({ field }) => (
            <div className={`grid gap-2 ${moduleOptions.length <= 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
              {moduleOptions.map(opt => (
                <label
                  key={opt.slug}
                  className={`
                    flex flex-col items-center gap-1 p-3 rounded-xl border-2 cursor-pointer
                    transition-all text-center
                    ${field.value === opt.slug
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-gray-200 hover:border-gray-300 bg-white'}
                  `}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    value={opt.slug}
                    checked={field.value === opt.slug}
                    onChange={() => field.onChange(opt.slug)}
                  />
                  <span className="text-2xl">{opt.icon}</span>
                  <span className={`text-xs font-semibold ${field.value === opt.slug ? 'text-brand-700' : 'text-gray-700'}`}>
                    {opt.label}
                  </span>
                  <span className="text-[10px] text-gray-400 leading-tight hidden sm:block">
                    {opt.description}
                  </span>
                </label>
              ))}
            </div>
          )}
        />
        {errors.module_type && (
          <p className="text-xs text-red-600 mt-1">{errors.module_type.message}</p>
        )}
      </div>

      <Input
        label="Nama Usaha"
        placeholder="Laundry Bersih Jaya"
        autoComplete="organization"
        {...register('name')}
        error={errors.name?.message}
      />

      <Input
        label="Nomor HP (untuk login)"
        type="tel"
        placeholder="08xxxxxxxxxx"
        autoComplete="tel"
        {...register('phone')}
        error={errors.phone?.message}
        helper="Nomor ini digunakan sebagai username login"
      />

      <Input
        label="Password"
        type={showPw ? 'text' : 'password'}
        placeholder="Min. 8 karakter"
        autoComplete="new-password"
        {...register('password')}
        error={errors.password?.message}
        rightIcon={
          <button type="button" tabIndex={-1} onClick={() => setShowPw(v => !v)}
            className="text-gray-400 hover:text-gray-600 text-xs select-none">
            {showPw ? 'Sembunyikan' : 'Tampilkan'}
          </button>
        }
      />

      {serverError && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
          <span className="text-red-500 mt-0.5 shrink-0">⚠️</span>
          <p className="text-sm text-red-700">{serverError}</p>
        </div>
      )}

      <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
        Daftar Gratis — Trial 14 Hari
      </Button>

      <p className="text-center text-xs text-gray-400">
        Dengan mendaftar, kamu setuju dengan Syarat & Ketentuan KasirKu.
      </p>
    </form>
  );
}
