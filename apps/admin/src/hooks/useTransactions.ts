import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '../lib/api-client';

export const TRANSACTIONS_QUERY_KEY = ['transactions'];

/**
 * List all transactions with optional filters
 */
export const useTransactions = (
  storeId?: string,
  page = 1,
  limit = 20,
  filters?: { status?: string; search?: string }
) => {
    return useQuery({
        queryKey: [...TRANSACTIONS_QUERY_KEY, storeId, page, limit, filters],
        queryFn: async () => {
            const endpoint = storeId ? `/transactions/store/${storeId}` : `/transactions`;
            const params = new URLSearchParams({
              page: String(page),
              limit: String(limit),
              ...(filters?.status ? { status: filters.status } : {}),
              ...(filters?.search ? { search: filters.search } : {}),
            });
            const { data } = await apiClient.get(`${endpoint}?${params}`);
            return data.data;
        },
        enabled: !!storeId,
    });
};

/**
 * Get single transaction by ID
 */
export const useTransaction = (transactionId: string) => {
    return useQuery({
        queryKey: [...TRANSACTIONS_QUERY_KEY, transactionId],
        queryFn: async () => {
            const { data } = await apiClient.get(`/transactions/${transactionId}`);
            return data;
        },
        enabled: !!transactionId,
    });
};

export const useRefundTransaction = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (transactionId: string) => {
            const { data } = await apiClient.post('/payment/refund', { transactionId });
            return data;
        },
        onSuccess: () => {
            toast.success('Refund initiated successfully');
            queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['store-stats'] });
        },
        onError: (error: any) => { queryClient.invalidateQueries({queryKey:TRANSACTIONS_QUERY_KEY}); toast.error(error.response?.data?.message || 'Refund failed. Check payment status before retrying.'); },
    });
};
