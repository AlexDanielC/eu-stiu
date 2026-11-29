import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RequireAdmin, RequireAuth } from './components/RequireAuth';
import { HomePage } from './pages/HomePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryPage } from './pages/CategoryPage';
import { LessonPage } from './pages/LessonPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PracticePage } from './pages/PracticePage';

export function App() {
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
        <Route path="cont" element={<RequireAuth><AccountPage /></RequireAuth>} />
        <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
