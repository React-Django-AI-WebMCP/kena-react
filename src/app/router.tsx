import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { MainLayout } from '@/components/layout/MainLayout';

const CalendarPage = lazy(() =>
  import('@/pages/Calendar').then((m) => ({ default: m.CalendarPage }))
);

export const AppRouter = () => (
  <MainLayout>
    <Suspense fallback={<div className="p-4 text-t10_body_2">Loading…</div>}>
      <Routes>
        <Route path={ROUTES.HOME} element={<CalendarPage />} />
        <Route path={ROUTES.CALENDAR} element={<CalendarPage />} />
      </Routes>
    </Suspense>
  </MainLayout>
);
