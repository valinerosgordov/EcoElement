import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SectionHeading } from '../components/ui/SectionHeading';
import { AnimatedReveal } from '../components/shared/AnimatedReveal';
import { StaggerContainer, staggerItem } from '../components/shared/StaggerContainer';
import { Check, Certificate, TestTube } from '../components/shared/Icons';

const techSteps = [
  {
    step: '01',
    title: 'РҐРёС‚РѕР·Р°РЅРѕРІР°СЏ РѕСЃРЅРѕРІР°',
    description: 'РҐРёС‚РѕР·Р°РЅ вЂ” Р±РёРѕСЃРѕРІРјРµСЃС‚РёРјС‹Р№ РїРѕР»РёРјРµСЂ, РїРѕР»СѓС‡Р°РµРјС‹Р№ РёР· РїР°РЅС†РёСЂРµР№ СЂР°РєРѕРѕР±СЂР°Р·РЅС‹С…. РћР±Р»Р°РґР°РµС‚ СѓРЅРёРєР°Р»СЊРЅС‹РјРё СЃРѕСЂР±С†РёРѕРЅРЅС‹РјРё, Р°РЅС‚РёР±Р°РєС‚РµСЂРёР°Р»СЊРЅС‹РјРё Рё СЂРµРіРµРЅРµСЂРёСЂСѓСЋС‰РёРјРё СЃРІРѕР№СЃС‚РІР°РјРё. РќР°С€Рё С„РѕСЂРјСѓР»С‹ РёСЃРїРѕР»СЊР·СѓСЋС‚ РІС‹СЃРѕРєРѕРѕС‡РёС‰РµРЅРЅС‹Р№ С…РёС‚РѕР·Р°РЅ С„Р°СЂРјР°С†РµРІС‚РёС‡РµСЃРєРѕРіРѕ РєР»Р°СЃСЃР°.',
  },
  {
    step: '02',
    title: 'РўСЂР°РЅСЃРґРµСЂРјР°Р»СЊРЅР°СЏ РґРѕСЃС‚Р°РІРєР°',
    description: 'Р—Р°РїР°С‚РµРЅС‚РѕРІР°РЅРЅР°СЏ СЃРёСЃС‚РµРјР° РґРѕСЃС‚Р°РІРєРё Р°РєС‚РёРІРЅС‹С… РІРµС‰РµСЃС‚РІ С‡РµСЂРµР· РєРѕР¶РЅС‹Р№ Р±Р°СЂСЊРµСЂ. Р’ РѕС‚Р»РёС‡РёРµ РѕС‚ С‚СЂР°РґРёС†РёРѕРЅРЅС‹С… СЃСЂРµРґСЃС‚РІ, РЅР°С€Рё С„РѕСЂРјСѓР»С‹ РїСЂРѕРЅРёРєР°СЋС‚ РІ РіР»СѓР±РѕРєРёРµ СЃР»РѕРё С‚РєР°РЅРµР№, РѕР±РµСЃРїРµС‡РёРІР°СЏ С‚РѕС‡РЅРѕРµ РІРѕР·РґРµР№СЃС‚РІРёРµ РЅР° РєР»РµС‚РѕС‡РЅРѕРј СѓСЂРѕРІРЅРµ.',
  },
  {
    step: '03',
    title: 'РќР°СѓС‡РЅР°СЏ РІР°Р»РёРґР°С†РёСЏ',
    description: 'Р’СЃРµ С„РѕСЂРјСѓР»С‹ СЂР°Р·СЂР°Р±РѕС‚Р°РЅС‹ СЃРѕРІРјРµСЃС‚РЅРѕ СЃ СѓС‡С‘РЅС‹РјРё РЎРёР±РёСЂСЃРєРѕРіРѕ РѕС‚РґРµР»РµРЅРёСЏ Р РђРќ. Р­С„С„РµРєС‚РёРІРЅРѕСЃС‚СЊ Рё Р±РµР·РѕРїР°СЃРЅРѕСЃС‚СЊ РїРѕРґС‚РІРµСЂР¶РґРµРЅС‹ РєР»РёРЅРёС‡РµСЃРєРёРјРё РёСЃСЃР»РµРґРѕРІР°РЅРёСЏРјРё. РџСЂРѕРґСѓРєС†РёСЏ СЃРµСЂС‚РёС„РёС†РёСЂРѕРІР°РЅР° Рё СЃРѕРѕС‚РІРµС‚СЃС‚РІСѓРµС‚ СЃС‚Р°РЅРґР°СЂС‚Р°Рј РєР°С‡РµСЃС‚РІР°.',
  },
];

const advantages = [
  { title: 'Р’ РЅРµСЃРєРѕР»СЊРєРѕ СЂР°Р· СЌС„С„РµРєС‚РёРІРЅРµРµ', description: 'РўСЂР°РЅСЃРґРµСЂРјР°Р»СЊРЅР°СЏ РґРѕСЃС‚Р°РІРєР° РѕР±РµСЃРїРµС‡РёРІР°РµС‚ Р±РёРѕРґРѕСЃС‚СѓРїРЅРѕСЃС‚СЊ, РЅРµРґРѕСЃС‚РёР¶РёРјСѓСЋ РґР»СЏ СЃС‚Р°РЅРґР°СЂС‚РЅС‹С… РїСЂРµРїР°СЂР°С‚РѕРІ' },
  { title: 'Р‘РµР· РїРѕР±РѕС‡РЅС‹С… СЌС„С„РµРєС‚РѕРІ', description: 'РўРѕР»СЊРєРѕ РЅР°С‚СѓСЂР°Р»СЊРЅС‹Рµ РёРЅРіСЂРµРґРёРµРЅС‚С‹, Р±РµР·РѕРїР°СЃРЅС‹Рµ РґР»СЏ РґР»РёС‚РµР»СЊРЅРѕРіРѕ РїСЂРёРјРµРЅРµРЅРёСЏ' },
  { title: 'РџРѕРґС…РѕРґРёС‚ РІСЃРµРј РІРѕР·СЂР°СЃС‚Р°Рј', description: 'РћС‚ РґРµС‚РµР№ РґРѕ РїРѕР¶РёР»С‹С… Р»СЋРґРµР№ вЂ” С„РѕСЂРјСѓР»С‹ Р°РґР°РїС‚РёСЂРѕРІР°РЅС‹ РґР»СЏ РІСЃРµР№ СЃРµРјСЊРё' },
  { title: 'Р‘С‹СЃС‚СЂС‹Р№ СЂРµР·СѓР»СЊС‚Р°С‚', description: 'Р’РёРґРёРјС‹Р№ СЌС„С„РµРєС‚ СѓР¶Рµ РїРѕСЃР»Рµ РїРµСЂРІРѕРіРѕ РєСѓСЂСЃР° РїСЂРёРјРµРЅРµРЅРёСЏ' },
];

export function TechnologyPage() {
  return (
    <main className="min-h-screen bg-bg">
      {/* Page hero В· light */}
      <section className="pt-32 pb-12 md:pt-40 md:pb-16 border-b border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-ink mb-6 transition-colors">
            <span aria-hidden="true">&larr;</span> На главную
          </Link>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-mint-deep">
              РќР°СѓРєР° Рё С‚РµС…РЅРѕР»РѕРіРёРё
            </span>
            <span className="h-px w-10 bg-line-strong" />
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-ink leading-[1.05] tracking-tight max-w-3xl">
            РўРµС…РЅРѕР»РѕРіРёСЏ EcoElement
          </h1>
          <p className="text-muted text-[16px] mt-5 max-w-xl leading-relaxed">
            РҐРёС‚РѕР·Р°РЅ + С‚СЂР°РЅСЃРґРµСЂРјР°Р»СЊРЅР°СЏ РґРѕСЃС‚Р°РІРєР° = РјР°РєСЃРёРјР°Р»СЊРЅР°СЏ СЌС„С„РµРєС‚РёРІРЅРѕСЃС‚СЊ.
          </p>
        </div>
      </section>

      {/* Technology steps В· large editorial blocks */}
      <section className="py-16 md:py-24">
        <div className="max-w-5xl mx-auto px-6 sm:px-8 lg:px-12">
          <div>
            {techSteps.map((item, i) => (
              <AnimatedReveal key={item.step} delay={i * 0.08}>
                <div className="grid grid-cols-12 gap-6 md:gap-10 items-start py-12 border-b border-line last:border-0">
                  <div className="col-span-12 md:col-span-3 flex md:flex-col items-center md:items-start gap-3">
                    <span className="font-display text-[64px] md:text-[88px] font-semibold text-mint-deep leading-none tabular-nums">
                      {item.step}
                    </span>
                    <span className="hidden md:block h-px w-16 bg-line-strong mt-3" />
                  </div>
                  <div className="col-span-12 md:col-span-9">
                    <h3 className="font-display text-2xl md:text-3xl font-semibold text-ink mb-4 tracking-tight">{item.title}</h3>
                    <p className="text-muted text-[15px] leading-[1.75] max-w-2xl">{item.description}</p>
                  </div>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Advantages */}
      <section className="py-16 md:py-24 bg-surface-soft border-y border-line">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading
            label="РџСЂРµРёРјСѓС‰РµСЃС‚РІР°"
            title="РџРѕС‡РµРјСѓ РЅР°С€Рё С„РѕСЂРјСѓР»С‹ СЂР°Р±РѕС‚Р°СЋС‚"
          />

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto">
            {advantages.map((adv) => (
              <motion.div
                key={adv.title}
                variants={staggerItem}
                className="bg-surface border border-line rounded-2xl p-8 transition-colors hover:border-line-strong"
              >
                <div className="w-10 h-10 rounded-md border border-line-strong flex items-center justify-center mb-5 text-mint-deep">
                  <Check size={18} />
                </div>
                <h4 className="font-display text-[18px] font-semibold text-ink mb-2">{adv.title}</h4>
                <p className="text-muted text-[14px] leading-relaxed">{adv.description}</p>
              </motion.div>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* For doctors В· dark mint accent block */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <SectionHeading
            label="Р”Р»СЏ СЃРїРµС†РёР°Р»РёСЃС‚РѕРІ"
            title="РРЅС„РѕСЂРјР°С†РёСЏ РґР»СЏ РІСЂР°С‡РµР№"
            description="РќР°СѓС‡РЅР°СЏ Р±Р°Р·Р° Рё РєР»РёРЅРёС‡РµСЃРєРёРµ РґР°РЅРЅС‹Рµ РґР»СЏ РјРµРґРёС†РёРЅСЃРєРёС… СЃРїРµС†РёР°Р»РёСЃС‚РѕРІ"
          />

          <AnimatedReveal>
            <div className="relative bg-mint-darker rounded-2xl p-10 md:p-16 overflow-hidden">
              {/* Hairline orbits decoration */}
              <svg
                viewBox="0 0 800 400"
                preserveAspectRatio="xMaxYMin slice"
                className="absolute inset-0 w-full h-full text-white pointer-events-none"
                aria-hidden="true"
              >
                <g fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.10">
                  <circle cx="720" cy="60" r="220" />
                  <circle cx="720" cy="60" r="160" />
                  <circle cx="720" cy="60" r="100" />
                  <circle cx="720" cy="60" r="50" />
                </g>
              </svg>

              <div className="relative grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
                <div>
                  <div className="w-12 h-12 rounded-md border border-white/20 flex items-center justify-center mb-6 text-white">
                    <TestTube size={22} />
                  </div>
                  <h3 className="font-display text-xl md:text-2xl font-semibold text-white mb-4">РљР»РёРЅРёС‡РµСЃРєРёРµ РёСЃСЃР»РµРґРѕРІР°РЅРёСЏ</h3>
                  <p className="text-white/70 leading-relaxed text-[15px]">
                    Р’СЃРµ РїСЂРѕРґСѓРєС‚С‹ РїСЂРѕС€Р»Рё РєР»РёРЅРёС‡РµСЃРєРёРµ РёСЃРїС‹С‚Р°РЅРёСЏ РЅР° Р±Р°Р·Рµ РЅР°СѓС‡РЅС‹С… РёРЅСЃС‚РёС‚СѓС‚РѕРІ РЎРћ Р РђРќ. Р РµР·СѓР»СЊС‚Р°С‚С‹ РѕРїСѓР±Р»РёРєРѕРІР°РЅС‹ РІ СЂРµС†РµРЅР·РёСЂСѓРµРјС‹С… РЅР°СѓС‡РЅС‹С… Р¶СѓСЂРЅР°Р»Р°С…. РњС‹ РїСЂРµРґРѕСЃС‚Р°РІР»СЏРµРј РїРѕР»РЅСѓСЋ РґРѕРєСѓРјРµРЅС‚Р°С†РёСЋ РїРѕ Р·Р°РїСЂРѕСЃСѓ.
                  </p>
                </div>
                <div>
                  <div className="w-12 h-12 rounded-md border border-white/20 flex items-center justify-center mb-6 text-white">
                    <Certificate size={22} />
                  </div>
                  <h3 className="font-display text-xl md:text-2xl font-semibold text-white mb-4">РЎРµСЂС‚РёС„РёРєР°С†РёСЏ</h3>
                  <p className="text-white/70 leading-relaxed text-[15px]">
                    РџСЂРѕРґСѓРєС†РёСЏ СЃРµСЂС‚РёС„РёС†РёСЂРѕРІР°РЅР° РІ СЃРѕРѕС‚РІРµС‚СЃС‚РІРёРё СЃ С‚СЂРµР±РѕРІР°РЅРёСЏРјРё РўРµС…РЅРёС‡РµСЃРєРѕРіРѕ СЂРµРіР»Р°РјРµРЅС‚Р° РўР°РјРѕР¶РµРЅРЅРѕРіРѕ СЃРѕСЋР·Р°. Р’СЃРµ СЃРµСЂС‚РёС„РёРєР°С‚С‹ РґРѕСЃС‚СѓРїРЅС‹ РґР»СЏ РѕР·РЅР°РєРѕРјР»РµРЅРёСЏ. Р”Р»СЏ РїРѕР»СѓС‡РµРЅРёСЏ РґРѕРєСѓРјРµРЅС‚Р°С†РёРё СЃРІСЏР¶РёС‚РµСЃСЊ СЃ РЅР°РјРё.
                  </p>
                </div>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </section>
    </main>
  );
}
