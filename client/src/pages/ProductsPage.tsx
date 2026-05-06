import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ui/ProductCard';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';
import type { Product } from '../types';
import { ProductCategory } from '../types';
import { api } from '../services/api';

const tabs = [
  { label: 'Р’СЃРµ', value: null },
  { label: 'Р—РґРѕСЂРѕРІСЊРµ', value: ProductCategory.Health },
  { label: 'РљСЂР°СЃРѕС‚Р°', value: ProductCategory.Beauty },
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
    <main className="min-h-screen bg-bg">
      {/* Page hero В· light */}
      <section className="pt-32 pb-12 md:pt-40 md:pb-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink mb-6 transition-colors">
            <span aria-hidden="true">&larr;</span> На главную
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
              РљР°С‚Р°Р»РѕРі
            </span>
            <span className="h-px w-10 bg-line-strong" />
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.05] tracking-tight max-w-3xl">
            РќР°С€Р° РїСЂРѕРґСѓРєС†РёСЏ
          </h1>
          <p className="text-muted text-[16px] mt-5 max-w-xl leading-relaxed">
            РҐРёС‚РѕР·Р°РЅРѕРІС‹Рµ С„РѕСЂРјСѓР»С‹ СЃ С‚СЂР°РЅСЃРґРµСЂРјР°Р»СЊРЅРѕР№ РґРѕСЃС‚Р°РІРєРѕР№ Р°РєС‚РёРІРЅС‹С… РІРµС‰РµСЃС‚РІ.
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
            <div className="text-center py-20 text-muted text-[14px]">Р—Р°РіСЂСѓР·РєР°...</div>
          ) : (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
                <motion.div key={product.id} variants={staggerItem}>
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </StaggerContainer>
          )}

          {!loading && products.length === 0 && (
            <div className="text-center py-20 text-muted text-[14px]">РўРѕРІР°СЂС‹ РЅРµ РЅР°Р№РґРµРЅС‹</div>
          )}
        </div>
      </section>
    </main>
  );
}
