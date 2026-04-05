import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';
import { useCartStore } from '../../store/useCartStore';

interface Props {
  product: Product;
}

export function ProductCard({ product }: Props) {
  const addItem = useCartStore((s) => s.addItem);
  const isHealth = product.category === ProductCategory.Health;
  const categoryLabel = isHealth ? 'Здоровье' : 'Красота';

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="group card-luxury overflow-hidden"
    >
      <Link to={`/products/${product.slug}`} className="block no-underline">
        {/* Image */}
        <div className="aspect-[4/3] bg-light-gray overflow-hidden relative">
          {product.imageUrls[0] ? (
            <img
              src={product.imageUrls[0]}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700 ease-out"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-white/80 flex items-center justify-center">
                <svg className="w-8 h-8 text-border-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
            </div>
          )}

          {/* Badge */}
          <span className="absolute top-3 left-3 text-[10px] font-body font-semibold tracking-wider uppercase px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-sm text-charcoal">
            {categoryLabel}
          </span>

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/15 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-3">
            <div className="flex gap-0.5">
              {[1,2,3,4,5].map(i => (
                <svg key={i} className="w-3 h-3 text-star" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="text-[11px] text-warm-gray">4.9 (164)</span>
          </div>

          <h3 className="font-heading text-lg font-medium text-charcoal mb-1.5 group-hover:text-accent transition-colors duration-300 leading-snug">
            {product.name}
          </h3>
          <p className="text-warm-gray text-sm leading-relaxed line-clamp-2 mb-5">
            {product.shortDescription}
          </p>

          <div className="flex items-center justify-between pt-5 border-t border-border">
            {product.price && (
              <span className="text-lg font-body font-bold text-charcoal">
                {product.price.toLocaleString('ru-RU')} <span className="text-xs font-normal text-warm-gray">₽</span>
              </span>
            )}
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); addItem(product); }}
              className="text-[11px] font-body font-semibold tracking-wider uppercase text-white bg-charcoal hover:bg-accent px-4 py-2.5 rounded-full transition-all duration-300"
            >
              В корзину
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
