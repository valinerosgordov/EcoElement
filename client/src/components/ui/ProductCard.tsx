import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';
import { useCartStore } from '../../store/useCartStore';

interface Props { product: Product; }

export function ProductCard({ product }: Props) {
  const addItem = useCartStore((s) => s.addItem);
  const isHealth = product.category === ProductCategory.Health;

  return (
    <div className="card-luxury overflow-hidden group">
      <Link to={`/products/${product.slug}`} className="block no-underline">
        <div className="aspect-square bg-light-gray overflow-hidden relative">
          {product.imageUrls[0] ? (
            <img src={product.imageUrls[0]} alt={product.name}
              className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-border-dark">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          )}
          <span className={`absolute top-3 left-3 text-[11px] font-medium px-2 py-0.5 rounded ${
            isHealth ? 'bg-primary text-white' : 'bg-accent text-white'
          }`}>
            {isHealth ? 'Здоровье' : 'Красота'}
          </span>
        </div>

        <div className="p-4">
          <h3 className="text-[15px] font-semibold text-charcoal mb-1 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
          <p className="text-warm-gray text-[13px] leading-relaxed line-clamp-2 mb-4">
            {product.shortDescription}
          </p>

          <div className="flex items-center justify-between pt-3 border-t border-border">
            {product.price && (
              <span className="text-lg font-bold text-charcoal">
                {product.price.toLocaleString('ru-RU')} ₽
              </span>
            )}
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); addItem(product); }}
              className="text-[13px] font-medium text-white bg-primary hover:bg-primary-dark px-4 py-2 rounded-md transition-colors"
            >
              В корзину
            </button>
          </div>
        </div>
      </Link>
    </div>
  );
}
