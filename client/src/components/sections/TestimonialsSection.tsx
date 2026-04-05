import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';

const testimonials = [
  {
    id: 1,
    author: 'Елена М.',
    text: 'Использую энтеросорбент уже полгода. Заметила значительное улучшение пищеварения и общего самочувствия. Рекомендую всей семье!',
    rating: 5,
    product: 'Энтеросорбент-регенерант',
  },
  {
    id: 2,
    author: 'Андрей К.',
    text: 'Гель-бальзам помог при болях в суставах после тренировок. Эффект чувствуется уже через 15 минут. Отличный продукт!',
    rating: 5,
    product: 'Гель-бальзам',
  },
  {
    id: 3,
    author: 'Ирина В.',
    text: 'Космецевтика от EcoElement — это что-то невероятное! Кожа стала заметно более увлажнённой и упругой уже через 2 недели.',
    rating: 5,
    product: 'Интеллектуальная космецевтика',
  },
];

export function TestimonialsSection() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="py-28 md:py-36 bg-light-gray">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Отзывы"
          title="Что говорят клиенты"
        />

        <AnimatedReveal>
          <div className="max-w-3xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={current}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
                className="bg-white rounded-2xl p-10 md:p-16 text-center border border-border"
              >
                {/* Stars */}
                <div className="flex gap-1 justify-center mb-8">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className={`w-4 h-4 ${i < testimonials[current].rating ? 'text-star' : 'text-border'}`} fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>

                <blockquote className="font-heading text-2xl md:text-3xl lg:text-4xl text-charcoal italic font-normal leading-snug mb-10">
                  &laquo;{testimonials[current].text}&raquo;
                </blockquote>

                <div className="w-12 h-0.5 bg-accent mx-auto mb-6" />

                <p className="font-body font-semibold text-charcoal text-sm tracking-wider uppercase">{testimonials[current].author}</p>
                <p className="text-xs text-warm-gray mt-1.5">{testimonials[current].product}</p>
              </motion.div>
            </AnimatePresence>

            {/* Dots */}
            <div className="flex justify-center gap-2.5 mt-10">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`rounded-full transition-all duration-400 ${
                    i === current ? 'bg-accent w-8 h-2' : 'bg-border-dark w-2 h-2 hover:bg-warm-gray'
                  }`}
                  aria-label={`Отзыв ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </AnimatedReveal>
      </div>
    </section>
  );
}
