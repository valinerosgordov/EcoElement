import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function WhatIsSection() {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <AnimatedReveal>
            <span className="inline-block text-[12px] font-semibold tracking-wide uppercase mb-4 px-3 py-1 rounded-full bg-primary/8 text-primary">
              Основа формул
            </span>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-charcoal leading-tight mb-5">
              Что такое хитозан?
            </h2>
            <p className="text-warm-gray text-[15px] leading-relaxed mb-4">
              Хитозан — биосовместимый полимер, добываемый из панцирей морских ракообразных.
              Дар океана с уникальными сорбционными и регенеративными свойствами:
            </p>

            <div className="space-y-3 mb-8">
              {[
                'Связывает и выводит токсины, тяжёлые металлы',
                'Стимулирует регенерацию тканей',
                'Усиливает иммунитет',
                'Не имеет побочных эффектов',
                'Совместим с любыми лекарствами',
              ].map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-gradient-to-r from-accent to-accent-light text-white text-[10px] flex items-center justify-center shrink-0 mt-0.5">✓</span>
                  <span className="text-charcoal text-[14px]">{item}</span>
                </div>
              ))}
            </div>

            <Link to="/technology">
              <Button variant="outline">Подробнее о технологии</Button>
            </Link>
          </AnimatedReveal>

          <AnimatedReveal delay={0.15} direction="right">
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&h=500&fit=crop&q=80"
                alt="Лабораторные исследования хитозана"
                className="w-full rounded-[20px] shadow-elevated object-cover"
                style={{ aspectRatio: '6/5' }}
                loading="lazy"
              />
              {/* Stat overlay */}
              <div className="absolute -bottom-5 -left-5 bg-white rounded-[16px] shadow-elevated px-5 py-4 hidden md:block">
                <p className="text-[28px] font-bold text-primary">10+</p>
                <p className="text-[12px] text-warm-gray">лет исследований</p>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </div>
    </section>
  );
}
