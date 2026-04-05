import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ProductCard } from '../components/ui/ProductCard';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';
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
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.products.getAll(activeCategory ?? undefined)
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeCategory]);

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-hero pt-36 pb-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 text-center">
          <span className="inline-block text-accent-light text-xs font-medium tracking-widest uppercase mb-4">
            Каталог
          </span>
          <h1 className="text-3xl md:text-4xl font-heading font-normal text-white">
            Наша продукция
          </h1>
          <p className="text-white/40 text-base mt-4 max-w-xl mx-auto">
            Хитозановые формулы с трансдермальной доставкой
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-20 bg-cream">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          {/* Tabs */}
          <div className="flex justify-center gap-2 mb-16">
            {tabs.map((tab) => (
              <button
                key={tab.label}
                onClick={() => setActiveCategory(tab.value)}
                className={`relative px-6 py-2.5 text-sm font-medium rounded-full transition-all duration-300 ${
                  activeCategory === tab.value
                    ? 'bg-charcoal text-white'
                    : 'text-warm-gray hover:text-charcoal hover:bg-light-gray'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-20 text-warm-gray">Загрузка...</div>
          ) : (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {products.map((product) => (
                <motion.div key={product.id} variants={staggerItem}>
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </StaggerContainer>
          )}

          {!loading && products.length === 0 && (
            <div className="text-center py-20 text-warm-gray">Товары не найдены</div>
          )}
        </div>
      </section>
    </main>
  );
}
