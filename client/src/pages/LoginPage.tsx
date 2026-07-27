import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

const inputCls =
  'w-full rounded-xl border border-white/25 bg-white/15 px-4 py-3.5 text-[15px] text-white placeholder:text-white/60 outline-none transition-colors focus:border-white/60 focus:bg-white/20';
const labelCls = 'mb-2 block text-[15px] text-white/70';

export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const login = useAuthStore((s) => s.login);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/cabinet" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(form);
      navigate('/cabinet');
    } catch {
      setError('Неверный email или пароль');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-surface-soft pt-3 lg:pt-6">
      <div className="shell pb-16">
        <div className="block-card grad-hero">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 p-5 sm:p-8 lg:p-12">
            {/* Form column */}
            <div className="flex flex-col justify-center">
              <span className="chip chip-light w-fit">Вход</span>
              <h1 className="mt-5 text-white m-0" style={{ fontSize: 'clamp(30px, 3.75vw, 72px)' }}>
                Войдите в личный кабинет
              </h1>

              {error && (
                <div className="mt-6 rounded-xl bg-white/20 px-4 py-3 text-[14px] text-white">{error}</div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <div>
                  <label className={labelCls}>Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputCls}
                    placeholder="your@email.com"
                  />
                </div>
                <div>
                  <label className={labelCls}>Пароль</label>
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={inputCls}
                    placeholder="••••••••"
                  />
                </div>

                <button type="submit" disabled={loading} className="btn-m btn-m-primary w-full disabled:opacity-60">
                  {loading ? 'Вход…' : 'Войти'}
                </button>
              </form>

              <p className="mt-6 text-center text-[16px] text-white/90">
                Нет аккаунта?{' '}
                <Link to="/register" className="font-medium text-white underline-offset-4 hover:underline">
                  Зарегистрироваться
                </Link>
              </p>
            </div>

            {/* Image column (desktop) */}
            <div className="relative hidden lg:block rounded-[24px] overflow-hidden min-h-[420px]">
              <img
                src="/images/hero-1-crab.jpg"
                alt="EcoElement"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>

            {/* Image block (mobile) */}
            <div className="lg:hidden h-44 rounded-[12px] overflow-hidden">
              <img src="/images/hero-1-crab.jpg" alt="EcoElement" className="h-full w-full object-cover" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
