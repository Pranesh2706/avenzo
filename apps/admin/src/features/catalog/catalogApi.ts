import type {
  AdminProductDetail,
  AdminProductListItem,
  BulkProductInput,
  CategoryInput,
  CategoryNode,
  Paginated,
  ProductInput,
  ProductListQuery,
  ProductStatusCounts,
} from '@avenzo/shared';
import { api } from '@/lib/api';

export const catalogApi = api.injectEndpoints({
  endpoints: (build) => ({
    categories: build.query<CategoryNode[], void>({
      query: () => '/admin/categories',
      providesTags: ['Category'],
    }),
    createCategory: build.mutation<{ id: string }, CategoryInput>({
      query: (body) => ({ url: '/admin/categories', method: 'POST', body }),
      invalidatesTags: ['Category', 'Activity'],
    }),
    updateCategory: build.mutation<{ id: string }, { id: string } & CategoryInput>({
      query: ({ id, ...body }) => ({ url: `/admin/categories/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Category', 'Product', 'Activity'],
    }),
    deleteCategory: build.mutation<void, string>({
      query: (id) => ({ url: `/admin/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Category', 'Activity'],
    }),
    reorderCategories: build.mutation<void, string[]>({
      query: (ids) => ({ url: '/admin/categories/order', method: 'PUT', body: { ids } }),
      invalidatesTags: ['Category'],
    }),

    products: build.query<Paginated<AdminProductListItem>, ProductListQuery>({
      query: (params) => ({
        url: '/admin/products',
        params: Object.fromEntries(
          Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
        ),
      }),
      providesTags: (res) => [
        { type: 'Product', id: 'LIST' },
        ...(res?.data.map((p) => ({ type: 'Product' as const, id: p.id })) ?? []),
      ],
    }),
    productCounts: build.query<ProductStatusCounts, void>({
      query: () => '/admin/products/counts',
      providesTags: [{ type: 'Product', id: 'LIST' }],
    }),
    product: build.query<AdminProductDetail, string>({
      query: (id) => `/admin/products/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Product', id }],
    }),
    createProduct: build.mutation<AdminProductDetail, ProductInput>({
      query: (body) => ({ url: '/admin/products', method: 'POST', body }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }, 'Category', 'Activity'],
    }),
    updateProduct: build.mutation<AdminProductDetail, { id: string; body: ProductInput }>({
      query: ({ id, body }) => ({ url: `/admin/products/${id}`, method: 'PUT', body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
        'Activity',
      ],
    }),
    duplicateProduct: build.mutation<AdminProductDetail, string>({
      query: (id) => ({ url: `/admin/products/${id}/duplicate`, method: 'POST' }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }, 'Category', 'Activity'],
    }),
    deleteProduct: build.mutation<void, string>({
      query: (id) => ({ url: `/admin/products/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }, 'Category', 'Activity'],
    }),
    bulkProducts: build.mutation<{ updated: number; skipped: number }, BulkProductInput>({
      query: (body) => ({ url: '/admin/products/bulk', method: 'POST', body }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }, 'Category', 'Activity'],
    }),
  }),
});

export const {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useReorderCategoriesMutation,
  useProductsQuery,
  useProductCountsQuery,
  useProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDuplicateProductMutation,
  useDeleteProductMutation,
  useBulkProductsMutation,
} = catalogApi;

/** Flattens the tree for selects: "Dresses", "Dresses › Party dresses". */
export function flattenCategories(nodes: CategoryNode[]) {
  return nodes.flatMap((n) => [
    { id: n.id, label: n.name, depth: 0, node: n },
    ...n.children.map((c) => ({ id: c.id, label: `${n.name} › ${c.name}`, depth: 1, node: c })),
  ]);
}
