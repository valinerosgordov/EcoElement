import { useState } from 'react';
import { motion } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

export function ContactSection() {
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(false); setLoading(true);
    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      setForm({ name: '', phone: '', message: '' });
    } catch { setSubmitError(true); } finally { setLoading(false); }
  };

  const inputCls = "w-full px-4 py-3 rounded-md border border-line-strong bg-surface text-ink text-[14px] placeholder:text-subtle focus:border-mint-deep focus:ring-2 focus:ring-mint-deep/20 outline-none transition-all";
  const labelCls = "block text-[11px] font-medium uppercase tracking-[0.14em] text-ink mb-2";

  return (
    <section id="contact" className="py-16 md:py-24 bg-surface-soft">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Контакты"
          title="Остались вопросы?"
          description="Напишите нам — мы ответим в течение рабочего дня"
        />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 max-w-5xl mx-auto">
          <AnimatedReveal className="lg:col-span-3">
            <div className="bg-surface rounded-2xl p-8 border border-line">
              {submitted ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
                  <div className="w-12 h-12 rounded-full bg-mint-deep/10 mx-auto mb-4 flex items-center justify-center">
                    <svg className="w-6 h-6 text-mint-deep" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-ink mb-2">Спасибо</h3>
                  <p className="text-muted">Мы свяжемся с вами в ближайшее время.</p>
                  <button onClick={() => setSubmitted(false)} className="mt-5 text-mint-deep text-[13px] hover:underline">
                    Отправить ещё одно сообщение
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Имя</label>
                      <input
                        type="text" required value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className={inputCls} placeholder="Ваше имя"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Телефон</label>
                      <input
                        type="tel" required value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className={`${inputCls} tabular-nums`} placeholder="+7 (999) 123-45-67"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Сообщение</label>
                    <textarea
                      rows={4} value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className={`${inputCls} resize-none`} placeholder="Ваш вопрос"
                    />
                  </div>
                  <Button type="submit" variant="primary" size="lg" arrow className="w-full" disabled={loading}>
                    {loading ? 'Отправка...' : 'Отправить'}
                  </Button>
                  {submitError && (
                    <p style={{ fontSize: 13, color: 'var(--color-coral)', marginTop: 8, textAlign: 'center' }}>
                      Не удалось отправить. Попробуйте позже или позвоните нам.
                    </p>
                  )}
                </form>
              )}
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15} className="lg:col-span-2">
            <div className="space-y-3">
              <div className="bg-surface rounded-2xl p-6 border border-line">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mint-deep mb-3">Телефон</p>
                <a href="tel:+79853949091" className="block text-ink text-[15px] font-medium no-underline mb-1 tabular-nums hover:text-mint-deep transition-colors">+7 (985) 394-90-91</a>
                <a href="tel:+79858770058" className="block text-ink text-[15px] font-medium no-underline tabular-nums hover:text-mint-deep transition-colors">+7 (985) 877-00-58</a>
              </div>
              <div className="bg-surface rounded-2xl p-6 border border-line">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mint-deep mb-3">Email</p>
                <a href="mailto:ecoelement@inbox.ru" className="text-ink text-[15px] font-medium no-underline hover:text-mint-deep transition-colors">ecoelement@inbox.ru</a>
              </div>
              <div className="bg-surface rounded-2xl p-6 border border-line">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mint-deep mb-3">Режим работы</p>
                <p className="text-ink text-[14px]">Пн–Пт: <span className="tabular-nums">10:00–19:00</span></p>
                <p className="text-muted text-[13px] mt-0.5">Сб–Вс: выходной</p>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
