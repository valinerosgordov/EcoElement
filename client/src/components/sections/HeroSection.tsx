import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-gradient-hero">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1920&h=1080&fit=crop&q=80"
          alt=""
          className="w-full h-full object-cover opacity-15 mix-blend-luminosity"
        />
      </div>

      {/* Accent glows */}
      <div className="absolute top-1/4 right-[15%] w-[500px] h-[500px] bg-accent/6 rounded-full blur-[150px]" />
      <div className="absolute bottom-1/3 left-[10%] w-[400px] h-[400px] bg-accent-light/4 rounded-full blur-[120px]" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-32 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          {/* Text */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <div className="flex items-center gap-3 mb-8">
                <span className="h-px w-12 bg-accent-light/40" />
                <span className="text-accent-light text-[11px] font-body font-semibold tracking-[0.3em] uppercase">
                  Хитозановые формулы
                </span>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
              className="font-heading text-5xl sm:text-6xl md:text-7xl lg:text-[5.5rem] font-normal text-white leading-[1.05] mb-8"
              style={{ letterSpacing: '-0.025em' }}
            >
              Препараты
              <br />
              <span className="italic text-accent-light">нового</span>
              <br />
              поколения
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.7 }}
              className="text-white/40 text-lg leading-relaxed mb-12 max-w-md"
            >
              Трансдермальная доставка активных веществ на клеточном уровне.
              Эффективность подтверждена Сибирским отделением РАН.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.9 }}
              className="flex flex-wrap gap-4 mb-16"
            >
              <Link to="/products">
                <Button variant="secondary" size="lg">
                  Каталог продукции
                </Button>
              </Link>
              <Link to="/technology">
                <Button variant="outline" size="lg" className="border-white/15 text-white hover:bg-white/10 hover:text-white hover:border-white/25">
                  О технологии
                </Button>
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2, duration: 1 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-10 border-t border-white/8"
            >
              {[
                { value: '10+', label: 'Лет исследований' },
                { value: '100%', label: 'Натуральный состав' },
                { value: '4.9', label: 'Средний рейтинг' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-2xl lg:text-3xl font-heading italic text-white font-normal">{stat.value}</div>
                  <div className="text-[10px] text-white/25 mt-2 tracking-[0.15em] uppercase font-body">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right side — feature cards */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="hidden lg:flex flex-col gap-5 items-end"
          >
            {/* Card 1 — Rating */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-elevated px-6 py-5 w-72"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-warm-gray tracking-wider uppercase mb-1">Рейтинг клиентов</p>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {[1,2,3,4,5].map(i => (
                        <svg key={i} className="w-4 h-4 text-star" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-base font-bold text-charcoal">4.9</span>
                    <span className="text-xs text-warm-gray">(164)</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Card 2 — Safety */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-elevated px-6 py-5 w-72 mr-12"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[10px] text-warm-gray tracking-wider uppercase">Клинически доказано</p>
                  <p className="text-sm font-semibold text-charcoal">0 побочных эффектов</p>
                </div>
              </div>
            </motion.div>

            {/* Card 3 — Technology */}
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-elevated px-6 py-5 w-72"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-accent/10 rounded-xl flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[10px] text-warm-gray tracking-wider uppercase">Основа формул</p>
                  <p className="text-sm font-semibold text-charcoal">Хитозан + трансдермаль</p>
                </div>
              </div>
            </motion.div>

            {/* Card 4 — Certification */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
              className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-elevated px-6 py-5 w-72 mr-12"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[10px] text-warm-gray tracking-wider uppercase">Сертификация</p>
                  <p className="text-sm font-semibold text-charcoal">СО РАН · GMP · ISO</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-cream to-transparent" />
    </section>
  );
}
