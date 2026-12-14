import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';
import { useCartStore } from '../../store/useCartStore';
import { regularPrice, sellingPrice } from '../../content/productPrice.ts';

const categoryLabel = (category: ProductCategory) =>
  category === ProductCategory.Health ? 'Здоровье' : category === ProductCategory.Beauty ? 'Красота' : 'Акции';

export function ProductCardV2({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="flex flex-col">
      {/* Image panel */}
      <Link
        to={`/products/${product.slug}`}
        className="group relative block aspect-square overflow-hidden rounded-3xl bg-[#FAFDFC] no-underline"
      >
        {product.imageUrls[0] && !imageFailed ? (
          <img
            src={product.imageUrls[0]}
            alt={product.name}
            onError={() => setImageFailed(true)}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-subtle/40">
            <svg className="h-14 w-14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={0.6}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
        )}
        <span className="absolute right-3 top-3 rounded-full bg-white/90 border border-primary/35 px-4 py-2 text-[14px] leading-none text-primary backdrop-blur-sm md:text-[16px]">
          {categoryLabel(product.category)}
        </span>
      </Link>

      {/* Text */}
      <Link to={`/products/${product.slug}`} className="mt-5 block no-underline md:mt-6">
        <h3 className="font-display text-[22px] font-semibold leading-tight text-ink transition-colors hover:text-accent md:text-[28px] xl:text-[32px]">
          {product.name}
        </h3>
      </Link>
      <p className="mt-3 text-[15px] leading-relaxed text-[#3F4F6A] line-clamp-3 md:text-[17px]">
        {product.shortDescription}
      </p>

      {sellingPrice(product) != null && (
        <p className="mt-4 font-display text-[20px] font-semibold text-ink tabular-nums md:text-[24px]">
          {product.discountPrice != null && product.discountPrice > 0 && product.price != null && (
            <span className="mr-2 text-[16px] font-normal text-muted line-through">{regularPrice(product)!.toLocaleString('ru-RU')} ₽</span>
          )}
          {sellingPrice(product)!.toLocaleString('ru-RU')} ₽
          {product.packagePrice != null && product.packagePrice > 0 && (
            <span className="mt-1 block text-[13px] font-normal text-muted">Упаковка на заказ: {product.packagePrice.toLocaleString('ru-RU')} ₽</span>
          )}
        </p>
      )}

      {/* Actions */}
      <div className="mt-5 flex flex-wrap gap-3 md:mt-auto md:pt-6">
        <button
          type="button"
          onClick={() => addItem(product)}
          disabled={!product.isAvailable}
          className="btn-m btn-m-red h-12 text-[16px] md:text-[18px] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {product.isAvailable ? 'В корзину' : 'Нет в наличии'}
        </button>
        <Link
          to={`/products/${product.slug}`}
          className="btn-m btn-m-primary h-12 text-[16px] md:text-[18px]"
        >
          Подробнее
        </Link>
      </div>
    </div>
  );
}
