import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { ProductCategory } from '../types';
import type { Product } from '../types';
import { useCartStore } from '../store/useCartStore';
import { regularPrice, sellingPrice } from '../content/productPrice.ts';
import { api } from '../services/api';
import { ProductCardV2 } from '../components/product/ProductCardV2';
import { SealBadge } from '../components/ui/SealBadge';
import { ProductReviews } from '../components/product/ProductReviews';
import { productDetailSections } from '../content/productDetails';

/** Parsed volume suffix of a product name, e.g. "Энтеросорбент-регенерант, 600 мл". */
type VolumeInfo = { base: string; volume: number; label: string };

function parseVolumeName(name: string): VolumeInfo | null {
  const match = /^(.*?)[\s,]*(\d+)\s*мл\.?\s*$/i.exec(name.trim());
  if (!match) return null;
  return { base: match[1].trim().toLowerCase(), volume: Number(match[2]), label: `${match[2]} мл` };
}

/** Раскрывающийся блок описания: первый — белый, остальные — на градиенте (макет). */
function DetailBlock({ title, content, tone, defaultOpen }: {
  title: string;
  content: string;
  tone: 'white' | 'gradient';
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const white = tone === 'white';

  return (
    <div className={`rounded-[12px] overflow-hidden ${white ? 'bg-white border border-line' : 'grad-card'}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-4 p-6 text-left bg-transparent border-none cursor-pointer ${white ? 'text-ink' : 'text-white'}`}
      >
        <span className="t-h4">{title}</span>
        <ChevronDown size={22} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className={`px-6 pb-6 t-body whitespace-pre-line ${white ? 'text-muted' : 'text-white'}`}>
          {content}
        </div>
      )}
    </div>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const addItem = useCartStore((s) => s.addItem);
  const [productState, setProductState] = useState<{ slug: string | null; product: Product | null; error: boolean }>({
    slug: null, product: null, error: false,
  });
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api.products.getBySlug(slug)
      .then((item) => { if (!cancelled) setProductState({ slug, product: item, error: false }); })
      .catch(() => { if (!cancelled) setProductState({ slug, product: null, error: true }); });
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    api.products.getAll()
      .then((items) => { if (!cancelled) setAllProducts(items); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const loading = Boolean(slug) && productState.slug !== slug;
  const product = productState.product;
  const error = productState.error;

  if (loading) {
    return (
      <main className="bg-surface-soft"><div className="shell py-32 text-center t-body text-muted">Загрузка…</div></main>
    );
  }

  if (error || !product) {
    return (
      <main className="bg-surface-soft">
        <div className="shell py-32 text-center">
          <h1 className="t-h2 m-0">Продукт не найден</h1>
          <Link to="/products" className="btn-m btn-m-primary mt-8">Вернуться в каталог</Link>
        </div>
      </main>
    );
  }

  const categoryLabel = product.category === ProductCategory.Health ? 'Здоровье' : product.category === ProductCategory.Beauty ? 'Красота' : 'Акции';

  const related = allProducts.filter((p) => p.slug !== slug).slice(0, 4);

  /* Volume variants: products whose name matches the current one up to the "NNN мл" suffix. */
  const currentVolume = parseVolumeName(product.name);
  const variants = product.slug.startsWith('pastila-')
    ? allProducts.filter(p => p.slug.startsWith('pastila-')).map(p => ({ product: p, label: p.name.replace(/^Пастила\s*/i, '') }))
    : currentVolume
    ? allProducts
        .flatMap((p) => {
          const info = parseVolumeName(p.name);
          return info && info.base === currentVolume.base
            ? [{ product: p, volume: info.volume, label: info.label }]
            : [];
        })
        .sort((a, b) => b.volume - a.volume)
    : [];

  const photo = product.imageUrls[0] ? (
    <>
      <img src={product.imageUrls[0]} alt={product.name} className="w-full h-full object-contain" />
      <SealBadge className="right-4 top-4 h-14 w-14 lg:right-6 lg:top-6 lg:h-[120px] lg:w-[120px]" />
    </>
  ) : (
    <p className="t-body text-subtle">Изображение скоро появится</p>
  );

  const blocks = productDetailSections.flatMap(({ titleKey, contentKey, defaultTitle }) => {
    const content = product[contentKey];
    return content ? [{ key: contentKey, title: product[titleKey]?.trim() || defaultTitle, content }] : [];
  });

  return (
    <main className="bg-surface-soft pb-20">
      <div className="shell pt-8 lg:pt-12">
        <nav className="t-body text-muted">
          <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
          <span className="mx-2">/</span>
          <Link to="/products" className="no-underline text-muted hover:text-primary">Каталог</Link>
          <span className="mx-2">/</span>
          <span className="text-subtle">{product.name}</span>
        </nav>

        <div className="mt-8 lg:mt-12 grid grid-cols-1 lg:grid-cols-[776fr_936fr] gap-8 lg:gap-12">
          {/* Изображение — только десктоп; на мобиле фото-карточка стоит между CTA и аккордеонами */}
          <div className="relative rounded-[24px] bg-white overflow-hidden aspect-square hidden lg:flex items-center justify-center">
            {photo}
          </div>

          {/* Описание и покупка */}
          <div>
            <span className="chip chip-ink">{categoryLabel}</span>
            <h1 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(28px, 3.4vw, 72px)' }}>{product.name}</h1>

            {/* Вкусы/упаковки пастилы или варианты объёма. */}
            {variants.length >= 2 && (
              <div className="mt-6 lg:mt-8 flex flex-wrap gap-3">
                {variants.map((v) =>
                  v.product.slug === product.slug ? (
                    <span key={v.product.id} className="btn-m btn-m-primary h-12 cursor-default">
                      {v.label}
                    </span>
                  ) : (
                    <Link
                      key={v.product.id}
                      to={`/products/${v.product.slug}`}
                      className="btn-m btn-m-white h-12 shadow-[inset_0_0_0_1px_var(--color-line-strong)] hover:shadow-[inset_0_0_0_1px_var(--color-primary)]"
                    >
                      {v.label}
                    </Link>
                  )
                )}
              </div>
            )}

            {sellingPrice(product) != null && (
              <p className="font-display font-semibold text-ink text-[24px] lg:text-[32px] mt-8 m-0 tabular-nums">
                {product.discountPrice != null && product.discountPrice > 0 && product.price != null && (
                  <span className="mr-3 text-[18px] font-normal text-muted line-through lg:text-[22px]">{regularPrice(product)!.toLocaleString('ru-RU')} ₽</span>
                )}
                {sellingPrice(product)!.toLocaleString('ru-RU')} ₽
                {product.packagePrice != null && product.packagePrice > 0 && (
                  <span className="mt-2 block text-[14px] font-normal text-muted">Упаковка на заказ: {product.packagePrice.toLocaleString('ru-RU')} ₽</span>
                )}
              </p>
            )}
            {product.certificateImageUrl && (
              <a href={product.certificateImageUrl} target="_blank" rel="noreferrer" className="mt-6 inline-block">
                <img src={product.certificateImageUrl} alt="Сертификат" className="h-28 rounded-xl border border-line object-contain" />
              </a>
            )}

            <p className="t-body text-muted mt-8 m-0 whitespace-pre-line">
              {product.description}
            </p>

            <button
              type="button"
              onClick={() => addItem(product)}
              disabled={!product.isAvailable}
              className="btn-m btn-m-red mt-8 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {product.isAvailable ? 'В корзину' : 'Нет в наличии'}
            </button>

            {/* Фото-карточка — только мобила (по mobile-фрейму стоит между CTA и аккордеонами) */}
            <div className="relative lg:hidden mt-8 rounded-[12px] bg-white overflow-hidden aspect-square flex items-center justify-center shadow-[0_12px_30px_-18px_rgba(46,60,86,.35)]">
              {photo}
            </div>

            {blocks.length > 0 && (
              <div className="mt-10 flex flex-col gap-3">
                {blocks.map((b, i) => (
                  <DetailBlock
                    key={b.key}
                    title={b.title}
                    content={b.content}
                    tone="gradient"
                    defaultOpen={i === 0}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Сопутствующие товары */}
        <ProductReviews key={product.id} product={product} />
        {related.length > 0 && (
          <div className="mt-16 lg:mt-24">
            <span className="chip chip-ink">Смотрите так же</span>
            <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(30px, 3.6vw, 72px)' }}>
              С этим продуктом покупают
            </h2>
            <div className="mt-10 lg:mt-14 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => <ProductCardV2 key={p.id} product={p} />)}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
