import { createBrowserRouter } from 'react-router';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RouteError } from '@/components/layout/RouteError';
import { ALL_NAV_ITEMS } from '@/components/layout/nav';
import { GuestOnly, RequireAdmin, RequirePermission } from '@/features/auth/guards';
import { ActivityPage } from '@/pages/ActivityPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { ModulePlaceholder } from '@/pages/ModulePlaceholder';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { TeamPage } from '@/pages/TeamPage';
import { ProductsPage } from '@/pages/products/ProductsPage';
import { ProductEditorPage } from '@/pages/products/ProductEditorPage';
import { CategoriesPage } from '@/pages/products/CategoriesPage';

const BUILT = new Set(['/', '/team', '/activity', '/products', '/categories']);

export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    errorElement: <RouteError />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <RequireAdmin />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          {
            path: 'team',
            element: (
              <RequirePermission permission="admins.manage">
                <TeamPage />
              </RequirePermission>
            ),
          },
          {
            path: 'activity',
            element: (
              <RequirePermission permission="logs.read">
                <ActivityPage />
              </RequirePermission>
            ),
          },
          { path: 'profile', element: <ProfilePage /> },
          {
            path: 'products',
            element: (
              <RequirePermission permission="products.read">
                <ProductsPage />
              </RequirePermission>
            ),
          },
          {
            path: 'products/new',
            element: (
              <RequirePermission permission="products.write">
                <ProductEditorPage />
              </RequirePermission>
            ),
          },
          {
            path: 'products/:id',
            element: (
              <RequirePermission permission="products.read">
                <ProductEditorPage />
              </RequirePermission>
            ),
          },
          {
            path: 'categories',
            element: (
              <RequirePermission permission="catalog.write">
                <CategoriesPage />
              </RequirePermission>
            ),
          },
          ...ALL_NAV_ITEMS.filter((i) => !BUILT.has(i.to)).map((i) => ({
            path: `${i.to.slice(1)}/*`,
            element: (
              <RequirePermission permission={i.permission}>
                <ModulePlaceholder />
              </RequirePermission>
            ),
          })),
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
