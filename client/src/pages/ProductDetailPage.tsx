import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { ProductCategory } from '../types';
import type { Product } from '../types';
import { useCartStore } from '../store/useCartStore';
import { api } from '../services/api';

function AccordionItem({ title, children, defaultOpen }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false);

  return (
    <div className="border-b border-border last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full py-5 flex items-center justify-between text-left group"
      >
        <span className="font-body text-sm font-semibold text-charcoal uppercase tracking-wider group-hover:text-accent transition-colors">
          {title}
        </span>
        <motion.svg
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.3 }}
          className="w-4 h-4 text-warm-gray/60 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
        </motion.svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="pb-6 text-warm-gray text-sm leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const addItem = useCartStore((s) => s.addItem);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.products.getBySlug(slug)
      .then(setProduct)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="pt-36 pb-24">
        <div className="max-w-7xl mx-auto px-6 text-center text-warm-gray">Загрузка...</div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="pt-36 pb-24">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h1 className="font-heading text-3xl text-charcoal mb-6">Продукт не найден</h1>
          <Link to="/products">
            <Button variant="outline">Вернуться в каталог</Button>
          </Link>
        </div>
      </main>
    );
  }

  const categoryLabel = product.category === ProductCategory.Health ? 'Здоровье' : 'Красота';
  const categoryColor = product.category === ProductCategory.Health
    ? 'bg-charcoal/5 text-charcoal'
    : 'bg-accent/8 text-accent-dark';

  return (
    <main className="min-h-screen bg-cream">
      {/* Breadcrumb */}
      <div className="pt-28 pb-4 bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <nav className="text-xs tracking-wide">
            <Link to="/" className="text-warm-gray hover:text-accent no-underline transition-colors">Главная</Link>
            <span className="mx-3 text-border-dark">/</span>
            <Link to="/products" className="text-warm-gray hover:text-accent no-underline transition-colors">Продукция</Link>
            <span className="mx-3 text-border-dark">/</span>
            <span className="text-charcoal">{product.name}</span>
          </nav>
        </div>
      </div>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20">
            {/* Image */}
            <AnimatedReveal>
              <div className="aspect-[4/5] bg-light-gray rounded-2xl flex items-center justify-center overflow-hidden relative">
                <div className="absolute top-5 left-5">
                  <span className={`inline-block text-[11px] font-medium px-3 py-1.5 rounded-full ${categoryColor}`}>
                    {categoryLabel}
                  </span>
                </div>
                {product.imageUrls[0] ? (
                  <img src={product.imageUrls[0]} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <svg className="w-16 h-16 text-border-dark mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.75} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                    <p className="text-warm-gray text-sm">Изображение скоро появится</p>
                  </div>
                )}
              </div>
            </AnimatedReveal>

            {/* Info */}
            <AnimatedReveal delay={0.15}>
              <div className="lg:py-8">
                {/* Rating */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(i => (
                      <svg key={i} className="w-4 h-4 text-star" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <span className="text-sm text-warm-gray">4.9 (164 отзыва)</span>
                </div>

                <h1 className="font-heading text-3xl md:text-4xl font-normal text-charcoal leading-tight mb-6 italic">
                  {product.name}
                </h1>

                {product.price && (
                  <div className="flex items-baseline gap-3 mb-8">
                    <span className="text-2xl font-body font-bold text-charcoal">
                      {product.price.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                )}

                <div className="w-12 h-0.5 bg-accent mb-8" />

                <p className="text-warm-gray leading-relaxed text-[15px] mb-10">
                  {product.description}
                </p>

                <Button
                  size="lg"
                  className="w-full md:w-auto mb-12"
                  onClick={() => addItem(product)}
                >
                  В корзину
                </Button>

                {/* Accordion */}
                <div className="border-t border-border">
                  {product.ingredients && (
                    <AccordionItem title="Состав" defaultOpen>
                      {product.ingredients}
                    </AccordionItem>
                  )}
                  {product.usageInstructions && (
                    <AccordionItem title="Применение">
                      {product.usageInstructions}
                    </AccordionItem>
                  )}
                </div>
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>
    </main>
  );
}
