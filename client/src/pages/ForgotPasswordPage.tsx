import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

const inputCls = 'w-full rounded-xl border border-white/25 bg-white/15 px-4 py-3.5 text-[15px] text-white placeholder:text-white/60 outline-none transition-colors focus:border-white/60 focus:bg-white/20';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setLoading(true);
    try { await api.auth.requestPasswordReset(email); setSent(true); }
    catch { setError('Не удалось отправить запрос. Попробуйте ещё раз позже.'); }
    finally { setLoading(false); }
  };

  return <main className="bg-surface-soft pt-3 lg:pt-6"><div className="shell pb-16"><div className="block-card grad-hero"><div className="mx-auto max-w-xl p-5 sm:p-8 lg:p-12">
    <span className="chip chip-light w-fit">Личный кабинет</span>
    <h1 className="mt-5 text-white m-0" style={{ fontSize: 'clamp(30px, 3.75vw, 56px)' }}>Восстановление пароля</h1>
    {sent ? <div role="status" className="mt-6 rounded-xl bg-white/20 px-4 py-4 text-[15px] text-white">Если аккаунт с таким email существует, на него отправлена ссылка для восстановления пароля. Проверьте также папку «Спам».</div> : <>
      <p className="mt-4 text-white/90">Укажите email, который использовали при регистрации.</p>
      {error && <div role="alert" className="mt-4 rounded-xl bg-white/20 px-4 py-3 text-white">{error}</div>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input type="email" required autoComplete="email" aria-label="Email" placeholder="Email*" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} />
        <button type="submit" disabled={loading} className="btn-m btn-m-primary w-full disabled:opacity-60">{loading ? 'Отправляем…' : 'Отправить ссылку'}</button>
      </form>
    </>}
    <p className="mt-6 text-center text-white"><Link to="/login" className="underline-offset-4 hover:underline">Вернуться ко входу</Link></p>
  </div></div></div></main>;
}
