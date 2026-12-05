import type {
  ActivityLogItem,
  AdminListItem,
  CreateAdminInput,
  Paginated,
  RoleSummary,
  UpdateAdminInput,
} from '@avenzo/shared';
import { api } from '@/lib/api';

export const teamApi = api.injectEndpoints({
  endpoints: (build) => ({
    admins: build.query<AdminListItem[], void>({
      query: () => '/admin/admins',
      providesTags: ['Admin'],
    }),
    roles: build.query<RoleSummary[], void>({
      query: () => '/admin/roles',
      providesTags: ['Role'],
    }),
    createAdmin: build.mutation<AdminListItem, CreateAdminInput>({
      query: (body) => ({ url: '/admin/admins', method: 'POST', body }),
      invalidatesTags: ['Admin', 'Role', 'Activity'],
    }),
    updateAdmin: build.mutation<AdminListItem, { id: string } & UpdateAdminInput>({
      query: ({ id, ...body }) => ({ url: `/admin/admins/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Admin', 'Role', 'Activity'],
    }),
    activity: build.query<Paginated<ActivityLogItem>, { page: number; limit: number }>({
      query: (params) => ({ url: '/admin/activity-logs', params }),
      providesTags: ['Activity'],
    }),
  }),
});

export const {
  useAdminsQuery,
  useRolesQuery,
  useCreateAdminMutation,
  useUpdateAdminMutation,
  useActivityQuery,
} = teamApi;
