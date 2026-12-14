import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';
import { useCartStore } from '../../store/useCartStore';
import { regularPrice, sellingPrice } from '../../content/productPrice.ts';

interface Props { product: Product; }

export function ProductCard({ product }: Props) {
  const addItem = useCartStore((s) => s.addItem);
  const categoryLabel = product.category === ProductCategory.Health ? 'Здоровье' : product.category === ProductCategory.Beauty ? 'Красота' : 'Акции';
  const categoryStyle = product.category === ProductCategory.Health
    ? 'border-mint-deep text-mint-deep'
    : product.category === ProductCategory.Beauty ? 'border-mint text-mint-deep' : 'border-accent text-accent';
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="bg-surface border border-line rounded-2xl overflow-hidden group transition-colors hover:border-line-strong"
    >
      <Link to={`/products/${product.slug}`} className="block no-underline">
        <div className="aspect-square bg-surface-soft overflow-hidden relative">
          {product.imageUrls[0] && !imageFailed ? (
            <img
              src={product.imageUrls[0]}
              alt={product.name}
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-subtle/40">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={0.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          )}

          {/* Hover overlay · mint tint */}
          <div className="absolute inset-0 bg-mint-deep/0 group-hover:bg-mint-deep/25 transition-colors duration-300 flex items-center justify-center">
            <span className="text-[12px] font-medium tracking-[0.16em] uppercase bg-surface text-ink px-4 py-2 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
              Подробнее ↗
            </span>
          </div>

          {/* Category pill · outline */}
          <span
            className={`absolute top-3 left-3 text-[10px] font-medium tracking-[0.14em] uppercase px-3 py-1 rounded-full bg-surface/90 backdrop-blur-sm border ${
              categoryStyle
            }`}
          >
            {categoryLabel}
          </span>
        </div>

        <div className="p-5">
          <h3 className="font-display text-[16px] font-semibold text-ink mb-1.5 line-clamp-2 leading-snug group-hover:text-mint-deep transition-colors">
            {product.name}
          </h3>
          <p className="text-muted text-[13px] leading-relaxed line-clamp-2 mb-4">
            {product.shortDescription}
          </p>

          <div className="flex items-center justify-between">
            {sellingPrice(product) != null && (
              <span className="font-display text-xl font-semibold text-ink tabular-nums">
                {product.discountPrice != null && product.discountPrice > 0 && product.price != null && (
                  <span className="mr-2 text-[14px] font-normal text-muted line-through">{regularPrice(product)!.toLocaleString('ru-RU')}</span>
                )}
                {sellingPrice(product)!.toLocaleString('ru-RU')}{' '}
                <span className="text-[13px] font-normal text-muted">₽</span>
                {product.packagePrice != null && product.packagePrice > 0 && (
                  <span className="block text-[11px] font-normal text-muted">Упаковка на заказ: {product.packagePrice.toLocaleString('ru-RU')} ₽</span>
                )}
              </span>
            )}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                addItem(product);
              }}
              className="text-[12px] font-medium tracking-[0.06em] text-white bg-ink hover:bg-mint-darker px-4 py-2 rounded-full transition-colors"
            >
              В корзину
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
