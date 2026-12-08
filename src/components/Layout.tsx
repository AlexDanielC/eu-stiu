import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { ErrorBoundary } from './ErrorBoundary';
import { SyncBanner } from './SyncBanner';
import { BadgeToast } from './BadgeToast';
import { usePlanSync } from '../hooks/usePlan';

export function Layout() {
  const { pathname } = useLocation();
  usePlanSync();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#continut" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Sari la conținut
      </a>
      <Header />
      <SyncBanner />
      <main id="continut" className="flex-1">
        {/* o eroare într-o pagină nu mai albește tot site-ul; schimbarea paginii resetează plasa de siguranță */}
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <BadgeToast />
    </div>
  );
}

/** Cât se descarcă o pagină deschisă prima dată (de obicei o fracțiune de secundă). */
function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      <span className="animate-appear-late text-sm font-medium text-navy-600">Se încarcă…</span>
    </div>
  );
}
