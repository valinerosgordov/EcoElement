import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ReviewCard, StarRating } from '../components/shared/ReviewCard';
import { useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../services/api';
import { buildReviewPages } from '../content/reviewPages';
import type { Review, ReviewProductGroup } from '../types';


export function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const groupKey = searchParams.get('group') ?? '';
  const [groups, setGroups] = useState<ReviewProductGroup[]>([]);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [formGroup, setFormGroup] = useState(groupKey);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ authorName: '', text: '', rating: 5 });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.reviews.getAll(), api.reviews.getGroups()])
      .then(([items, options]) => { if (active) { setReviews(items); setGroups(options); } })
      .catch(() => { if (active) setError('Не удалось загрузить отзывы. Повторите попытку.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const filteredReviews = useMemo(() => groupKey ? reviews.filter(r => r.productGroupKeys?.includes(groupKey)) : reviews, [reviews, groupKey]);
  const reviewPages = useMemo(() => buildReviewPages(filteredReviews), [filteredReviews]);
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
      await api.reviews.submit({ ...formData, productId: null, productGroupKey: formGroup || null });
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
          <div role="group" aria-label="Отзывы по продуктам" className="mt-8 flex flex-wrap gap-2">
            {[{ key: '', name: 'Все отзывы' }, ...groups].map(group => (
              <button key={group.key} type="button" aria-pressed={groupKey === group.key}
                onClick={() => { setSearchParams(group.key ? { group: group.key } : {}); setPage(1); setFormGroup(group.key); }}
                className={`rounded-xl border px-4 py-3 text-sm ${groupKey === group.key ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink'}`}>
                {group.name} ({group.key ? reviews.filter(r => r.productGroupKeys?.includes(group.key)).length : reviews.length})
              </button>
            ))}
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
                    <label htmlFor="review-product" className={labelCls}>Продукт</label>
                    <select id="review-product" value={formGroup} onChange={e => setFormGroup(e.target.value)} className={`h-12 ${inputCls}`}>
                      <option value="">Общий отзыв</option>
                      {groups.map(group => <option key={group.key} value={group.key}>{group.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="review-author" className={labelCls}>Ваше имя</label>
                    <input
                      id="review-author"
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
                    <label htmlFor="review-text" className={labelCls}>Отзыв</label>
                    <textarea
                      id="review-text"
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

          {!loading && error && <div role="alert" className="card-m p-8">{error} <button type="button" className="underline" onClick={() => { setError(''); setLoading(true); setRetry(v => v + 1); }}>Повторить</button></div>}
          {!loading && !error && filteredReviews.length === 0 && (
            <div className="card-m p-12 text-center t-body text-muted">
              Пока нет отзывов. Будьте первым!
            </div>
          )}

          {!loading && !error && filteredReviews.length > 0 && (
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
