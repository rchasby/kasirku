import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../hooks/useAuth';
import { loginSchema } from '@/lib/validators';
import Input  from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function LoginForm() {
  const { login, apiMessage } = useAuth();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const [showPw, setShowPw] = useState(false);

  async function onSubmit(data) {
    setServerError('');
    try {
      await login(data.phone, data.password);
    } catch (err) {
      setServerError(apiMessage(err));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        label="Nomor HP"
        type="tel"
        placeholder="08xxxxxxxxxx"
        autoComplete="tel"
        {...register('phone')}
        error={errors.phone?.message}
      />

      <Input
        label="Password"
        type={showPw ? 'text' : 'password'}
        placeholder="••••••••"
        autoComplete="current-password"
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
        Masuk
      </Button>
    </form>
  );
}
