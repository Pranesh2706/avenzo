import type { AdminProfile, AuthResponse, ChangePasswordInput, LoginInput } from '@avenzo/shared';
import { api } from '@/lib/api';
import { credentialsReceived, profileUpdated, signedOut } from './authSlice';

type Auth = AuthResponse<AdminProfile>;

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<Auth, LoginInput>({
      query: (body) => ({ url: '/admin/auth/login', method: 'POST', body }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(credentialsReceived((await queryFulfilled).data));
        } catch {
          /* shown on the form */
        }
      },
    }),
    refreshSession: build.mutation<Auth, void>({
      query: () => ({ url: '/admin/auth/refresh', method: 'POST' }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(credentialsReceived((await queryFulfilled).data));
        } catch {
          dispatch(signedOut());
        }
      },
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: '/admin/auth/logout', method: 'POST' }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => undefined);
        dispatch(signedOut());
        dispatch(api.util.resetApiState());
      },
    }),
    updateMe: build.mutation<AdminProfile, { name: string }>({
      query: (body) => ({ url: '/admin/me', method: 'PATCH', body }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(profileUpdated((await queryFulfilled).data));
        } catch {
          /* shown on the form */
        }
      },
    }),
    changePassword: build.mutation<Auth, ChangePasswordInput>({
      query: (body) => ({ url: '/admin/me/password', method: 'PATCH', body }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(credentialsReceived((await queryFulfilled).data));
        } catch {
          /* shown on the form */
        }
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useRefreshSessionMutation,
  useLogoutMutation,
  useUpdateMeMutation,
  useChangePasswordMutation,
} = authApi;
