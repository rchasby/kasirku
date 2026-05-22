import { Link, Navigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import RegisterForm from '../components/RegisterForm';

export default function RegisterPage() {
  const user = useAuthStore(s => s.user);
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex">

      {/* Left — branding (desktop only) */}
      <div className="hidden lg:flex lg:w-[42%] bg-gray-900 flex-col justify-center px-14 xl:px-20 text-white">
        <div className="w-11 h-11 bg-brand-600 rounded-xl flex items-center justify-center text-white font-bold text-lg mb-8">
          K
        </div>

        <h1 className="text-3xl font-bold mb-4 leading-snug">
          Mulai kelola usaha<br />lebih profesional
        </h1>
        <p className="text-gray-400 text-sm mb-10">
          Daftar sekarang, gratis 14 hari tanpa kartu kredit.
        </p>

        <div className="space-y-5">
          {[
            { icon: '⚡', title: 'Setup 5 menit', desc: 'Langsung bisa terima order setelah daftar' },
            { icon: '📱', title: 'WA Otomatis',   desc: 'Notif ke pelanggan tanpa ketik manual' },
            { icon: '🌐', title: 'Mini Website',   desc: 'Tampil di Google dengan website gratis' },
          ].map(f => (
            <div key={f.title} className="flex gap-4">
              <span className="text-2xl shrink-0">{f.icon}</span>
              <div>
                <p className="font-semibold text-sm">{f.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-4 py-10 bg-gray-50 overflow-y-auto">
        <div className="w-full max-w-sm py-4">

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-11 h-11 bg-brand-600 rounded-xl inline-flex items-center justify-center text-white font-bold text-lg mb-3">
              K
            </div>
            <h1 className="text-2xl font-bold text-gray-900">KasirKu</h1>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-1">Daftar akun baru</h2>
            <p className="text-sm text-gray-500 mb-6">
              Sudah punya akun?{' '}
              <Link to="/login" className="text-brand-600 font-medium hover:underline">
                Masuk di sini
              </Link>
            </p>

            <RegisterForm />
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            © {new Date().getFullYear()} KasirKu. All rights reserved.
          </p>
        </div>
      </div>

    </div>
  );
}
