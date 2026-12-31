import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout/Layout.tsx';
import { ShopPage } from './pages/ShopPage/ShopPage.tsx';
import { AboutPage } from './pages/AboutPage/AboutPage.tsx';
import { NotFound } from './pages/NotFound/NotFound.tsx';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ShopPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
