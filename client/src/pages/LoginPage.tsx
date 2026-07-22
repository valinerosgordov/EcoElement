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
    <main className="min-h-screen bg-surface-soft pt-28 md:pt-36">
      <div className="mx-auto max-w-7xl px-6 pb-16 sm:px-8 lg:px-12">
        <div className="overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#78A6E0_0%,#7DB9E8_45%,#9C92E8_100%)] shadow-[0_28px_60px_-24px_rgba(46,60,86,0.55)]">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Form column */}
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
              <span className="inline-flex w-fit items-center rounded-full bg-white/20 px-4 py-2 text-[14px] leading-none text-white md:text-[16px]">
                Вход
              </span>
              <h1 className="mt-5 font-display text-[30px] font-semibold leading-tight text-white md:text-[44px]">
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

                <button
                  type="submit"
                  disabled={loading}
                  className="h-12 w-full rounded-xl bg-coral text-[17px] text-white transition-colors hover:bg-coral-deep disabled:opacity-60"
                >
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

            {/* Image column */}
            <div className="relative hidden lg:block">
              <img
                src="/hero/slide1.jpg"
                alt="EcoElement"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(120,166,224,0.35),rgba(156,146,232,0.35))]" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
