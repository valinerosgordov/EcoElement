import { useState } from 'react';
import { motion } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';
import { api, ApiError } from '../../services/api';

export function ConsultationSection() {
  const [form, setForm] = useState({ name: '', phone: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.inquiries.submit({ ...form, message: 'Запрос на консультацию' });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось отправить заявку. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full px-4 py-3 rounded-md border border-line-strong bg-surface text-ink text-[14px] placeholder:text-subtle focus:border-mint-deep focus:ring-2 focus:ring-mint-deep/20 outline-none transition-all";

  return (
    <section className="py-16 md:py-24 bg-surface-soft relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <AnimatedReveal>
            <span className="pill-outline">
              <span className="w-1 h-1 rounded-full bg-mint-deep" />
              Бесплатная консультация
            </span>
            <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-ink leading-[1.05] tracking-tight mt-6 mb-5">
              Не знаете, какой<br />
              <span className="text-mint-deep">продукт выбрать?</span>
            </h2>
            <p className="text-muted text-[15px] leading-relaxed mb-8 max-w-md">
              Наши специалисты помогут подобрать оптимальный курс с учётом ваших индивидуальных потребностей.
            </p>

            <div className="flex items-center gap-4">
              <div className="flex -space-x-2">
                {['НХ', 'АВ', 'СК'].map((initials, i) => (
                  <div key={i} className="w-10 h-10 rounded-full bg-mint-deep border-2 border-surface-soft flex items-center justify-center text-white text-[11px] font-medium">
                    {initials}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-ink text-[13px] font-medium">Команда специалистов</p>
                <p className="text-muted text-[12px]">Врачи и учёные</p>
              </div>
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15}>
            <div className="bg-surface rounded-2xl p-8 border border-line">
              {sent ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6">
                  <div className="w-12 h-12 rounded-full bg-mint-deep/10 mx-auto mb-4 flex items-center justify-center">
                    <svg className="w-6 h-6 text-mint-deep" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-ink mb-2">Заявка отправлена</h3>
                  <p className="text-muted text-[14px]">Мы перезвоним вам в ближайшее время.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="mb-6">
                    <h3 className="font-display text-xl font-semibold text-ink mb-1">Получить консультацию</h3>
                    <p className="text-muted text-[13px]">Оставьте заявку — мы перезвоним</p>
                  </div>
                  <input
                    type="text" required placeholder="Ваше имя" value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                    className={inputCls}
                  />
                  <input
                    type="tel" required placeholder="+7 (999) 123-45-67" value={form.phone}
                    onChange={e => setForm({...form, phone: e.target.value})}
                    className={`${inputCls} tabular-nums`}
                  />
                  {error && <p className="text-red-600 text-[13px]">{error}</p>}
                  <Button type="submit" variant="primary" size="lg" arrow className="w-full" disabled={loading}>
                    {loading ? 'Отправка...' : 'Получить консультацию'}
                  </Button>
                  <p className="text-subtle text-[11px] text-center">
                    Нажимая кнопку, вы соглашаетесь с политикой конфиденциальности
                  </p>
                </form>
              )}
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
