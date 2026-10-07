import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { SealBadge } from '../components/ui/SealBadge';
import { AuthStorageError } from '../services/api';

const inputCls =
  'w-full rounded-xl border border-white/25 bg-white/15 px-4 py-3.5 text-[15px] text-white placeholder:text-white/60 outline-none transition-colors focus:border-white/60 focus:bg-white/20';

export function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const register = useAuthStore((s) => s.register);
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phone: '' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [offerConsent, setOfferConsent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/cabinet" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }
    if (!consent) {
      setError('Необходимо согласие на обработку персональных данных');
      return;
    }
    if (!offerConsent) {
      setError('Необходимо принять условия оферты');
      return;
    }

    setLoading(true);
    try {
      await register(form);
      navigate('/cabinet');
    } catch (error) {
      setError(error instanceof AuthStorageError
        ? 'Аккаунт создан, но браузер не разрешает сохранить вход. Разрешите хранение данных сайта и войдите в аккаунт.'
        : 'Ошибка регистрации. Возможно, email уже занят.');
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
              <span className="chip chip-light w-fit">Регистрация</span>
              <h1 className="mt-5 text-white m-0" style={{ fontSize: 'clamp(30px, 3.75vw, 72px)' }}>
                Создайте аккаунт для заказов
              </h1>

              {error && (
                <div className="mt-6 rounded-xl bg-white/20 px-4 py-3 text-[14px] text-white">{error}</div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <input
                    aria-label="Имя"
                    placeholder="Имя*"
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className={inputCls}
                  />

                <input
                    aria-label="Фамилия"
                    placeholder="Фамилия*"
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className={inputCls}
                  />

                <input
                    aria-label="Email"
                    placeholder="Email*"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputCls}
                  />

                <input
                    aria-label="Телефон"
                    placeholder="+7 (999) 999-99-99*"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={inputCls}
                  />

                <input
                    aria-label="Пароль"
                    placeholder="Пароль*"
                    type="password"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={inputCls}
                  />

                <input
                    aria-label="Повторите пароль"
                    placeholder="Повторите пароль*"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputCls}
                  />

                <div className="flex flex-col gap-3 pt-1">
                  <label className="flex items-start gap-3 text-[14px] leading-snug text-white/90">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-white/40 accent-coral"
                    />
                    <span>
                      Я соглашаюсь на обработку персональных данных и с условиями{' '}
                      <Link to="/legal/privacy" className="text-white underline-offset-4 hover:underline">
                        политики конфиденциальности
                      </Link>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-[14px] leading-snug text-white/90">
                    <input
                      type="checkbox"
                      checked={offerConsent}
                      onChange={(e) => setOfferConsent(e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-white/40 accent-coral"
                    />
                    <span>
                      Я принимаю{' '}
                      <Link to="/legal/offer" className="text-white underline-offset-4 hover:underline">
                        условия оферты
                      </Link>
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-m btn-m-primary w-full disabled:opacity-60"
                >
                  {loading ? 'Регистрация…' : 'Создать аккаунт'}
                </button>
              </form>

              <p className="mt-6 text-center text-[16px] text-white/90">
                Уже есть аккаунт?{' '}
                <Link to="/login" className="font-medium text-white underline-offset-4 hover:underline">
                  Войти
                </Link>
              </p>
            </div>

            {/* Image column (desktop) */}
            <div className="relative hidden lg:block rounded-[24px] overflow-hidden min-h-[420px]">
              <img
                src="/images/hero-2-drops.jpg"
                alt="EcoElement"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(120,166,224,0.35),rgba(156,146,232,0.35))]" />
              <SealBadge className="right-5 top-5 h-[104px] w-[104px]" />
            </div>

            {/* Image block (mobile) */}
            <div className="relative lg:hidden h-44 rounded-[12px] overflow-hidden">
              <img src="/images/hero-2-drops.jpg" alt="EcoElement" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(120,166,224,0.35),rgba(156,146,232,0.35))]" />
              <SealBadge className="right-3 top-3 h-12 w-12" />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
