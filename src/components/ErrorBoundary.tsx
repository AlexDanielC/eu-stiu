import { Component, type ErrorInfo, type ReactNode } from 'react';
import { contentStore } from '../repositories/contentStore';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * „Plasă de siguranță”: dacă o pagină se blochează din cauza unei erori, în loc de ecran alb
 * apare un mesaj cu variante de ieșire. Restul site-ului (meniul, celelalte pagini) merge în continuare.
 * În Layout primește `key` = adresa paginii, deci navigarea în altă parte o resetează.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Eroare prinsă de ErrorBoundary:', error, info.componentStack);
  }

  private repairAndReload = () => {
    contentStore.clearCache();
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center" role="alert" data-testid="error-boundary">
        <p className="text-5xl" aria-hidden="true">🧯</p>
        <h1 className="mt-4 text-3xl font-extrabold text-navy-900">Ceva n-a mers cum trebuie</h1>
        <p className="mt-3 text-navy-700">
          Pagina asta a întâmpinat o problemă. Restul site-ului funcționează — poți încerca din nou sau poți merge în altă parte.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-accent-700 px-5 py-3 font-semibold text-white hover:bg-accent-600">
            Reîncarcă pagina
          </button>
          <a href={import.meta.env.BASE_URL} className="rounded-xl border border-navy-200 bg-white px-5 py-3 font-semibold text-navy-800 hover:bg-navy-50">
            Mergi la pagina principală
          </a>
        </div>
        <button type="button" onClick={this.repairAndReload} className="mt-6 text-sm font-semibold text-navy-700 underline hover:text-navy-900">
          Problema se repetă? Reîncarcă lecțiile și scenariile (contul și progresul rămân)
        </button>
      </div>
    );
  }
}
