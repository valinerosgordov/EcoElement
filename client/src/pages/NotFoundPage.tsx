import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-surface-soft">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center px-6"
      >
        <div className="font-display font-semibold text-primary/15 leading-none text-[10rem] md:text-[14rem]">
          404
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mb-4 -mt-8">
          Страница не найдена
        </h1>
        <p className="t-body text-muted mb-10">Возможно, она была перемещена или удалена</p>
        <Link to="/" className="btn-m btn-m-primary no-underline">
          На главную
        </Link>
      </motion.div>
    </main>
  );
}
