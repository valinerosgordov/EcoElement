import { useParams, Link } from 'react-router-dom';

type LegalDoc = { title: string; body: string };

const DOCS: Record<string, LegalDoc> = {
  privacy: {
    title: 'Политика конфиденциальности',
    body: 'Текст политики конфиденциальности предоставляется клиентом. Здесь размещается полный документ, описывающий порядок обработки и защиты персональных данных пользователей сайта.',
  },
  consent: {
    title: 'Согласие на обработку персональных данных',
    body: 'Текст согласия на обработку персональных данных предоставляется клиентом. Здесь размещается полный документ с условиями, на которые пользователь соглашается при оформлении заказа.',
  },
  offer: {
    title: 'Публичная оферта',
    body: 'Текст публичной оферты предоставляется клиентом. Здесь размещаются условия договора купли-продажи, заключаемого при оформлении заказа на сайте.',
  },
};

export function LegalPage() {
  const { doc } = useParams<{ doc: string }>();
  // Object.hasOwn guards against inherited members (/legal/toString would otherwise
  // resolve to Object.prototype.toString and render a blank "found" page).
  const content = doc && Object.hasOwn(DOCS, doc) ? DOCS[doc] : undefined;

  return (
    <main className="min-h-screen bg-bg">
      <section className="pt-32 pb-20 md:pt-40">
        <div className="max-w-3xl mx-auto px-6 sm:px-8 lg:px-12">
          <nav className="text-[13px] text-muted mb-6">
            <Link to="/" className="no-underline text-muted hover:text-accent">Главная</Link>
            <span className="mx-2 text-subtle">/</span>
            <span className="text-ink">{content?.title ?? 'Документ'}</span>
          </nav>

          {content ? (
            <>
              <h1 className="font-display text-3xl md:text-4xl font-bold text-ink leading-tight tracking-tight mb-6">
                {content.title}
              </h1>
              <p className="text-muted text-[15px] leading-relaxed">{content.body}</p>
            </>
          ) : (
            <>
              <h1 className="font-display text-3xl md:text-4xl font-bold text-ink mb-6">Документ не найден</h1>
              <Link to="/" className="text-accent no-underline hover:underline">На главную</Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
