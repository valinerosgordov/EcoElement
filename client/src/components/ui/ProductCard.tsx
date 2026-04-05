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

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.25 }}
      className="group card-luxury overflow-hidden"
    >
      <Link to={`/products/${product.slug}`} className="block no-underline">
        {/* Image */}
        <div className="aspect-[4/3] bg-light-gray overflow-hidden relative">
          {product.imageUrls[0] ? (
            <img
              src={product.imageUrls[0]}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-border-dark">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          )}

          <span className={`absolute top-3 left-3 text-[11px] font-medium px-2.5 py-1 rounded-md ${
            isHealth ? 'bg-primary/90 text-white' : 'bg-accent/90 text-white'
          }`}>
            {isHealth ? 'Здоровье' : 'Красота'}
          </span>
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="text-[15px] font-heading font-semibold text-charcoal mb-1.5 group-hover:text-accent transition-colors leading-snug line-clamp-2">
            {product.name}
          </h3>
          <p className="text-warm-gray text-[13px] leading-relaxed line-clamp-2 mb-4">
            {product.shortDescription}
          </p>

          <div className="flex items-center justify-between pt-4 border-t border-border">
            {product.price && (
              <span className="text-lg font-bold text-charcoal">
                {product.price.toLocaleString('ru-RU')} <span className="text-[13px] font-normal text-warm-gray">₽</span>
              </span>
            )}
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); addItem(product); }}
              className="text-[12px] font-medium text-accent border border-accent/30 hover:bg-accent hover:text-white px-3.5 py-1.5 rounded-md transition-all duration-200"
            >
              В корзину
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
