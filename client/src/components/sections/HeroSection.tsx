import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { useTextsStore } from '../../store/useTextsStore';

export function HeroSection() {
  const t = useTextsStore((s) => s.t);

  return (
    <section className="relative min-h-[85vh] flex items-center overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1920&h=1080&fit=crop&q=80"
          alt=""
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-dark/90 via-primary/80 to-primary/40" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-20 w-full">
        <div className="max-w-2xl">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-block bg-accent/20 text-accent-light text-[13px] font-medium px-4 py-1.5 rounded-full mb-6 backdrop-blur-sm"
          >
            {t('hero.badge', 'Из глубин океана — для вашего здоровья')}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.1] mb-5"
          >
            {t('hero.title', 'Безопасные хитозановые')}
            <span className="block text-accent-light mt-1">{t('hero.titleAccent', 'препараты для здоровья')}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-white/65 text-[16px] leading-relaxed mb-8 max-w-lg"
          >
            {t('hero.description', 'Трансдермальная доставка активных веществ на клеточном уровне. Разработано учёными Сибирского отделения РАН.')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="flex flex-wrap gap-3 mb-10"
          >
            <Link to="/products">
              <Button variant="secondary" size="lg">Смотреть каталог</Button>
            </Link>
            <Link to="/technology">
              <Button variant="outline" size="lg" className="border-white/25 text-white hover:bg-white/10 hover:text-white hover:border-white/40">
                Как это работает
              </Button>
            </Link>
          </motion.div>

          {/* Trust row — как o-complex */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="flex flex-wrap items-center gap-5 pt-6 border-t border-white/10"
          >
            {['Сертификат GMP', '100% натуральный', 'Одобрено СО РАН', 'Без побочных эффектов'].map((t) => (
              <div key={t} className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-success/30 text-white text-[10px] flex items-center justify-center">✓</span>
                <span className="text-white/55 text-[13px]">{t}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
