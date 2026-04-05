import { useState } from 'react';
import { motion } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Button } from '../ui/Button';

interface ContactLine {
  text: string;
  href?: string;
  muted?: boolean;
}

interface ContactInfoItem {
  icon: React.ReactNode;
  title: string;
  lines: ContactLine[];
}

const contactInfo: ContactInfoItem[] = [
  {
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    ),
    title: 'Телефон',
    lines: [
      { text: '+7 (985) 394-90-91', href: 'tel:+79853949091' },
      { text: '+7 (985) 877-00-58', href: 'tel:+79858770058' },
    ],
  },
  {
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    ),
    title: 'Email',
    lines: [
      { text: 'ecoelement@inbox.ru', href: 'mailto:ecoelement@inbox.ru' },
    ],
  },
  {
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    ),
    title: 'Время работы',
    lines: [
      { text: 'Пн–Пт: 10:00–19:00' },
      { text: 'Сб–Вс: выходной', muted: true },
    ],
  },
];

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
    } catch {
      // Will be handled properly when backend is connected
    } finally {
      setLoading(false);
    }
  };

  const inputClasses =
    'w-full px-5 py-4 rounded-2xl border border-sage-dark/60 bg-offwhite/80 backdrop-blur-sm text-charcoal placeholder:text-warm-gray/40 focus:border-gold focus:ring-2 focus:ring-gold/20 outline-none transition-all duration-300 font-body text-[15px]';

  return (
    <section id="contact" className="py-32 md:py-40 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-cream via-offwhite to-sage/30" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-gold/5 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-forest/5 to-transparent rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
        <SectionHeading
          label="Связаться"
          title="Остались вопросы?"
          description="Напишите нам и мы ответим в течение рабочего дня"
        />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-16 max-w-6xl mx-auto">
          {/* Form — takes 3 of 5 columns */}
          <AnimatedReveal className="lg:col-span-3">
            <div className="card-luxury rounded-3xl p-10 md:p-14">
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-12"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-forest/10 to-forest/5 flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-forest" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="font-heading text-2xl font-bold text-charcoal mb-3">Спасибо!</h3>
                  <p className="text-warm-gray text-lg">Мы свяжемся с вами в ближайшее время.</p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="mt-6 text-gold hover:text-gold-dark text-sm font-medium transition-colors"
                  >
                    Отправить ещё сообщение
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="name" className="block text-xs font-medium text-warm-gray uppercase tracking-widest mb-3">
                        Имя
                      </label>
                      <input
                        id="name"
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className={inputClasses}
                        placeholder="Ваше имя"
                      />
                    </div>
                    <div>
                      <label htmlFor="phone" className="block text-xs font-medium text-warm-gray uppercase tracking-widest mb-3">
                        Телефон
                      </label>
                      <input
                        id="phone"
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className={inputClasses}
                        placeholder="+7 (___) ___-__-__"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-xs font-medium text-warm-gray uppercase tracking-widest mb-3">
                      Сообщение
                    </label>
                    <textarea
                      id="message"
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className={`${inputClasses} resize-none`}
                      placeholder="Ваш вопрос или комментарий"
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={loading}>
                    {loading ? 'Отправка...' : 'Отправить сообщение'}
                  </Button>
                </form>
              )}
            </div>
          </AnimatedReveal>

          {/* Contact info — takes 2 of 5 columns */}
          <AnimatedReveal delay={0.2} className="lg:col-span-2">
            <div className="space-y-8 lg:pt-6">
              {contactInfo.map((item) => (
                <div key={item.title} className="group flex items-start gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-forest/10 to-forest/5 flex items-center justify-center shrink-0 group-hover:from-gold/15 group-hover:to-gold/5 transition-all duration-500">
                    <svg className="w-6 h-6 text-forest group-hover:text-gold transition-colors duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {item.icon}
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-heading text-sm font-bold text-charcoal uppercase tracking-wider mb-2">{item.title}</h4>
                    {item.lines.map((line) =>
                      line.href ? (
                        <a
                          key={line.text}
                          href={line.href}
                          className="block text-warm-gray hover:text-forest transition-colors no-underline text-[15px] leading-relaxed"
                        >
                          {line.text}
                        </a>
                      ) : (
                        <p
                          key={line.text}
                          className={`text-[15px] leading-relaxed ${line.muted ? 'text-warm-gray/50 text-sm' : 'text-warm-gray'}`}
                        >
                          {line.text}
                        </p>
                      )
                    )}
                  </div>
                </div>
              ))}

              {/* Social links */}
              <div className="pt-8">
                <div className="divider-gold w-12 mb-8" />
                <p className="text-xs text-warm-gray uppercase tracking-widest mb-5">Мы в социальных сетях</p>
                <div className="flex gap-4">
                  {[
                    {
                      label: 'Telegram',
                      path: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z',
                    },
                    {
                      label: 'VK',
                      path: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.77 13.25h-1.37c-.52 0-.68-.42-1.6-1.36-.81-.78-1.16-.88-1.36-.88-.28 0-.36.08-.36.46v1.24c0 .33-.1.52-1 .52-1.47 0-3.1-.89-4.25-2.56C4.56 10.81 4.1 9.2 4.1 8.88c0-.2.08-.38.46-.38h1.37c.34 0 .47.16.6.52.66 1.9 1.77 3.57 2.22 3.57.17 0 .25-.08.25-.51V10.3c-.05-.88-.52-.95-.52-1.27 0-.16.13-.32.34-.32h2.16c.29 0 .39.16.39.5v2.67c0 .29.13.39.21.39.17 0 .32-.1.63-.42.98-1.1 1.68-2.78 1.68-2.78.09-.2.25-.38.59-.38h1.37c.41 0 .5.21.41.5-.17.84-1.87 3.2-1.87 3.2-.15.24-.2.35 0 .62.15.2.63.62.96 1 .65.7 1.15 1.3 1.28 1.71.15.41-.07.62-.48.62z',
                    },
                  ].map((social) => (
                    <a
                      key={social.label}
                      href="#"
                      className="w-12 h-12 rounded-2xl border border-sage-dark/40 hover:border-gold/50 hover:bg-gold/5 text-warm-gray hover:text-gold flex items-center justify-center transition-all duration-300"
                      aria-label={social.label}
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d={social.path} />
                      </svg>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
