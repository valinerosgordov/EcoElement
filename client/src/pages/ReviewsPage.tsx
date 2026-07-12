import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { api, ApiError } from '../services/api';
import type { Review } from '../types';

function StarRating({
  rating,
  interactive,
  onChange,
  size = 'md',
}: {
  rating: number;
  interactive?: boolean;
  onChange?: (r: number) => void;
  size?: 'sm' | 'md';
}) {
  const px = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => interactive && onChange?.(star)}
          className={`${interactive ? 'cursor-pointer' : 'cursor-default'}`}
          disabled={!interactive}
        >
          <svg
            className={`${px} ${star <= rating ? 'text-mint-deep' : 'text-line-strong'} transition-colors`}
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
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ authorName: '', text: '', rating: 5 });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    api.reviews.getAll()
      .then(setReviews)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      await api.reviews.submit({ ...formData, productId: null });
      setSubmitted(true);
      setShowForm(false);
      setFormData({ authorName: '', text: '', rating: 5 });
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : 'Не удалось отправить отзыв. Попробуйте позже.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = "w-full px-4 py-3 rounded-md border border-line-strong bg-surface text-ink text-[14px] placeholder:text-subtle focus:border-mint-deep focus:ring-2 focus:ring-mint-deep/20 outline-none transition-all";
  const labelCls = "block text-[11px] font-medium uppercase tracking-[0.14em] text-ink mb-2";

  return (
    <main className="min-h-screen bg-bg">
      {/* Page hero · light */}
      <section className="pt-32 pb-12 md:pt-40 md:pb-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
              Отзывы
            </span>
            <span className="h-px w-10 bg-line-strong" />
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.05] tracking-tight max-w-3xl">
            Отзывы наших клиентов
          </h1>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-12">
          {/* Summary + CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-8 border-b border-line">
            <div className="flex items-center gap-5">
              <span className="font-display text-5xl font-semibold text-ink tabular-nums leading-none">{avgRating}</span>
              <div>
                <StarRating rating={Math.round(Number(avgRating))} />
                <p className="text-[12px] text-muted mt-1.5 tabular-nums">{reviews.length} отзывов</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => setShowForm(!showForm)}>
              {showForm ? 'Закрыть' : 'Оставить отзыв'}
            </Button>
          </div>

          {/* Submit form */}
          <AnimatePresence>
            {showForm && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mb-10">
                <form onSubmit={handleSubmit} className="bg-surface border border-line rounded-2xl p-6 space-y-4">
                  <div>
                    <label className={labelCls}>Ваше имя</label>
                    <input
                      type="text" required value={formData.authorName}
                      onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Оценка</label>
                    <StarRating rating={formData.rating} interactive onChange={(r) => setFormData({ ...formData, rating: r })} />
                  </div>
                  <div>
                    <label className={labelCls}>Отзыв</label>
                    <textarea
                      required rows={4} value={formData.text}
                      onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                      className={`${inputCls} resize-none`}
                    />
                  </div>
                  {submitError && <p className="text-red-600 text-[13px]">{submitError}</p>}
                  <Button type="submit" arrow disabled={submitting}>
                    {submitting ? 'Отправка...' : 'Отправить отзыв'}
                  </Button>
                  <p className="text-subtle text-[11px]">Отзыв будет опубликован после модерации</p>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {submitted && (
            <div className="bg-mint-deep/10 text-mint-deep text-[14px] px-4 py-3 rounded-md mb-6 border border-mint-deep/20">
              Спасибо! Ваш отзыв отправлен на модерацию.
            </div>
          )}

          {/* Reviews list */}
          {loading ? (
            <p className="text-muted text-center py-10 text-[14px]">Загрузка отзывов...</p>
          ) : reviews.length === 0 ? (
            <p className="text-muted text-center py-10 text-[14px]">Пока нет отзывов. Будьте первым!</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r, i) => (
                <AnimatedReveal key={r.id} delay={i * 0.05}>
                  <div className="bg-surface border border-line rounded-2xl p-6 transition-colors hover:border-line-strong">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-mint-deep/10 flex items-center justify-center text-mint-deep font-medium text-[13px]">
                          {r.authorName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[14px] font-medium text-ink">{r.authorName}</p>
                          <p className="text-[11px] text-muted tabular-nums">{new Date(r.createdAt).toLocaleDateString('ru-RU')}</p>
                        </div>
                      </div>
                      <StarRating rating={r.rating} size="sm" />
                    </div>
                    <p className="text-ink text-[14px] leading-relaxed">{r.text}</p>
                  </div>
                </AnimatedReveal>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
