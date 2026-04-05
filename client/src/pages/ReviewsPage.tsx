import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';

interface ReviewItem {
  id: number;
  author: string;
  text: string;
  rating: number;
  product: string;
  date: string;
}

const reviews: ReviewItem[] = [
  { id: 1, author: 'Елена М.', text: 'Использую энтеросорбент уже полгода. Заметила значительное улучшение пищеварения и общего самочувствия. Пропало ощущение тяжести, появилась лёгкость. Рекомендую всей семье!', rating: 5, product: 'Энтеросорбент', date: '15.02.2026' },
  { id: 2, author: 'Андрей К.', text: 'Гель-бальзам помог при болях в суставах после тренировок. Эффект чувствуется уже через 15 минут — боль уходит, подвижность возвращается. Отличный продукт!', rating: 5, product: 'Гель-бальзам', date: '28.01.2026' },
  { id: 3, author: 'Ирина В.', text: 'Космецевтика от EcoElement — это что-то невероятное! Кожа стала заметно более увлажнённой и упругой уже через 2 недели. Морщинки разгладились.', rating: 5, product: 'Крем питания', date: '10.01.2026' },
  { id: 4, author: 'Марина Д.', text: 'Заказала набор для всей семьи. Муж доволен гель-бальзамом, я в восторге от крема. Даже свекровь оценила энтеросорбент! Качественная продукция.', rating: 4, product: 'Общий', date: '05.12.2025' },
  { id: 5, author: 'Сергей П.', text: 'Как спортсмен могу сказать — гель-бальзам реально работает. Использую после каждой тренировки. Мышцы восстанавливаются быстрее.', rating: 5, product: 'Гель-бальзам', date: '20.11.2025' },
  { id: 6, author: 'Наталья С.', text: 'Крем увлажнения — моё спасение зимой. Кожа не сушится, выглядит здоровой и сияющей даже в морозы. Очень довольна!', rating: 5, product: 'Крем увлажнения', date: '01.11.2025' },
];

function StarRating({ rating, interactive, onChange }: { rating: number; interactive?: boolean; onChange?: (r: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={interactive ? 'button' : undefined}
          onClick={() => interactive && onChange?.(star)}
          className={`${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'}`}
          disabled={!interactive}
        >
          <svg
            className={`w-4 h-4 ${star <= rating ? 'text-gold' : 'text-sage-dark/40'} transition-colors`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function ReviewsPage() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ author: '', text: '', rating: 5 });

  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  const inputClasses =
    'w-full px-5 py-4 rounded-2xl border border-sage-dark/60 bg-offwhite/80 backdrop-blur-sm text-charcoal placeholder:text-warm-gray/40 focus:border-gold focus:ring-2 focus:ring-gold/20 outline-none transition-all duration-300 font-body text-[15px]';

  return (
    <main className="min-h-screen">
      {/* Page hero */}
      <section className="bg-gradient-hero pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center">
          <span className="inline-block text-accent-light text-xs font-medium tracking-widest uppercase mb-4">
            Отзывы
          </span>
          <h1 className="text-3xl md:text-4xl font-semibold text-white">
            Отзывы наших клиентов
          </h1>
        </div>
      </section>

      <section className="py-20 md:py-28 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-cream/60 via-offwhite to-offwhite" />

        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 relative">
          {/* Summary */}
          <AnimatedReveal>
            <div className="flex flex-col md:flex-row items-center justify-center gap-10 mb-20 card-luxury rounded-3xl p-10 md:p-14 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="text-5xl font-heading font-bold text-gradient-green">{avgRating.toFixed(1)}</div>
                <div className="mt-2">
                  <StarRating rating={Math.round(avgRating)} />
                </div>
                <p className="text-warm-gray/60 text-sm mt-2">{reviews.length} отзывов</p>
              </div>
              <div className="h-16 w-px bg-sage-dark/20 hidden md:block" />
              <div className="text-center md:text-left">
                <p className="text-warm-gray text-sm mb-4">Поделитесь своим опытом</p>
                <Button variant="secondary" onClick={() => setShowForm(!showForm)}>
                  Оставить отзыв
                </Button>
              </div>
            </div>
          </AnimatedReveal>

          {/* Review form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="max-w-2xl mx-auto mb-16 overflow-hidden"
              >
                <form
                  className="card-luxury rounded-3xl p-10 space-y-6"
                  onSubmit={(e) => { e.preventDefault(); setShowForm(false); }}
                >
                  <div>
                    <label className="block text-xs font-medium text-warm-gray uppercase tracking-widest mb-3">Ваше имя</label>
                    <input
                      type="text"
                      required
                      value={formData.author}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                      className={inputClasses}
                      placeholder="Имя"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-warm-gray uppercase tracking-widest mb-3">Оценка</label>
                    <StarRating rating={formData.rating} interactive onChange={(r) => setFormData({ ...formData, rating: r })} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-warm-gray uppercase tracking-widest mb-3">Отзыв</label>
                    <textarea
                      required
                      rows={4}
                      value={formData.text}
                      onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                      className={`${inputClasses} resize-none`}
                      placeholder="Расскажите о вашем опыте"
                    />
                  </div>
                  <div className="flex gap-4">
                    <Button type="submit">Отправить</Button>
                    <Button variant="ghost" onClick={() => setShowForm(false)}>Отмена</Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Reviews grid */}
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {reviews.map((review) => (
              <motion.div
                key={review.id}
                variants={staggerItem}
                className="card-luxury rounded-3xl p-8 md:p-10"
              >
                <div className="flex items-center justify-between mb-5">
                  <StarRating rating={review.rating} />
                  <span className="text-xs text-warm-gray/50">{review.date}</span>
                </div>

                {/* Quote icon */}
                <svg className="w-6 h-6 text-gold/20 mb-3" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                </svg>

                <p className="text-charcoal leading-relaxed text-[15px] mb-6 italic font-accent">
                  &laquo;{review.text}&raquo;
                </p>

                <div className="divider-gold w-8 mb-4" />

                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-charcoal text-sm">{review.author}</span>
                  <span className="text-xs text-warm-gray/60 bg-sage/40 px-3 py-1 rounded-full">{review.product}</span>
                </div>
              </motion.div>
            ))}
          </StaggerContainer>
        </div>
      </section>
    </main>
  );
}
