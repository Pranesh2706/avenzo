import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { TriangleAlert } from 'lucide-react';

/** Friendly full-page error shown when a page crashes or fails to load. */
export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Something went wrong while loading this page.';

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-6 text-center text-ink">
      <div className="max-w-md">
        <TriangleAlert className="mx-auto size-10 text-accent-500" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-6 font-display text-4xl">We dropped a stitch</h1>
        <p className="mt-3 text-muted">{message} Please try again in a moment.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="h-11 rounded-full bg-brand-600 px-6 text-sm font-medium text-canvas"
          >
            Try again
          </button>
          <Link
            to="/"
            className="grid h-11 place-items-center rounded-full border border-ink/15 px-6 text-sm"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
