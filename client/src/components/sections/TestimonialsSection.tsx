import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';

const reviews = [
  {
    author: 'Елена М.',
    text: 'Использую энтеросорбент уже полгода. Заметила значительное улучшение пищеварения и общего самочувствия.',
    product: 'Энтеросорбент',
    rating: 5,
  },
  {
    author: 'Андрей К.',
    text: 'Гель-бальзам помог при болях в суставах после тренировок. Эффект чувствуется через 15 минут.',
    product: 'Гель-бальзам',
    rating: 5,
  },
  {
    author: 'Ирина В.',
    text: 'Кожа стала заметно более увлажнённой и упругой уже через 2 недели. Очень довольна результатом.',
    product: 'Крем питания',
    rating: 5,
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Отзывы"
          title="Что говорят клиенты"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((review, i) => (
            <AnimatedReveal key={review.author} delay={i * 0.1}>
              <div className="bg-cream rounded-xl p-7 h-full flex flex-col">
                {/* Stars */}
                <div className="flex gap-0.5 mb-4">
                  {[...Array(review.rating)].map((_, j) => (
                    <svg key={j} className="w-4 h-4 text-star" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>

                <p className="text-charcoal text-[14px] leading-relaxed flex-1 mb-5">
                  «{review.text}»
                </p>

                <div className="pt-4 border-t border-border">
                  <p className="text-[13px] font-semibold text-charcoal">{review.author}</p>
                  <p className="text-[12px] text-warm-gray">{review.product}</p>
                </div>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
