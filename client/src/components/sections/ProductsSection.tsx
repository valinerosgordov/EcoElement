import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { ProductCard } from '../ui/ProductCard';
import { StaggerContainer } from '../shared/StaggerContainer';
import { staggerItem } from '../shared/staggerVariants';
import { Button } from '../ui/Button';
import type { Product } from '../../types';
import { api } from '../../services/api';

export function ProductsSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.products.getAll()
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="py-16 md:py-24 bg-cream">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Продукция"
          title="Наши продукты"
          description="Каждый продукт — результат многолетних клинических исследований и врачебной практики"
        />

        {loading && <p className="text-warm-gray text-center py-10">Загрузка...</p>}

        {!loading && products.length > 0 && (
          <StaggerContainer
            key={products.length}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12"
          >
            {products.slice(0, 3).map((product) => (
              <motion.div key={product.id} variants={staggerItem}>
                <ProductCard product={product} />
              </motion.div>
            ))}
          </StaggerContainer>
        )}

        <div className="text-center">
          <Link to="/products"><Button variant="outline" size="lg">Весь каталог</Button></Link>
        </div>
      </div>
    </section>
  );
}
