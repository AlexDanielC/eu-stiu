import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LoadingScreen } from './components/LoadingScreen';
import { useAuth } from './hooks/useAuth';
import { RequireAdmin, RequireAuth } from './components/RequireAuth';
import { HomePage } from './pages/HomePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryPage } from './pages/CategoryPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// Paginile mari (lecțiile cu blocuri interactive, simulatorul, contul, 404) se descarcă doar când sunt deschise,
// ca prima încărcare a site-ului să fie mai rapidă (vezi <Suspense> din Layout).
const page = <K extends string>(name: K, load: () => Promise<Record<K, () => JSX.Element | null>>) =>
  lazy(() => load().then((module) => ({ default: module[name] })));
const LessonPage = page('LessonPage', () => import('./pages/LessonPage'));
const PracticePage = page('PracticePage', () => import('./pages/PracticePage'));
const AccountPage = page('AccountPage', () => import('./pages/AccountPage'));
const AdminPage = page('AdminPage', () => import('./pages/AdminPage'));
const NotFoundPage = page('NotFoundPage', () => import('./pages/NotFoundPage'));
const PlanPage = page('PlanPage', () => import('./pages/PlanPage'));
const ProgressPage = page('ProgressPage', () => import('./pages/ProgressPage'));
const SearchPage = page('SearchPage', () => import('./pages/SearchPage'));

export function App() {
  const { ready } = useAuth();
  if (!ready) return <LoadingScreen />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="categorii" element={<CategoriesPage />} />
        <Route path="categorii/:categorySlug" element={<CategoryPage />} />
        {/* „exerseaza” e cuvânt rezervat: nicio lecție nu poate avea acest slug */}
        <Route path="categorii/:categorySlug/exerseaza" element={<PracticePage />} />
        <Route path="categorii/:categorySlug/:lessonSlug" element={<LessonPage />} />
        <Route path="exerseaza" element={<PracticePage />} />
        <Route path="autentificare" element={<LoginPage />} />
        <Route path="inregistrare" element={<RegisterPage />} />
        <Route path="plan" element={<PlanPage />} />
        <Route path="progres" element={<ProgressPage />} />
        <Route path="cautare" element={<SearchPage />} />
        <Route path="cont" element={<RequireAuth><AccountPage /></RequireAuth>} />
        <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
