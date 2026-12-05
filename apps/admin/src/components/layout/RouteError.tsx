import { isRouteErrorResponse, useRouteError } from 'react-router';
import { TriangleAlert } from 'lucide-react';

export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Unexpected application error.';
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas p-6 text-center">
      <div className="max-w-sm rounded-xl border border-line bg-panel p-8">
        <TriangleAlert className="mx-auto size-8 text-danger" aria-hidden />
        <h1 className="mt-4 text-lg font-semibold">This screen failed to load</h1>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 h-9 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700"
        >
          Reload
        </button>
      </div>
    </div>
  );
}
