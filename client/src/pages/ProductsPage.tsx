import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { ProductCategory } from '../types';
import { api } from '../services/api';
import { ProductCardV2 } from '../components/product/ProductCardV2';

const tabs: { label: string; value: ProductCategory | null }[] = [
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
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-28 md:pt-36">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <nav className="text-[15px] md:text-[17px]">
            <Link to="/" className="text-[#3F4F6A] no-underline hover:text-accent">Главная</Link>
            <span className="mx-2 text-[#3F4F6A]">/</span>
            <span className="text-subtle">Каталог</span>
          </nav>

          <div className="mt-10 md:mt-14">
            <span className="inline-flex items-center rounded-full bg-surface-tint/60 px-4 py-2 text-[14px] leading-none text-[#3F4F6A] md:text-[16px]">
              Каталог
            </span>
            <h1 className="mt-3 font-display text-[32px] font-semibold leading-none text-ink md:text-[56px] lg:text-[72px]">
              Наши продукты
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#3F4F6A] md:mt-6 md:text-[18px]">
              Хитозановые формулы с трансдермальной доставкой активных веществ.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 md:mt-12">
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveCategory(tab.value)}
                className={`h-12 rounded-xl px-6 text-[16px] transition-colors md:text-[18px] ${
                  activeCategory === tab.value
                    ? 'bg-coral text-white'
                    : 'border border-line bg-white text-[#3F4F6A] hover:border-coral hover:text-coral'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 md:py-14">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          {loading ? (
            <div className="py-24 text-center text-[14px] text-muted">Загрузка…</div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCardV2 key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-line bg-white py-24 text-center text-[14px] text-muted">
              {catalogState.error ? 'Не удалось загрузить товары' : 'Товары не найдены'}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
