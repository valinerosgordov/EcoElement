import { Beaker, Leaf, ShieldCheck, FlaskConical, HeartPulse, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useText } from '../../store/useTextsStore';

const bullets = [
  'Связывает и выводит экзо и эндо токсины, соли тяжёлых металлов',
  'Стимулирует регенерацию тканей',
  'Усиливает иммунитет',
  'Не имеет побочных эффектов',
  'Совместим с любыми лекарствами',
];

/** Соты: координаты ячеек взяты из макета (группа 1180×645, ячейка 296×258). */
const cells: { x: number; y: number; value: string; label: string; Icon: LucideIcon }[] = [
  { x: 442, y: 1,   value: '10+ лет',  label: 'исследований',      Icon: Beaker },
  { x: 884, y: 0,   value: 'GMP',      label: 'сертификат',        Icon: ShieldCheck },
  { x: 663, y: 129, value: '100%',     label: 'натуральный',       Icon: Leaf },
  { x: 221, y: 130, value: 'СО РАН',   label: 'научная база',      Icon: FlaskConical },
  { x: 0,   y: 258, value: 'Для всей', label: 'семьи',             Icon: Users },
  { x: 221, y: 387, value: '0',        label: 'побочных эффектов', Icon: HeartPulse },
];

const HEX_W = 296;
const HEX_H = 258;
const GROUP_W = 1180;
const GROUP_H = 645;

/** «Что такое хитозан?» — тёмный градиентный блок с сотами и фотографией. */
export function WhatIsSection() {
  const t = useText();

  return (
    <section className="shell mt-3 lg:mt-6">
      <div className="block-card">
        {/* Фон-фотография и градиент поверх неё */}
        <img
          src="/images/whatis-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 grad-deep-diag" />

        <div className="relative p-5 sm:p-8 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,565px)_1fr] gap-10">
            {/* Текстовая колонка */}
            <div className="text-white">
              <span className="chip chip-light">{t('home.whatis.chip')}</span>

              <h2 className="text-white mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
                {t('home.whatis.title')}
              </h2>

              <p className="t-body text-white/90 mt-5 max-w-[492px]">
                {t('home.whatis.description')}
                Дар океана с уникальными сорбционными и регенеративными свойствами.
              </p>

              <ul className="list-none p-0 mt-8 lg:mt-12 flex flex-col gap-4">
                {bullets.map((b) => (
                  <li key={b} className="flex gap-4 text-white t-body-lg">
                    <span aria-hidden="true" className="mt-1.5 shrink-0 text-white/70">✳</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Соты — только на широких экранах */}
            <div className="relative hidden lg:block" style={{ aspectRatio: `${GROUP_W} / ${GROUP_H}` }}>
              <svg viewBox={`0 0 ${GROUP_W} ${GROUP_H}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
                {cells.map(({ x, y }) => (
                  <polygon
                    key={`${x}-${y}`}
                    points={[
                      [x + HEX_W * 0.25, y],
                      [x + HEX_W * 0.75, y],
                      [x + HEX_W,        y + HEX_H / 2],
                      [x + HEX_W * 0.75, y + HEX_H],
                      [x + HEX_W * 0.25, y + HEX_H],
                      [x,                y + HEX_H / 2],
                    ].map((p) => p.join(',')).join(' ')}
                    fill="none"
                    stroke="rgba(255,255,255,.35)"
                    strokeWidth={1.5}
                  />
                ))}
              </svg>

              {cells.map(({ x, y, value, label, Icon }) => (
                <div
                  key={value + label}
                  className="absolute flex flex-col items-center text-center text-white"
                  style={{
                    left:  `${((x + HEX_W / 2) / GROUP_W) * 100}%`,
                    top:   `${((y + HEX_H * 0.28) / GROUP_H) * 100}%`,
                    width: `${(188 / GROUP_W) * 100}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <span className="w-8 h-8 rounded-full border border-white/40 flex items-center justify-center">
                    <Icon size={14} strokeWidth={1.6} />
                  </span>
                  <span className="font-display font-normal text-[clamp(20px,1.7vw,32px)] leading-none mt-5">{value}</span>
                  <span className="t-body-sm text-white/85 mt-1.5">{label}</span>
                </div>
              ))}
            </div>

            {/* Компактная версия сот для узких экранов */}
            <div className="grid grid-cols-2 gap-6 lg:hidden">
              {cells.map(({ value, label, Icon }) => (
                <div key={value + label} className="flex flex-col text-white">
                  <span className="w-8 h-8 rounded-full border border-white/40 flex items-center justify-center">
                    <Icon size={14} strokeWidth={1.6} />
                  </span>
                  <span className="font-display font-normal text-[24px] leading-none mt-3">{value}</span>
                  <span className="t-body-sm text-white/85 mt-1">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Фотография внутри блока */}
          <div className="mt-8 lg:mt-10 rounded-[24px] overflow-hidden">
            <img
              src="/images/whatis-crab.jpg"
              alt="Камчатский краб — источник хитозана"
              className="w-full object-cover aspect-[1800/624]"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
