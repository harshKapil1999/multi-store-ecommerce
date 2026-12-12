import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@repo/types';
import { toast } from 'sonner';

export const CATEGORIES_QUERY_KEY = ['categories'];

/**
 * List categories for a store
 */
export const useCategories = (storeId: string, featured?: boolean) => {
  return useQuery({
    queryKey: [...CATEGORIES_QUERY_KEY, storeId, { featured }],
    queryFn: async () => {
      const endpoint = featured
        ? `/stores/${storeId}/categories/featured`
        : `/stores/${storeId}/categories`;
      if (featured) return (await apiClient.get(endpoint)).data.data;
      const first = (await apiClient.get(`${endpoint}?limit=100&page=1`)).data.data;
      const initial = Array.isArray(first?.data) ? first.data : [];
      const totalPages = Number(first?.totalPages || 1);
      if (totalPages <= 1) return { ...first, data: initial };
      const restPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, i) =>
          apiClient.get(`${endpoint}?limit=100&page=${i + 2}`).then((r) => r.data?.data?.data || [])
        )
      );
      return { ...first, data: [...initial, ...restPages.flat()] };
    },
    enabled: !!storeId,
  });
};

/**
 * Get single category by ID
 */
export const useCategory = (storeId: string, categoryId: string) => {
  return useQuery({
    queryKey: [...CATEGORIES_QUERY_KEY, storeId, categoryId],
    queryFn: async () => {
      const { data } = await apiClient.get(
        `/stores/${storeId}/categories/${categoryId}`
      );
      return data;
    },
    enabled: !!storeId && !!categoryId,
  });
};

/**
 * Create new category
 */
export const useCreateCategory = (storeId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateCategoryInput) => {
      const { data } = await apiClient.post(`/stores/${storeId}/categories`, input);
      return data;
    },
    onSuccess: (data) => {
      toast.success('Category created successfully!');
      queryClient.invalidateQueries({
        queryKey: [...CATEGORIES_QUERY_KEY, storeId],
      });
      if (data?.data?._id) {
        queryClient.setQueryData([...CATEGORIES_QUERY_KEY, storeId, data.data._id], data);
      }
      queryClient.invalidateQueries({ queryKey: ['store-stats', storeId] });
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to create category';
      toast.error(message);
    },
  });
};

/**
 * Update category
 */
export const useUpdateCategory = (storeId: string, categoryId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateCategoryInput) => {
      const { data } = await apiClient.put(
        `/stores/${storeId}/categories/${categoryId}`,
        input
      );
      return data;
    },
    onSuccess: (data) => {
      toast.success('Category updated successfully!');
      queryClient.setQueryData([...CATEGORIES_QUERY_KEY, storeId, categoryId], data);
      queryClient.invalidateQueries({
        queryKey: [...CATEGORIES_QUERY_KEY, storeId],
      });
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update category';
      toast.error(message);
    },
  });
};

/**
 * Delete category
 */
export const useDeleteCategory = (storeId: string, categoryId?: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetId?: string) => {
      const id = targetId || categoryId;
      if (!id) throw new Error('Category ID is required');
      await apiClient.delete(`/stores/${storeId}/categories/${id}`);
      return id;
    },
    onSuccess: (deletedId) => {
      toast.success('Category deleted successfully!');
      queryClient.removeQueries({
        queryKey: [...CATEGORIES_QUERY_KEY, storeId, deletedId],
      });
      queryClient.invalidateQueries({
        queryKey: [...CATEGORIES_QUERY_KEY, storeId],
      });
      queryClient.invalidateQueries({ queryKey: ['store-stats', storeId] });
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to delete category';
      toast.error(message);
    },
  });
};
