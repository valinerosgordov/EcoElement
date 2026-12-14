import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';

const inputCls = 'w-full rounded-xl border border-white/25 bg-white/15 px-4 py-3.5 text-[15px] text-white placeholder:text-white/60 outline-none transition-colors focus:border-white/60 focus:bg-white/20';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setMessage('');
    if (!token) { setError('В ссылке отсутствует код восстановления. Запросите новую ссылку.'); return; }
    if (password !== confirm) { setError('Пароли не совпадают.'); return; }
    setLoading(true);
    try { const result = await api.auth.resetPassword(token, password); setMessage(result.message); setDone(true); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось изменить пароль. Запросите новую ссылку.'); }
    finally { setLoading(false); }
  };

  return <main className="bg-surface-soft pt-3 lg:pt-6"><div className="shell pb-16"><div className="block-card grad-hero"><div className="mx-auto max-w-xl p-5 sm:p-8 lg:p-12">
    <span className="chip chip-light w-fit">Личный кабинет</span>
    <h1 className="mt-5 text-white m-0" style={{ fontSize: 'clamp(30px, 3.75vw, 56px)' }}>Новый пароль</h1>
    {done ? <div role="status" className="mt-6 rounded-xl bg-white/20 px-4 py-4 text-white">{message}<p className="mb-0 mt-4"><Link to="/login" className="underline">Перейти ко входу</Link></p></div> : <>
      <p className="mt-4 text-white/90">Придумайте пароль длиной не менее 8 символов.</p>
      {error && <div role="alert" className="mt-4 rounded-xl bg-white/20 px-4 py-3 text-white">{error}</div>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input type="password" required minLength={8} autoComplete="new-password" aria-label="Новый пароль" placeholder="Новый пароль*" value={password} onChange={e => setPassword(e.target.value)} className={inputCls} />
        <input type="password" required minLength={8} autoComplete="new-password" aria-label="Повторите пароль" placeholder="Повторите пароль*" value={confirm} onChange={e => setConfirm(e.target.value)} className={inputCls} />
        <button type="submit" disabled={loading} className="btn-m btn-m-primary w-full disabled:opacity-60">{loading ? 'Сохраняем…' : 'Сохранить новый пароль'}</button>
      </form>
    </>}
    {!done && <p className="mt-6 text-center text-white"><Link to="/login" className="underline-offset-4 hover:underline">Вернуться ко входу</Link></p>}
  </div></div></div></main>;
}
