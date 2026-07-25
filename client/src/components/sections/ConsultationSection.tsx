import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, ApiError } from '../../services/api';

/** «Не знаете, какой продукт выбрать?» — текст слева, форма заявки справа (макет). */
export function ConsultationSection() {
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 px-1 lg:px-3">
        {/* Текст */}
        <div>
          <span className="chip chip-ink">Бесплатная консультация</span>
          <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
            Не знаете, какой<br />продукт выбрать?
          </h2>
          <p className="t-body mt-6 max-w-[640px]">
            Наши специалисты помогут подобрать оптимальный курс с учётом ваших индивидуальных потребностей.
          </p>
        </div>

        {/* Форма */}
        <div>
          <h3 className="t-h3 m-0">Заявка на консультацию</h3>
          <p className="t-body mt-3">Оставьте заявку и наши специалисты свяжутся с Вами</p>

          {sent ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 card-m p-8">
              <h4 className="t-h4 m-0">Заявка отправлена</h4>
              <p className="t-body mt-3">Мы перезвоним вам в ближайшее время.</p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3">
              <input
                type="text" required placeholder="Ваше имя" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="field-m"
              />
              <input
                type="tel" required placeholder="+7 (999) 999-99-99" value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="field-m tabular-nums"
              />
              <input
                type="text" placeholder="Ваш вопрос" value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="field-m"
              />

              <label className="flex gap-3 t-body-sm mt-3 cursor-pointer">
                <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                <span>Я соглашаюсь на обработку персональных данных и с условиями политики конфиденциальности</span>
              </label>
              <label className="flex gap-3 t-body-sm cursor-pointer">
                <input type="checkbox" required checked={offer} onChange={(e) => setOffer(e.target.checked)} className="mt-0.5" />
                <span>Я принимаю условия оферты</span>
              </label>

              {error && <p className="text-accent text-[14px] m-0">{error}</p>}

              <button type="submit" className="btn-m btn-m-primary w-full mt-3" disabled={loading}>
                {loading ? 'Отправка…' : 'Получить консультацию'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
