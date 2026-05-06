import { Link } from 'react-router-dom';
import { Activity, Globe, Mail } from 'lucide-react';

const cols = [
  {
    title: 'Продукция',
    links: [
      ['Энтеросорбенты', '/products'],
      ['Гели и Спреи',   '/products'],
      ['Косметика',      '/products'],
      ['Здоровое питание', '/products'],
    ],
  },
  {
    title: 'Поддержка',
    links: [
      ['Доставка и оплата',   '/delivery'],
      ['Сертификаты',         '/technology'],
      ['Вопросы и ответы',    '/technology'],
      ['Партнёрская программа', '/'],
    ],
  },
];

export function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid rgba(44,62,80,.1)',
        background: 'rgba(255,255,255,.2)',
        backdropFilter: 'blur(8px)',
        position: 'relative',
        zIndex: 10,
      }}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-20">
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr', gap: 48, marginBottom: 56 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">

          {/* Brand */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: '0.35em', textTransform: 'uppercase' }}>
              ECO-ELEMENT
            </div>
            <p style={{ fontSize: 13, opacity: .38, lineHeight: 1.8, fontWeight: 300, maxWidth: 260 }}>
              Разработка и производство высокоэффективных биологически активных комплексов на основе очищенного хитозана. Сибирское качество в каждой молекуле.
            </p>
            <div style={{ display: 'flex', gap: 16, opacity: .4 }}>
              <Globe size={18} style={{ cursor: 'pointer' }} />
              <Mail size={18} style={{ cursor: 'pointer' }} />
              <Activity size={18} style={{ cursor: 'pointer' }} />
            </div>
          </div>

          {/* Link cols */}
          {cols.map(({ title, links }) => (
            <div key={title}>
              <div style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.38em', color: 'var(--color-accent-dark)', marginBottom: 20 }}>
                {title}
              </div>
              <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {links.map(([label, href]) => (
                  <li key={label}>
                    <Link to={href} className="no-underline"
                      style={{ fontSize: 12, fontWeight: 700, opacity: .38, color: 'var(--color-ink)', transition: 'opacity .2s, color .2s' }}
                      onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--color-accent-dark)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.opacity = '.38'; e.currentTarget.style.color = 'var(--color-ink)'; }}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contacts */}
          <div>
            <div style={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.38em', color: 'var(--color-accent-dark)', marginBottom: 20 }}>
              Офис
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, opacity: .38, lineHeight: 2.2, color: 'var(--color-ink)' }}>
              г. Новосибирск,<br />
              Наукоград Кольцово,<br />
              Инновационный центр.<br />
              <a href="tel:+79853949091" style={{ color: 'inherit', textDecoration: 'none' }}>+7 (985) 394-90-91</a><br />
              <a href="mailto:ecoelement@inbox.ru" style={{ color: 'inherit', textDecoration: 'none' }}>ecoelement@inbox.ru</a>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(44,62,80,.08)', paddingTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ fontSize: 9, fontFamily: 'monospace', opacity: .22, letterSpacing: '0.1em' }}>
            © {new Date().getFullYear()} ECO-ELEMENT BIOTECHNOLOGIES. ALL RIGHTS RESERVED.
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            {['SECURITY_ENFORCEMENT', 'BIO_ETHICS_POLICY'].map((t) => (
              <span key={t} style={{ fontSize: 9, fontFamily: 'monospace', opacity: .22, cursor: 'pointer', letterSpacing: '0.1em', transition: 'opacity .2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '.7')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '.22')}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
