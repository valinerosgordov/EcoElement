import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';
import { api } from '../../services/api';
import { ProductCardV2 } from '../product/ProductCardV2';
import { useText } from '../../store/useTextsStore';

/** «Наши продукты» — четыре карточки и кнопка «Весь каталог» по центру (макет). */
export function ProductsSection() {
  const t = useText();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.products.getAll()
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const featuredProducts = products
    .filter((product) => product.category !== ProductCategory.Promotions)
    .slice(0, 4);

  return (
    <section className="shell mt-14 lg:mt-24">
      <div className="px-1 lg:px-3">
        <span className="chip chip-ink">{t('home.products.chip')}</span>
        <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
          {t('home.products.title')}
        </h2>
        <p className="t-body mt-5 max-w-[537px]">
          {t('home.products.description')}
        </p>

        {loading && <p className="py-16 text-center text-muted">Загрузка…</p>}

        {!loading && featuredProducts.length > 0 && (
          <div className="mt-10 lg:mt-14 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCardV2 key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-12 lg:mt-16 flex justify-center">
          <Link to="/products" className="btn-m btn-m-outline">
            {t('home.products.cta')}
          </Link>
        </div>
      </div>
    </section>
  );
}
