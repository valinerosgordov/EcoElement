import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function HeroSection() {
  return (
    <section className="bg-gradient-hero">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center min-h-[88vh] py-24 lg:py-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-accent-light text-[13px] font-medium mb-5">
              Фармацевтическая компания, Новосибирск
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-5">
              Хитозановые препараты
              <span className="block text-accent-light mt-1">с трансдермальной доставкой</span>
            </h1>

            <p className="text-white/60 text-[15px] leading-relaxed mb-8 max-w-md">
              Активные вещества проникают через кожный барьер и работают
              на клеточном уровне. Разработано совместно с СО&nbsp;РАН.
            </p>

            <div className="flex flex-wrap gap-3 mb-12">
              <Link to="/products">
                <Button size="lg">Смотреть каталог</Button>
              </Link>
              <Link to="/technology">
                <Button variant="outline" size="lg" className="border-white/20 text-white hover:bg-white/10 hover:text-white hover:border-white/30">
                  Как это работает
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-8 pt-6 border-t border-white/10">
              {[
                { val: '10+', sub: 'лет исследований' },
                { val: '100%', sub: 'натуральный состав' },
                { val: 'СО РАН', sub: 'научная валидация' },
              ].map((s) => (
                <div key={s.sub}>
                  <p className="text-xl font-bold text-white">{s.val}</p>
                  <p className="text-[12px] text-white/50 mt-0.5">{s.sub}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="hidden lg:block"
          >
            <img
              src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&h=700&fit=crop&q=80"
              alt="Лабораторные исследования"
              className="w-full rounded-lg object-cover"
              style={{ aspectRatio: '5/6' }}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
