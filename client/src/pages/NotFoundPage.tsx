import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-cream via-offwhite to-sage/20" />
      <div className="absolute top-1/4 -right-20 w-80 h-80 bg-gold/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -left-20 w-80 h-80 bg-forest/5 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center px-6 relative"
      >
        <div className="text-[10rem] md:text-[14rem] font-heading font-bold text-gradient-green leading-none mb-2 opacity-20">
          404
        </div>
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-4 -mt-8">
          Страница не найдена
        </h1>
        <p className="text-warm-gray mb-10 text-lg">Возможно, она была перемещена или удалена</p>
        <Link to="/">
          <Button size="lg">На главную</Button>
        </Link>
      </motion.div>
    </main>
  );
}
