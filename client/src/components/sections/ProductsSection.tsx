import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';
import { ProductCard } from '../ui/ProductCard';
import { StaggerContainer, staggerItem } from '../shared/StaggerContainer';
import { Button } from '../ui/Button';
import type { Product } from '../../types';
import { ProductCategory } from '../../types';

const placeholderProducts: Product[] = [
  {
    id: 1,
    name: 'Энтеросорбент-регенерант',
    slug: 'enterosorbent-regenerant',
    shortDescription: 'Интеллектуальный детокс на основе хитозана. Выводит токсины, восстанавливает микрофлору кишечника.',
    description: '',
    category: ProductCategory.Health,
    ingredients: '',
    usageInstructions: '',
    imageUrls: ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&h=600&fit=crop&q=80'],
    price: 2490,
    isAvailable: true,
  },
  {
    id: 2,
    name: 'Гель-бальзам для мышц и суставов',
    slug: 'gel-balm-muscles-joints',
    shortDescription: 'Трансдермальная формула для глубокого проникновения. Снимает боль, восстанавливает подвижность.',
    description: '',
    category: ProductCategory.Health,
    ingredients: '',
    usageInstructions: '',
    imageUrls: ['https://images.unsplash.com/photo-1600428877878-1a0fd85beda8?w=600&h=600&fit=crop&q=80'],
    price: 1890,
    isAvailable: true,
  },
  {
    id: 3,
    name: 'Крем интенсивного питания',
    slug: 'intensive-nutrition-cream',
    shortDescription: 'Глубокое питание и увлажнение на клеточном уровне. Восстанавливает защитный барьер кожи.',
    description: '',
    category: ProductCategory.Beauty,
    ingredients: '',
    usageInstructions: '',
    imageUrls: ['https://images.unsplash.com/photo-1570194065650-d99fb4ee3313?w=600&h=600&fit=crop&q=80'],
    price: 3290,
    isAvailable: true,
  },
];

export function ProductsSection() {
  return (
    <section className="py-28 md:py-36 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Продукция"
          title="Наши препараты"
          description="Каждый продукт — результат многолетних исследований в области биохимии и биофизики"
        />

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10 mb-20">
          {placeholderProducts.map((product) => (
            <motion.div key={product.id} variants={staggerItem}>
              <ProductCard product={product} />
            </motion.div>
          ))}
        </StaggerContainer>

        <div className="text-center">
          <Link to="/products">
            <Button variant="outline" size="lg">
              Весь каталог
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
