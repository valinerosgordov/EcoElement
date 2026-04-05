import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-hero">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-center min-h-[92vh] py-28 lg:py-0">
          {/* Text — takes 3 cols */}
          <div className="lg:col-span-3">
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-accent-light text-[13px] font-medium tracking-wide mb-6"
            >
              Фармацевтическая компания из Новосибирска
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="font-heading text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.12] mb-6"
            >
              Препараты на основе хитозана
              <span className="block text-accent-light mt-2">с трансдермальной доставкой</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="text-white/45 text-base leading-relaxed mb-10 max-w-lg"
            >
              Разработаны совместно с учёными Сибирского отделения РАН.
              Активные вещества проникают через кожный барьер и работают
              на клеточном уровне.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
              className="flex flex-wrap gap-3"
            >
              <Link to="/products">
                <Button size="lg">Смотреть каталог</Button>
              </Link>
              <Link to="/technology">
                <Button variant="outline" size="lg" className="border-white/15 text-white hover:bg-white/8 hover:text-white">
                  Как это работает
                </Button>
              </Link>
            </motion.div>

            {/* Stats row */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1, duration: 0.8 }}
              className="flex flex-wrap gap-x-10 gap-y-4 mt-14 pt-8 border-t border-white/8"
            >
              <div>
                <span className="text-2xl font-heading font-bold text-white">10+</span>
                <span className="block text-[11px] text-white/30 mt-1">лет исследований</span>
              </div>
              <div>
                <span className="text-2xl font-heading font-bold text-white">100%</span>
                <span className="block text-[11px] text-white/30 mt-1">натуральный состав</span>
              </div>
              <div>
                <span className="text-2xl font-heading font-bold text-white">СО РАН</span>
                <span className="block text-[11px] text-white/30 mt-1">научная база</span>
              </div>
            </motion.div>
          </div>

          {/* Image — takes 2 cols */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="hidden lg:block lg:col-span-2"
          >
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=560&h=700&fit=crop&q=80"
                alt="Лабораторные исследования"
                className="w-full rounded-2xl object-cover shadow-elevated"
                style={{ aspectRatio: '4/5' }}
              />
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-primary-dark/40 via-transparent to-transparent" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
