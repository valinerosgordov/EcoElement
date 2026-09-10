import { Component, type ReactNode } from 'react';

interface RouteErrorBoundaryProps {
  children: ReactNode;
}

export class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="min-h-[60vh] bg-surface-soft px-6 py-16">
        <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-sage/30 bg-white p-8 text-center">
          <h1 className="font-heading text-2xl font-bold text-charcoal">Не удалось открыть страницу</h1>
          <p className="mt-4 text-warm-gray">Обновите страницу, чтобы загрузить её заново.</p>
          <button type="button" className="btn-m btn-m-primary mt-6" onClick={() => window.location.reload()}>
            Обновить страницу
          </button>
        </div>
      </main>
    );
  }
}
