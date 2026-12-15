import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Product } from '../types';
import { ProductCategory } from '../types';
import { api } from '../services/api';
import { ProductCardV2 } from '../components/product/ProductCardV2';

/** Фильтры каталога — как в макете. Группы собираются по slug/категории товара. */
const groups: { key: string; label: string; match: (p: Product) => boolean }[] = [
  { key: 'all', label: 'Все',              match: (p) => p.category !== ProductCategory.Promotions },
  { key: 'sorbents', label: 'Энтеросорбенты',   match: (p) => p.slug.startsWith('sorbent') },
  { key: 'gels', label: 'Гели и спреи',     match: (p) => p.slug === 'gel-balzam' || p.slug === 'angirin' },
  { key: 'beauty', label: 'Косметика',        match: (p) => p.category === ProductCategory.Beauty },
  { key: 'food', label: 'Здоровое питание', match: (p) => p.slug.startsWith('pastila') || p.slug === 'chaga' },
  { key: 'promotions', label: 'Акции',        match: (p) => p.category === ProductCategory.Promotions },
];

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = Math.max(0, groups.findIndex((group) => group.key === searchParams.get('category')));
  const [products, setProducts] = useState<Product[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    api.products.getAll()
      .then((items) => { if (!cancelled) { setProducts(items); setState('ready'); } })
      .catch(() => { if (!cancelled) setState('error'); });
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(() => products.filter(groups[active].match), [products, active]);

  return (
    <main className="bg-surface-soft pb-20">
      <div className="shell pt-8 lg:pt-12">
        <nav className="t-body">
          <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
          <span className="mx-2 text-muted">/</span>
          <span className="text-subtle">Каталог</span>
        </nav>

        <div className="mt-10 lg:mt-14">
          <span className="chip chip-ink">Каталог</span>
          <h1 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
            Наши продукты
          </h1>
          <p className="t-body text-muted mt-5 max-w-[809px]">
            Хитозановые формулы с трансдермальной доставкой активных веществ.
          </p>
        </div>

        <div className="mt-8 lg:mt-12 flex flex-wrap gap-3">
          {groups.map((g, i) => (
            <button
              key={g.label}
              type="button"
              onClick={() => setSearchParams((previous) => {
                const next = new URLSearchParams(previous);
                if (g.key === 'all') next.delete('category');
                else next.set('category', g.key);
                return next;
              })}
              aria-pressed={i === active}
              className={`btn-m h-12 text-[16px] lg:text-[18px] ${
                i === active ? 'btn-m-primary' : 'bg-white text-muted hover:text-primary'
              }`}
              style={i === active ? undefined : { boxShadow: 'inset 0 0 0 1px rgba(46,60,86,.12)' }}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="mt-10 lg:mt-14">
          {state === 'loading' && <p className="py-24 text-center t-body text-muted">Загрузка…</p>}

          {state === 'ready' && visible.length > 0 && (
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((product) => (
                <ProductCardV2 key={product.id} product={product} />
              ))}
            </div>
          )}

          {state !== 'loading' && visible.length === 0 && (
            <div className="rounded-[24px] border border-line bg-white py-24 text-center t-body text-muted">
              {state === 'error' ? 'Не удалось загрузить товары' : 'Товары не найдены'}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
