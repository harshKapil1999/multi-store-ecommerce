import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { Order, OrderFilters } from '@repo/types';
import { toast } from 'sonner';

export const ORDERS_QUERY_KEY = ['orders'];

/**
 * List all orders with optional filters
 */
export const useOrders = (storeId?: string, filters?: Partial<OrderFilters>) => {
  return useQuery({
    queryKey: [...ORDERS_QUERY_KEY, storeId, filters],
    queryFn: async () => {
      const endpoint = storeId ? `/orders/store/${storeId}` : `/orders`;
      const { data } = await apiClient.get(endpoint, { params: filters });
      return data.data;
    },
    enabled: !!storeId,
  });
};

/**
 * Get single order by ID
 */
export const useOrder = (orderId: string) => {
  return useQuery({
    queryKey: [...ORDERS_QUERY_KEY, orderId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/orders/${orderId}`);
      return data;
    },
    enabled: !!orderId,
  });
};

/**
 * Update order status
 */
export const useUpdateOrderStatus = (orderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      status: string;
      note?: string;
      fulfillment?: {
        carrier?: string;
        trackingNumber?: string;
        trackingUrl?: string;
        estimatedDelivery?: string;
      };
    }) => {
      const { data } = await apiClient.put(`/orders/${orderId}/status`, payload);
      return data;
    },
    onSuccess: (data) => {
      toast.success('Order status updated successfully!');
      queryClient.setQueryData([...ORDERS_QUERY_KEY, orderId], data);
      queryClient.invalidateQueries({
        queryKey: ORDERS_QUERY_KEY,
      });
      queryClient.invalidateQueries({ queryKey: ['store-stats'] });
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update order status';
      toast.error(message);
    },
  });
};

export const useReconcileOrderInventory = (orderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post(`/orders/${orderId}/reconcile-inventory`);
      return data;
    },
    onSuccess: (data) => {
      toast.success('Inventory reconciled and order confirmed.');
      queryClient.setQueryData([...ORDERS_QUERY_KEY, orderId], data);
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['store-stats'] });
    },
    onError: (error: any) => {
      toast.error(
        error.response?.data?.message ||
          'Unable to reconcile inventory. Verify stock is available first.'
      );
    },
  });
};
