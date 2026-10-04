import { useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../../services/api';
import { useText } from '../../store/useTextsStore';

/** «Остались вопросы?» — тёмный блок: форма слева, фото с карточками контактов справа. */
export function ContactSection() {
  const t = useText();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [consent, setConsent] = useState(false);
  const [offer, setOffer] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(false);
    setLoading(true);
    try {
      await api.inquiries.submit(form);
      setSubmitted(true);
      setForm({ name: '', phone: '', message: '' });
    } catch {
      setSubmitError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="shell mt-14 lg:mt-24">
      <div className="block-card">
        <img src="/images/contacts-bg.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 grad-deep" />

        <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 p-5 sm:p-8 lg:p-12">
          {/* Форма */}
          <div className="text-white">
            <span className="chip chip-light">{t('home.contact.chip')}</span>
            <h2 className="text-white mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              {t('home.contact.title')}
            </h2>
            <p className="t-body text-white mt-6 max-w-[640px]">
              {t('home.contact.description')}
            </p>

            {submitted ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-10 rounded-[12px] border border-white/40 p-8">
                <h3 className="text-white t-h4 m-0">{t('home.consultation.successTitle')}</h3>
                <p className="t-body text-white/90 mt-3 m-0">{t('home.contact.successText', 'Мы свяжемся с вами в ближайшее время.')}</p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-3">
                <input
                  type="text" required placeholder="Ваше имя" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="field-m field-m-light"
                />
                <input
                  type="tel" required placeholder="+7 (999) 999-99-99" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="field-m field-m-light tabular-nums"
                />
                <input
                  type="text" placeholder="Ваш вопрос" value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="field-m field-m-light"
                />

                <label className="flex gap-3 t-body-sm text-white/90 mt-3 cursor-pointer">
                  <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                  <span>Я соглашаюсь на обработку персональных данных и с условиями политики конфиденциальности</span>
                </label>
                <label className="flex gap-3 t-body-sm text-white/90 cursor-pointer">
                  <input type="checkbox" required checked={offer} onChange={(e) => setOffer(e.target.checked)} className="mt-0.5" />
                  <span>Я принимаю условия оферты</span>
                </label>

                {submitError && <p className="text-white text-[14px] m-0">Не удалось отправить заявку. Попробуйте позже.</p>}

                <button type="submit" className="btn-m btn-m-primary w-full mt-3" disabled={loading}>
                  {loading ? 'Отправка…' : t('home.contact.submit')}
                </button>
              </form>
            )}
          </div>

          {/* Фото с карточками контактов */}
          <div className="relative rounded-[24px] overflow-hidden min-h-[420px] lg:min-h-[571px]">
            <img
              src="/images/contacts-sea.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />

            <div className="relative h-full flex flex-col items-end justify-between gap-4 p-4 lg:p-6">
              <div className="grad-card rounded-[12px] p-6 w-full max-w-[384px] text-white">
                <h3 className="text-white text-[24px] lg:text-[32px] leading-none m-0">Телефон</h3>
                <a href={`tel:${t('contacts.phone1').replace(/[^+\d]/g, '')}`} className="block no-underline text-white text-[17px] lg:text-[22px] mt-6">{t('contacts.phone1')}</a>
                <a href={`tel:${t('contacts.phone2').replace(/[^+\d]/g, '')}`} className="block no-underline text-white text-[17px] lg:text-[22px] mt-2">{t('contacts.phone2')}</a>
              </div>

              <div className="grad-card rounded-[12px] p-6 w-full max-w-[384px] text-white">
                <h3 className="text-white text-[24px] lg:text-[32px] leading-none m-0">Email</h3>
                <a href={`mailto:${t('contacts.email')}`} className="block no-underline text-white text-[17px] lg:text-[22px] mt-6">{t('contacts.email')}</a>
              </div>

              <div className="grad-card rounded-[12px] p-6 w-full max-w-[384px] text-white">
                <h3 className="text-white text-[24px] lg:text-[32px] leading-none m-0">Режим работы:</h3>
                <p className="text-white text-[17px] lg:text-[22px] mt-6 m-0">{t('contacts.schedule1')}</p>
                <p className="text-white text-[17px] lg:text-[22px] mt-2 m-0">{t('contacts.schedule2')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
