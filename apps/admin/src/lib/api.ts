import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type { AdminProfile, AuthResponse, HealthResponse } from '@avenzo/shared';
import type { RootState } from '@/app/store';
import { credentialsReceived, signedOut } from '@/features/auth/authSlice';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL ?? '/api/v1',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

let refreshing: Promise<boolean> | null = null;

/**
 * When the short-lived access token expires (401), quietly swap the refresh
 * cookie for a new one and retry the request once. Parallel requests share
 * one refresh call instead of each starting their own.
 */
const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  apiCtx,
  extra,
) => {
  let result = await rawBaseQuery(args, apiCtx, extra);
  const url = typeof args === 'string' ? args : args.url;
  if (result.error?.status !== 401 || url.startsWith('/admin/auth/')) return result;

  refreshing ??= (async () => {
    const res = await rawBaseQuery({ url: '/admin/auth/refresh', method: 'POST' }, apiCtx, extra);
    if (res.data) {
      apiCtx.dispatch(credentialsReceived(res.data as AuthResponse<AdminProfile>));
      return true;
    }
    apiCtx.dispatch(signedOut());
    return false;
  })().finally(() => {
    refreshing = null;
  });

  if (await refreshing) result = await rawBaseQuery(args, apiCtx, extra);
  return result;
};

/**
 * One RTK Query API for the admin panel. Each feature adds its
 * endpoints with api.injectEndpoints() in its own folder.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Dashboard',
    'Product',
    'Category',
    'Order',
    'Customer',
    'Coupon',
    'Inventory',
    'Admin',
    'Role',
    'Activity',
    'Settings',
  ],
  endpoints: (build) => ({
    health: build.query<HealthResponse, void>({ query: () => '/health' }),
  }),
});

export const { useHealthQuery } = api;
