import { createBrowserRouter } from 'react-router';
import { RootLayout } from '@/components/layout/RootLayout';
import { RouteError } from '@/components/layout/RouteError';
import { GuestOnly, RequireAuth } from '@/features/auth/RequireAuth';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { AccountLayout } from '@/pages/account/AccountLayout';
import { ProfilePage } from '@/pages/account/ProfilePage';
import { AddressesPage } from '@/pages/account/AddressesPage';
import { SecurityPage } from '@/pages/account/SecurityPage';

export const router = createBrowserRouter([
  // Full-screen auth pages (no shop header or footer)
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'account',
            element: <AccountLayout />,
            children: [
              { index: true, element: <ProfilePage /> },
              { path: 'addresses', element: <AddressesPage /> },
              { path: 'security', element: <SecurityPage /> },
            ],
          },
        ],
      },
      // Phase 3: /shop, /c/:slug, /p/:slug, /search
      // Phase 4: /cart, /wishlist  ·  Phase 5: /checkout  ·  Phase 6: /account/orders
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
