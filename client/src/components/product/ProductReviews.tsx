import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { buildReviewPages } from '../../content/reviewPages';
import { ReviewCard } from '../shared/ReviewCard';
import type { Product, Review } from '../../types';

export function ProductReviews({ product }: { product: Product }) {
  const [state, setState] = useState<{ reviews: Review[]; loading: boolean; error: boolean }>({ reviews: [], loading: true, error: false });
  const [group, setGroup] = useState('');
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    api.reviews.getAll(product.id).then(reviews => {
      if (active) setState({ reviews, loading: false, error: false });
    }).catch(() => { if (active) setState({ reviews: [], loading: false, error: true }); });
    api.reviews.getGroups().then(groups => { if (active) setGroup(groups.find(g => g.productSlugs.includes(product.slug))?.key ?? ''); }).catch(() => {});
    return () => { active = false; };
  }, [product.id, product.slug, retry]);
  const pages = useMemo(() => buildReviewPages(state.reviews), [state.reviews]);
  return (
    <section id="product-reviews" aria-labelledby="product-reviews-title" className="mt-16 scroll-mt-24 lg:mt-24">
      <h2 id="product-reviews-title" className="t-h2">Отзывы о продукте</h2>
      <p className="t-body mt-3 text-muted">{product.name}</p>
      <Link to={group ? `/reviews?group=${encodeURIComponent(group)}` : '/reviews'} className="btn-m btn-m-primary mt-6">Все отзывы и форма отзыва</Link>
      {state.loading && <p role="status" className="mt-8">Загрузка отзывов…</p>}
      {state.error && <p role="alert" className="mt-8">Не удалось загрузить отзывы. <button className="underline" onClick={() => setRetry(v => v + 1)}>Повторить</button></p>}
      {!state.loading && !state.error && state.reviews.length === 0 && <p className="mt-8 text-muted">Об этом продукте пока нет отзывов.</p>}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">{(pages[page - 1] ?? []).map(review => <ReviewCard key={review.id} review={review} />)}</div>
      {pages.length > 1 && <nav aria-label="Страницы отзывов о продукте" className="mt-8 flex flex-wrap gap-2">{pages.map((_, index) => <button
        key={index} aria-current={page === index + 1 ? 'page' : undefined} className={`h-10 min-w-10 rounded-xl ${page === index + 1 ? 'bg-primary text-white' : 'bg-white text-primary'}`}
        onClick={() => { setPage(index + 1); document.getElementById('product-reviews')?.scrollIntoView({ behavior: 'smooth' }); }}>
        {index + 1}
      </button>)}</nav>}
    </section>
  );
}
