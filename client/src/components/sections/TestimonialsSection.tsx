import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useText } from '../../store/useTextsStore';
import type { Review } from '../../types';

/** «Что говорят наши клиенты» — три карточки отзывов и пара кнопок (макет). */
export function TestimonialsSection() {
  const t = useText();
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    api.reviews.getAll().then((data) => setReviews(data.slice(0, 3))).catch(() => {});
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="shell mt-14 lg:mt-24">
      <div className="px-1 lg:px-3">
        <span className="chip chip-ink">{t('home.reviews.chip')}</span>
        <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
          {t('home.reviews.title')}
        </h2>

        <div className="mt-10 lg:mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((r) => (
            <div key={r.id} className="card-m p-6 flex flex-col">
              <div className="flex gap-1" aria-label={`Оценка ${r.rating} из 5`}>
                {[...Array(5)].map((_, j) => (
                  <svg key={j} className={`w-3.5 h-3.5 ${j < r.rating ? 'text-primary' : 'text-line-strong'}`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <h3 className="t-h4 m-0 mt-6">{r.authorName}</h3>
              <p className="t-body mt-2 tabular-nums m-0">{new Date(r.createdAt).toLocaleDateString('ru-RU')}</p>
              <p className="t-body mt-6 m-0">{r.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Link to="/reviews" className="btn-m btn-m-primary">Оставить отзыв</Link>
          <Link to="/reviews" className="btn-m btn-m-outline">Смотреть все</Link>
        </div>
      </div>
    </section>
  );
}
