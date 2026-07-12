import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ProductCard } from '../components/ui/ProductCard';
import { StaggerContainer } from '../components/shared/StaggerContainer';
import { staggerItem } from '../components/shared/staggerVariants';
import type { Product } from '../types';
import { ProductCategory } from '../types';
import { api } from '../services/api';

const tabs = [
  { label: 'Все', value: null },
  { label: 'Здоровье', value: ProductCategory.Health },
  { label: 'Красота', value: ProductCategory.Beauty },
];

export function ProductsPage() {
  const [activeCategory, setActiveCategory] = useState<ProductCategory | null>(null);
  const [catalogState, setCatalogState] = useState<{
    category: ProductCategory | null;
    products: Product[];
    error: boolean;
  }>({ category: null, products: [], error: false });

  useEffect(() => {
    let cancelled = false;
    api.products.getAll(activeCategory ?? undefined)
      .then((items) => {
        if (!cancelled) setCatalogState({ category: activeCategory, products: items, error: false });
      })
      .catch(() => {
        if (!cancelled) setCatalogState({ category: activeCategory, products: [], error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory]);

  const loading = catalogState.category !== activeCategory;
  const products = loading ? [] : catalogState.products;

  return (
    <main className="min-h-screen bg-bg">
      {/* Page hero · light */}
      <section className="pt-32 pb-12 md:pt-40 md:pb-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
              Каталог
            </span>
            <span className="h-px w-10 bg-line-strong" />
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.05] tracking-tight max-w-3xl">
            Наша продукция
          </h1>
          <p className="text-muted text-[16px] mt-5 max-w-xl leading-relaxed">
            Хитозановые формулы с трансдермальной доставкой активных веществ.
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          {/* Tabs */}
          <div className="flex justify-center gap-2 mb-12">
            {tabs.map((tab) => (
              <button
                key={tab.label}
                onClick={() => setActiveCategory(tab.value)}
                className={`relative px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.12em] rounded-full transition-all duration-200 ${
                  activeCategory === tab.value
                    ? 'bg-ink text-white border border-ink'
                    : 'bg-transparent text-muted border border-line-strong hover:text-ink hover:border-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-20 text-muted text-[14px]">Загрузка...</div>
          ) : products.length > 0 ? (
            // Mount the reveal container only once products are present and key it by
            // category: a whileInView+once container mounted empty (in the initial
            // viewport) fires its reveal on the empty grid and leaves the async
            // products stuck at opacity:0.
            <StaggerContainer
              key={activeCategory ?? 'all'}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {products.map((product) => (
                <motion.div key={product.id} variants={staggerItem}>
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </StaggerContainer>
          ) : (
            <div className="text-center py-20 text-muted text-[14px]">
              {catalogState.error ? 'Не удалось загрузить товары' : 'Товары не найдены'}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
