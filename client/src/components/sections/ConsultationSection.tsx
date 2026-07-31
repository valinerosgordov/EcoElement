import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, ApiError } from '../../services/api';
import { useText } from '../../store/useTextsStore';

/** field-m + light variant on the mobile gradient card; `!` beats .field-m (same utilities layer, later in cascade). */
const fieldCls =
  'field-m max-lg:bg-white/15! max-lg:border-white/25! max-lg:text-white! max-lg:placeholder:text-white/60!';

/** «Не знаете, какой продукт выбрать?» — текст слева, форма заявки справа (макет). */
export function ConsultationSection() {
  const t = useText();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [consent, setConsent] = useState(false);
  const [offer, setOffer] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.inquiries.submit({
        name: form.name,
        phone: form.phone,
        message: form.message || 'Запрос на консультацию',
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось отправить заявку. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="shell mt-14 lg:mt-24">
      {/* Мобиле — градиентная карточка (mobile-фрейм); на lg+ светлый вариант без заливки */}
      <div className="relative rounded-[12px] overflow-hidden lg:rounded-none lg:overflow-visible">
        <div className="grad-card absolute inset-0 lg:hidden" aria-hidden="true" />

        <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 p-6 lg:p-0 lg:px-3 text-white lg:text-ink">
          {/* Текст */}
          <div>
            <span className="chip text-white/75 lg:text-subtle">{t('home.consultation.chip')}</span>
            <h2 className="mt-4 lg:mt-6 m-0 text-white lg:text-ink" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              Не знаете, какой<br />продукт выбрать?
            </h2>
            <p className="t-body mt-6 max-w-[640px] text-white lg:text-muted">
              Наши специалисты помогут подобрать оптимальный курс с учётом ваших индивидуальных потребностей.
            </p>
          </div>

          {/* Форма */}
          <div>
            <h3 className="t-h3 m-0 text-white lg:text-ink">{t('home.consultation.formTitle')}</h3>
            <p className="t-body mt-3 text-white lg:text-muted">{t('home.consultation.formSubtitle')}</p>

            {sent ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 card-m p-8">
                <h4 className="t-h4 m-0">{t('home.consultation.successTitle')}</h4>
                <p className="t-body mt-3">{t('home.consultation.successText')}</p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3">
                <input
                  type="text" required placeholder="Ваше имя" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={fieldCls}
                />
                <input
                  type="tel" required placeholder="+7 (999) 999-99-99" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={`${fieldCls} tabular-nums`}
                />
                <input
                  type="text" placeholder="Ваш вопрос" value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className={fieldCls}
                />

                <label className="flex gap-3 t-body-sm mt-3 cursor-pointer">
                  <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                  <span>Я соглашаюсь на обработку персональных данных и с условиями политики конфиденциальности</span>
                </label>
                <label className="flex gap-3 t-body-sm cursor-pointer">
                  <input type="checkbox" required checked={offer} onChange={(e) => setOffer(e.target.checked)} className="mt-0.5" />
                  <span>Я принимаю условия оферты</span>
                </label>

                {error && <p className="text-accent max-lg:text-white text-[14px] m-0">{error}</p>}

                <button type="submit" className="btn-m btn-m-primary w-full mt-3" disabled={loading}>
                  {loading ? 'Отправка…' : 'Получить консультацию'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
