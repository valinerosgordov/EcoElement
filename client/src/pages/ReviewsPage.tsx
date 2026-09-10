import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Star } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { buildReviewPages } from '../content/reviewPages';
import type { Review } from '../types';

function StarRating({
  rating,
  interactive,
  onChange,
  size = 'sm',
}: {
  rating: number;
  interactive?: boolean;
  onChange?: (r: number) => void;
  size?: 'sm' | 'lg';
}) {
  const px = size === 'lg' ? 24 : 14;
  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => interactive && onChange?.(star)}
          className={interactive ? 'cursor-pointer' : 'cursor-default'}
          disabled={!interactive}
          aria-label={`Оценка ${star}`}
        >
          <Star
            size={px}
            strokeWidth={1.5}
            className={`transition-colors ${star <= rating ? 'text-primary' : 'text-line-strongest'}`}
            fill={star <= rating ? 'currentColor' : 'none'}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  // Reviews carried over from the previous site were collected without a star
  // rating (stored as 0) — show no stars rather than an invented score.
  const hasRating = review.rating >= 1;

  return (
    <article className="rounded-xl border border-[#D7E3F2] p-6">
      {hasRating && <StarRating rating={review.rating} />}
      <h3 className={`font-display text-[24px] font-semibold leading-tight text-ink ${hasRating ? 'mt-3 md:mt-6' : ''}`}>
        {review.authorName}
      </h3>
      <p className="mt-2 text-[18px] text-[#3F4F6A]/50 tabular-nums md:mt-3">
        {new Date(review.createdAt).toLocaleDateString('ru-RU')}
      </p>
      {review.videoUrl && (
        <video
          controls
          playsInline
          preload="metadata"
          aria-label={`Видеоотзыв: ${review.authorName}`}
          className="mx-auto mt-3 h-[260px] w-full max-w-[480px] rounded-xl bg-ink object-contain md:mt-6 md:h-[300px]"
          src={review.videoUrl}
        >
          Ваш браузер не поддерживает воспроизведение видео.
        </video>
      )}
      {review.imageUrls?.map((src) => (
        <a
          key={src}
          href={src}
          target="_blank"
          rel="noreferrer"
          aria-label={`Открыть фото: ${review.authorName}`}
          className="mt-3 block rounded-xl focus-visible:outline-2 focus-visible:outline-primary md:mt-6"
        >
          <img
            src={src}
            alt={`${review.authorName} — результат применения`}
            loading="lazy"
            className="max-h-[420px] w-full cursor-zoom-in rounded-xl bg-[#F3F7FB] object-contain"
          />
        </a>
      ))}
      {review.text && (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#3F4F6A] md:mt-6 md:text-[18px]">
          {review.text}
        </p>
      )}
    </article>
  );
}

export function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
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

  const reviewPages = useMemo(() => buildReviewPages(reviews), [reviews]);
  const totalPages = reviewPages.length;
  const pageReviews = reviewPages[page - 1] ?? [];

  const selectPage = (value: number) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const inputCls =
    'w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink placeholder:text-subtle transition-colors focus:border-primary outline-none md:text-[16px]';
  const labelCls = 'mb-2 block text-[14px] text-[#3F4F6A] md:text-[15px]';

  return (
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-8 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2">/</span>
            <span className="text-subtle">Отзывы</span>
          </nav>

          <div className="mt-10 md:mt-14">
            <span className="chip chip-ink">Почему нас выбирают</span>
            <h1 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              Отзывы наших клиентов
            </h1>
          </div>

          <div className="mt-8 md:mt-12">
            <button
              type="button"
              onClick={() => setShowForm(!showForm)}
              className="btn-m btn-m-primary"
            >
              {showForm ? 'Закрыть' : 'Оставить отзыв'}
            </button>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-12">
        <div className="shell">
          {/* Submit form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <form
                  onSubmit={handleSubmit}
                  className="mb-8 max-w-2xl space-y-5 card-m p-6 md:mb-10 md:p-8"
                >
                  <div>
                    <label className={labelCls}>Ваше имя</label>
                    <input
                      type="text" required value={formData.authorName}
                      onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                      className={`h-12 ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Оценка</label>
                    <StarRating
                      rating={formData.rating}
                      interactive
                      size="lg"
                      onChange={(r) => setFormData({ ...formData, rating: r })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Отзыв</label>
                    <textarea
                      required rows={4} value={formData.text}
                      onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                      className={`resize-none py-3 ${inputCls}`}
                    />
                  </div>
                  {submitError && <p className="text-[14px] text-danger">{submitError}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-m btn-m-primary disabled:cursor-default disabled:opacity-60"
                  >
                    {submitting ? 'Отправка...' : 'Отправить отзыв'}
                  </button>
                  <p className="text-[13px] text-subtle">Отзыв будет опубликован после модерации</p>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {submitted && (
            <div className="mb-8 max-w-2xl rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-[15px] text-primary-dark">
              Спасибо! Ваш отзыв отправлен на модерацию.
            </div>
          )}

          {/* Reviews list */}
          {loading && <div className="py-24 text-center text-[14px] text-muted">Загрузка…</div>}

          {!loading && reviews.length === 0 && (
            <div className="card-m p-12 text-center t-body text-muted">
              Пока нет отзывов. Будьте первым!
            </div>
          )}

          {!loading && reviews.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {pageReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => selectPage(n)}
                      className={`h-10 min-w-10 rounded-xl px-2 text-[16px] tabular-nums transition-colors md:text-[18px] ${
                        n === page ? 'bg-primary text-white' : 'text-primary hover:bg-primary/10'
                      }`}
                      aria-label={`Страница ${n}`}
                      aria-current={n === page ? 'page' : undefined}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
