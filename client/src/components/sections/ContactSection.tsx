import { useState } from 'react';
import { motion } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

export function ContactSection() {
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      setForm({ name: '', phone: '', message: '' });
    } catch { /* */ }
    setLoading(false);
  };

  const inputClass = "w-full px-4 py-3 rounded-[12px] border border-border bg-white text-charcoal text-[14px] placeholder:text-warm-gray/40 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all";

  return (
    <section id="contact" className="py-16 md:py-24 bg-cream">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading label="Контакты" title="Остались вопросы?" description="Напишите нам — мы ответим в течение рабочего дня" />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 max-w-5xl mx-auto">
          <AnimatedReveal className="lg:col-span-3">
            <div className="bg-white rounded-[20px] p-8 shadow-card">
              {submitted ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-10">
                  <span className="text-4xl mb-4 block">✓</span>
                  <h3 className="text-xl font-bold text-charcoal mb-2">Спасибо!</h3>
                  <p className="text-warm-gray">Мы свяжемся с вами в ближайшее время.</p>
                  <button onClick={() => setSubmitted(false)} className="mt-4 text-primary text-[13px] hover:underline">Отправить ещё</button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Имя</label>
                      <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Ваше имя" />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Телефон</label>
                      <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} placeholder="+7 (999) 123-45-67" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-charcoal mb-1.5">Сообщение</label>
                    <textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`${inputClass} resize-none`} placeholder="Ваш вопрос" />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={loading}>
                    {loading ? 'Отправка...' : 'Отправить'}
                  </Button>
                </form>
              )}
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15} className="lg:col-span-2">
            <div className="space-y-6">
              <div className="bg-white rounded-[20px] p-6 shadow-card">
                <h4 className="text-[13px] font-semibold text-charcoal mb-3">Телефон</h4>
                <a href="tel:+79853949091" className="block text-primary text-[15px] font-medium no-underline mb-1">+7 (985) 394-90-91</a>
                <a href="tel:+79858770058" className="block text-primary text-[15px] font-medium no-underline">+7 (985) 877-00-58</a>
              </div>
              <div className="bg-white rounded-[20px] p-6 shadow-card">
                <h4 className="text-[13px] font-semibold text-charcoal mb-3">Email</h4>
                <a href="mailto:ecoelement@inbox.ru" className="text-primary text-[15px] font-medium no-underline">ecoelement@inbox.ru</a>
              </div>
              <div className="bg-white rounded-[20px] p-6 shadow-card">
                <h4 className="text-[13px] font-semibold text-charcoal mb-3">Режим работы</h4>
                <p className="text-charcoal text-[14px]">Пн–Пт: 10:00–19:00</p>
                <p className="text-warm-gray text-[13px]">Сб–Вс: выходной</p>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
