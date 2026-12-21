import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout/Layout.tsx';
import { CatalogPage } from './pages/CatalogPage/CatalogPage.tsx';
import { CharacterDetail } from './pages/CharacterDetail/CharacterDetail.tsx';
import { About } from './pages/About/About.tsx';
import { NotFound } from './pages/NotFound/NotFound.tsx';

/**
 * Route tree. The catalog owns the detail route as a child — the detail renders
 * through the catalog's Outlet beside the list, which is what makes the pair
 * master-detail rather than two separate pages.
 */
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CatalogPage />}>
          <Route path="character/:id" element={<CharacterDetail />} />
        </Route>
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
