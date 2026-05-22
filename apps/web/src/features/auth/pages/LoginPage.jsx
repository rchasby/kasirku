import { Link, Navigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import LoginForm from '../components/LoginForm';

const FEATURES = [
  'Kelola order & status secara real-time',
  'Notifikasi WhatsApp ke pelanggan otomatis',
  'Mini website SEO siap pakai per tenant',
  'Laporan & analitik bisnis lengkap',
];

export default function LoginPage() {
  const user = useAuthStore(s => s.user);
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex">

      {/* Left — branding (desktop only) */}
      <div className="hidden lg:flex lg:w-[48%] bg-brand-600 flex-col justify-center px-14 xl:px-20 text-white">
        <div className="mb-10">
          <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center text-brand-600 font-bold text-lg mb-6">
            K
          </div>
          <h1 className="text-4xl font-bold mb-3 leading-tight">
            Kasir digital<br />untuk UMKM Indonesia
          </h1>
          <p className="text-brand-100 text-base">
            Laundry, bengkel, salon — satu platform untuk semua.
          </p>
        </div>

        <ul className="space-y-3">
          {FEATURES.map(f => (
            <li key={f} className="flex items-center gap-3 text-sm text-brand-100">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center text-white text-xs">✓</span>
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-12 pt-8 border-t border-brand-500">
          <p className="text-xs text-brand-200">
            Dipercaya oleh ratusan UMKM di Indonesia
          </p>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-gray-50">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-11 h-11 bg-brand-600 rounded-xl inline-flex items-center justify-center text-white font-bold text-lg mb-3">
              K
            </div>
            <h1 className="text-2xl font-bold text-gray-900">KasirKu</h1>
            <p className="text-gray-500 text-sm mt-1">Platform kasir digital UMKM</p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-1">Masuk ke akun</h2>
            <p className="text-sm text-gray-500 mb-6">
              Belum punya akun?{' '}
              <Link to="/register" className="text-brand-600 font-medium hover:underline">
                Daftar gratis
              </Link>
            </p>

            <LoginForm />

            <div className="mt-5 text-center">
              <Link to="/forgot-password" className="text-xs text-gray-400 hover:text-gray-600">
                Lupa password?
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            © {new Date().getFullYear()} KasirKu. All rights reserved.
          </p>
        </div>
      </div>

    </div>
  );
}
