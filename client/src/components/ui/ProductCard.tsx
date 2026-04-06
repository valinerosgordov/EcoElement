import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';
import { useCartStore } from '../../store/useCartStore';

interface Props { product: Product; }

export function ProductCard({ product }: Props) {
  const addItem = useCartStore((s) => s.addItem);
  const isHealth = product.category === ProductCategory.Health;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="card-luxury overflow-hidden group"
    >
      <Link to={`/products/${product.slug}`} className="block no-underline">
        <div className="aspect-square bg-light-gray overflow-hidden relative rounded-t-[20px]">
          {product.imageUrls[0] ? (
            <img src={product.imageUrls[0]} alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-warm-gray/30">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={0.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          )}

          {/* Hover overlay with quick-view */}
          <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/20 transition-colors duration-300 flex items-center justify-center">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 0 }}
              className="text-white text-[13px] font-medium bg-white/90 text-charcoal px-4 py-2 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0"
            >
              Подробнее →
            </motion.span>
          </div>

          <span className={`absolute top-3 left-3 text-[11px] font-medium px-3 py-1 rounded-full ${
            isHealth ? 'bg-primary text-white' : 'bg-accent text-white'
          }`}>
            {isHealth ? 'Здоровье' : 'Красота'}
          </span>
        </div>

        <div className="p-5">
          <h3 className="text-[15px] font-semibold text-charcoal mb-1 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
          <p className="text-warm-gray text-[13px] leading-relaxed line-clamp-2 mb-4">
            {product.shortDescription}
          </p>

          <div className="flex items-center justify-between">
            {product.price && (
              <span className="text-xl font-bold text-charcoal">
                {product.price.toLocaleString('ru-RU')} <span className="text-[13px] font-normal text-warm-gray">₽</span>
              </span>
            )}
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); addItem(product); }}
              className="text-[13px] font-medium text-white bg-primary hover:bg-primary-dark px-4 py-2 rounded-[20px] transition-colors"
            >
              В корзину
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
