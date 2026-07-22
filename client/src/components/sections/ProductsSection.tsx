import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { api } from '../../services/api';
import { ProductCardV2 } from '../product/ProductCardV2';

export function ProductsSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.products.getAll()
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="bg-surface-soft py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-surface-tint/60 px-4 py-2 text-[14px] leading-none text-[#3F4F6A] md:text-[16px]">
              Ассортимент
            </span>
            <h2 className="mt-3 font-display text-[32px] font-semibold leading-none text-ink md:text-[52px] lg:text-[64px]">
              Наши продукты
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#3F4F6A] md:text-[18px]">
              Каждый продукт — результат многолетних клинических исследований и врачебной практики
            </p>
          </div>
          <Link
            to="/products"
            className="hidden h-12 items-center rounded-xl border border-line bg-white px-6 text-[17px] text-coral no-underline transition-colors hover:border-coral md:inline-flex"
          >
            Весь каталог
          </Link>
        </div>

        {loading && <p className="py-16 text-center text-muted">Загрузка…</p>}

        {!loading && products.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 4).map((product) => (
              <ProductCardV2 key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-10 md:hidden">
          <Link
            to="/products"
            className="inline-flex h-12 items-center rounded-xl border border-line bg-white px-6 text-[17px] text-coral no-underline"
          >
            Весь каталог
          </Link>
        </div>
      </div>
    </section>
  );
}
