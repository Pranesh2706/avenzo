import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router/dom';
import { store } from '@/app/store';
import { router } from '@/app/router';
import { AuthBootstrap } from '@/features/auth/AuthBootstrap';
import { ToastProvider } from '@/components/ui/Toast';
import '@/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <AuthBootstrap>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthBootstrap>
    </Provider>
  </StrictMode>,
);
