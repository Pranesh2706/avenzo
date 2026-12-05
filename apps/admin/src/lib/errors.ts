import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';
import type { ApiErrorBody } from '@avenzo/shared';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

type AnyError = FetchBaseQueryError | SerializedError | undefined | unknown;

function body(error: AnyError): ApiErrorBody['error'] | undefined {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: unknown }).data as Partial<ApiErrorBody> | undefined;
    return data?.error;
  }
  return undefined;
}

/** A friendly message for any failed API call. */
export function errorMessage(
  error: AnyError,
  fallback = 'Something went wrong. Please try again.',
): string {
  const status =
    error && typeof error === 'object' && 'status' in error
      ? (error as { status: unknown }).status
      : undefined;
  if (status === 'FETCH_ERROR') {
    return 'We could not reach the server. Check your connection and try again.';
  }
  const apiBody = body(error);
  if (apiBody?.message) {
    // In development, point at the terminal for unexpected server errors.
    return apiBody.code === 'INTERNAL' && import.meta.env.DEV
      ? `${apiBody.message} (Development: the [api] terminal shows the full error.)`
      : apiBody.message;
  }
  // No JSON body: the API itself did not answer (stopped, crashed or still starting).
  if (status === 'PARSING_ERROR' || (typeof status === 'number' && status >= 500)) {
    return import.meta.env.DEV
      ? 'The API is not responding. Check that the [api] line in the terminal says "listening on http://localhost:4000".'
      : 'Our server is not responding right now. Please try again in a minute.';
  }
  return fallback;
}

/**
 * Puts the API's field-level validation errors under the matching form fields.
 * Returns true if at least one field error was applied.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: AnyError,
  setError: UseFormSetError<T>,
): boolean {
  const details = body(error)?.details;
  if (!Array.isArray(details)) return false;
  let applied = false;
  for (const d of details as { path?: string; message?: string }[]) {
    if (d.path && d.message) {
      setError(d.path as Path<T>, { type: 'server', message: d.message });
      applied = true;
    }
  }
  return applied;
}
