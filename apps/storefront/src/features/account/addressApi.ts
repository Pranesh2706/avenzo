import type { Address, AddressInput, UpdateAddressInput } from '@avenzo/shared';
import { api } from '@/lib/api';

export const addressApi = api.injectEndpoints({
  endpoints: (build) => ({
    addresses: build.query<Address[], void>({
      query: () => '/me/addresses',
      providesTags: ['Address'],
    }),
    createAddress: build.mutation<Address, AddressInput>({
      query: (body) => ({ url: '/me/addresses', method: 'POST', body }),
      invalidatesTags: ['Address'],
    }),
    updateAddress: build.mutation<Address, { id: string } & UpdateAddressInput>({
      query: ({ id, ...body }) => ({ url: `/me/addresses/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Address'],
    }),
    deleteAddress: build.mutation<void, string>({
      query: (id) => ({ url: `/me/addresses/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Address'],
    }),
  }),
});

export const {
  useAddressesQuery,
  useCreateAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
} = addressApi;
