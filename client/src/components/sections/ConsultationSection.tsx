import { useState } from 'react';
import { motion } from 'framer-motion';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

export function ConsultationSection() {
  const [form, setForm] = useState({ name: '', phone: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, message: 'Запрос на консультацию' }),
      });
      setSent(true);
    } catch { /* */ }
    setLoading(false);
  };

  return (
    <section className="py-16 md:py-24 bg-gradient-hero relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <AnimatedReveal>
            <span className="inline-block bg-white/10 text-white/70 text-[12px] font-medium px-3 py-1 rounded-full mb-5">
              Бесплатная консультация
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight mb-4">
              Не знаете, какой
              <span className="text-accent-light"> продукт выбрать?</span>
            </h2>
            <p className="text-white/55 text-[15px] leading-relaxed mb-6 max-w-md">
              Наши специалисты помогут подобрать оптимальный курс с учётом ваших
              индивидуальных потребностей. Консультация бесплатна.
            </p>

            <div className="flex items-center gap-4 mb-6">
              <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full bg-white/15 border-2 border-primary-dark flex items-center justify-center text-white/60 text-[12px] font-bold">
                    {['НХ', 'АВ', 'СК'][i-1]}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-white/80 text-[13px] font-medium">Команда специалистов</p>
                <p className="text-white/40 text-[12px]">Биохимики и биофизики</p>
              </div>
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15}>
            <div className="bg-white rounded-[20px] p-8 shadow-elevated">
              {sent ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6">
                  <span className="text-4xl mb-3 block">✓</span>
                  <h3 className="text-lg font-bold text-charcoal mb-2">Заявка отправлена!</h3>
                  <p className="text-warm-gray text-[14px]">Мы перезвоним вам в ближайшее время.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h3 className="text-lg font-bold text-charcoal mb-1">Получить консультацию</h3>
                  <p className="text-warm-gray text-[13px] mb-4">Оставьте заявку — мы перезвоним</p>
                  <input
                    type="text" required placeholder="Ваше имя" value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                    className="w-full px-4 py-3 rounded-[12px] border border-border bg-light-gray text-charcoal text-[14px] placeholder:text-warm-gray/40 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all"
                  />
                  <input
                    type="tel" required placeholder="+7 (999) 123-45-67" value={form.phone}
                    onChange={e => setForm({...form, phone: e.target.value})}
                    className="w-full px-4 py-3 rounded-[12px] border border-border bg-light-gray text-charcoal text-[14px] placeholder:text-warm-gray/40 focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all"
                  />
                  <Button type="submit" variant="secondary" size="lg" className="w-full" disabled={loading}>
                    {loading ? 'Отправка...' : 'Получить консультацию'}
                  </Button>
                  <p className="text-warm-gray/50 text-[11px] text-center">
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
