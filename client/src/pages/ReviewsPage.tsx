import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { api } from '../services/api';
import type { Review } from '../types';

function StarRating({ rating, interactive, onChange }: { rating: number; interactive?: boolean; onChange?: (r: number) => void }) {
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
          <svg className={`w-5 h-5 ${star <= rating ? 'text-star' : 'text-border-dark'} transition-colors`} fill="currentColor" viewBox="0 0 20 20">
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
    try {
      await api.reviews.submit({ ...formData, productId: null });
      setSubmitted(true);
      setShowForm(false);
      setFormData({ authorName: '', text: '', rating: 5 });
    } catch { /* */ }
    setSubmitting(false);
  };

  return (
    <main className="min-h-screen">
      <section className="bg-gradient-hero pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center">
          <span className="inline-block text-accent-light text-xs font-medium tracking-widest uppercase mb-4">Отзывы</span>
          <h1 className="text-3xl md:text-4xl font-bold text-white">Отзывы наших клиентов</h1>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-12">
          {/* Summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold text-charcoal">{avgRating}</span>
              <div>
                <StarRating rating={Math.round(Number(avgRating))} />
                <p className="text-[13px] text-warm-gray mt-1">{reviews.length} отзывов</p>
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
                <form onSubmit={handleSubmit} className="bg-cream rounded-[20px] p-6 space-y-4">
                  <div>
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Ваше имя *</label>
                    <input type="text" required value={formData.authorName} onChange={e => setFormData({...formData, authorName: e.target.value})}
                      className="w-full px-4 py-2.5 rounded-[12px] border border-border bg-white text-charcoal text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Оценка</label>
                    <StarRating rating={formData.rating} interactive onChange={r => setFormData({...formData, rating: r})} />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-charcoal mb-1">Отзыв *</label>
                    <textarea required rows={3} value={formData.text} onChange={e => setFormData({...formData, text: e.target.value})}
                      className="w-full px-4 py-2.5 rounded-[12px] border border-border bg-white text-charcoal text-[14px] focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none resize-none" />
                  </div>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Отправка...' : 'Отправить отзыв'}
                  </Button>
                  <p className="text-[12px] text-warm-gray">Отзыв будет опубликован после модерации</p>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {submitted && (
            <div className="bg-success/10 text-success text-[14px] px-4 py-3 rounded-[12px] mb-6">
              Спасибо! Ваш отзыв отправлен на модерацию.
            </div>
          )}

          {/* Reviews list */}
          {loading ? (
            <p className="text-warm-gray text-center py-10">Загрузка отзывов...</p>
          ) : reviews.length === 0 ? (
            <p className="text-warm-gray text-center py-10">Пока нет отзывов. Будьте первым!</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((r, i) => (
                <AnimatedReveal key={r.id} delay={i * 0.05}>
                  <div className="bg-cream rounded-[20px] p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[13px]">
                          {r.authorName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[14px] font-semibold text-charcoal">{r.authorName}</p>
                          <p className="text-[11px] text-warm-gray">{new Date(r.createdAt).toLocaleDateString('ru-RU')}</p>
                        </div>
                      </div>
                      <StarRating rating={r.rating} />
                    </div>
                    <p className="text-charcoal text-[14px] leading-relaxed">{r.text}</p>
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
