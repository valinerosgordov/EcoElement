import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { Button } from '../components/ui/Button';
import { ProductCategory } from '../types';
import type { Product } from '../types';
import { useCartStore } from '../store/useCartStore';
import { api } from '../services/api';

function ProductTabs({ tabs }: { tabs: { label: string; content: string }[] }) {
  const [active, setActive] = useState(0);
  if (tabs.length === 0) return null;

  return (
    <div>
      <div className="flex flex-wrap gap-2 border-b border-line mb-5">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            type="button"
            onClick={() => setActive(i)}
            className={`px-4 py-2.5 text-[13px] font-medium -mb-px border-b-2 transition-colors ${
              active === i ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="text-muted text-[14px] leading-relaxed whitespace-pre-line"
        >
          {tabs[active].content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const addItem = useCartStore((s) => s.addItem);
  const [productState, setProductState] = useState<{
    slug: string | null;
    product: Product | null;
    error: boolean;
  }>({ slug: null, product: null, error: false });

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api.products.getBySlug(slug)
      .then((item) => {
        if (!cancelled) setProductState({ slug, product: item, error: false });
      })
      .catch(() => {
        if (!cancelled) setProductState({ slug, product: null, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const loading = Boolean(slug) && productState.slug !== slug;
  const product = productState.product;
  const error = productState.error;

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
                <h1 className="font-heading text-3xl md:text-4xl font-bold text-charcoal leading-tight mb-6">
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

                {/* Detail tabs — renders only tabs that have content */}
                <ProductTabs
                  tabs={[
                    product.actionDescription ? { label: 'Действие', content: product.actionDescription } : null,
                    product.indications ? { label: 'Показания', content: product.indications } : null,
                    product.ingredients ? { label: 'Состав', content: product.ingredients } : null,
                    product.usageInstructions ? { label: 'Инструкция', content: product.usageInstructions } : null,
                  ].filter((t): t is { label: string; content: string } => t !== null)}
                />
              </div>
            </AnimatedReveal>
          </div>
        </div>
      </section>
    </main>
  );
}
