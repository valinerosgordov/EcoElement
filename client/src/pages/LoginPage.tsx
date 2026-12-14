import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { SealBadge } from '../components/ui/SealBadge';
import { ApiError, AuthStorageError } from '../services/api';
import { getLoginErrorMessage, getPostLoginPath } from '../auth/loginFlow';

const inputCls =
  'w-full rounded-xl border border-white/25 bg-white/15 px-4 py-3.5 text-[15px] text-white placeholder:text-white/60 outline-none transition-colors focus:border-white/60 focus:bg-white/20';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const login = useAuthStore((s) => s.login);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={getPostLoginPath(location.state, user?.role)} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(form);
      navigate(getPostLoginPath(location.state, useAuthStore.getState().user?.role), { replace: true });
    } catch (error) {
      setError(error instanceof AuthStorageError ? error.message : getLoginErrorMessage(
        error instanceof ApiError ? error.status : undefined,
        error instanceof ApiError ? error.message : undefined,
      ));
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
                <div role="alert" className="mt-6 rounded-xl bg-white/20 px-4 py-3 text-[14px] text-white">{error}</div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <input
                  type="email"
                  required
                  aria-label="Email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={inputCls}
                  placeholder="Email*"
                />
                <input
                  type="password"
                  required
                  aria-label="Пароль"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={inputCls}
                  placeholder="Пароль*"
                />

                <div className="-mt-1 text-right text-[14px]">
                  <Link to="/forgot-password" className="text-white underline-offset-4 hover:underline">Забыли пароль?</Link>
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
              <SealBadge className="right-5 top-5 h-[104px] w-[104px]" />
            </div>

            {/* Image block (mobile) */}
            <div className="relative lg:hidden h-44 rounded-[12px] overflow-hidden">
              <img src="/images/hero-1-crab.jpg" alt="EcoElement" className="h-full w-full object-cover" />
              <SealBadge className="right-3 top-3 h-12 w-12" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
