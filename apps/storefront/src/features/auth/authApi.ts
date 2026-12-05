import type {
  AuthResponse,
  ChangePasswordInput,
  CustomerProfile,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from '@avenzo/shared';
import { api } from '@/lib/api';
import { credentialsReceived, profileUpdated, signedOut } from './authSlice';

type Auth = AuthResponse<CustomerProfile>;

const storeCredentials = {
  async onQueryStarted(
    _: unknown,
    {
      dispatch,
      queryFulfilled,
    }: { dispatch: (a: unknown) => unknown; queryFulfilled: Promise<{ data: Auth }> },
  ) {
    try {
      const { data } = await queryFulfilled;
      dispatch(credentialsReceived(data));
    } catch {
      /* the component shows the error */
    }
  },
};

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<Auth, LoginInput>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      ...storeCredentials,
    }),
    register: build.mutation<Auth, RegisterInput>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      ...storeCredentials,
    }),
    refreshSession: build.mutation<Auth, void>({
      query: () => ({ url: '/auth/refresh', method: 'POST' }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(credentialsReceived((await queryFulfilled).data));
        } catch {
          dispatch(signedOut());
        }
      },
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled.catch(() => undefined);
        dispatch(signedOut());
        dispatch(api.util.resetApiState());
      },
    }),
    forgotPassword: build.mutation<{ message: string }, ForgotPasswordInput>({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    resetPassword: build.mutation<{ message: string }, ResetPasswordInput>({
      query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }),
    }),
    updateProfile: build.mutation<CustomerProfile, UpdateProfileInput>({
      query: (body) => ({ url: '/me', method: 'PATCH', body }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(profileUpdated((await queryFulfilled).data));
        } catch {
          /* shown by the form */
        }
      },
    }),
    changePassword: build.mutation<Auth, ChangePasswordInput>({
      query: (body) => ({ url: '/me/password', method: 'PATCH', body }),
      ...storeCredentials,
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useRefreshSessionMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
} = authApi;
