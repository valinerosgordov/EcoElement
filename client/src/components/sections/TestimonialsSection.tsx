import { useState, useEffect } from 'react';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { api } from '../../services/api';
import type { Review } from '../../types';

export function TestimonialsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    api.reviews.getAll().then(data => setReviews(data.slice(0, 3))).catch(() => {});
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="py-16 md:py-24 bg-bg">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading label="Отзывы" title="Что говорят наши клиенты" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((r, i) => (
            <AnimatedReveal key={r.id} delay={i * 0.1}>
              <div className="bg-surface border border-line rounded-2xl p-6 h-full transition-colors hover:border-line-strong">
                <div className="flex gap-0.5 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <svg key={j} className={`w-4 h-4 ${j < r.rating ? 'text-mint-deep' : 'text-line-strong'}`} fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p className="text-ink text-[14px] leading-relaxed mb-5">{r.text}</p>
                <div className="pt-4 border-t border-line">
                  <p className="text-[13px] font-medium text-ink">{r.authorName}</p>
                  <p className="text-[12px] text-muted tabular-nums">{new Date(r.createdAt).toLocaleDateString('ru-RU')}</p>
                </div>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
