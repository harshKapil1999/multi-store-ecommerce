'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelectedStore } from '@/contexts/store-context';
import { useOrders } from '@/hooks/useOrders';
import { DataTable, Button, Card, FormSelect } from '@/components/index';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import type { Order, OrderStatus, PaymentStatus } from '@repo/types';
import { Eye, Package, RotateCcw } from 'lucide-react';

const statusColors: Record<OrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  processing: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
  shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/20 dark:text-indigo-400',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  refunded: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
};

const paymentStatusColors: Record<PaymentStatus, string> = {
  paid: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  refunded: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
};

export default function OrdersPage() {
  const router = useRouter();
  const { selectedStoreId } = useSelectedStore();
  const [statusFilter, setStatusFilter] = useState<string>('__all__');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });

  const { data, isLoading, error, refetch } = useOrders(selectedStoreId || undefined, {
    status: statusFilter !== '__all__' ? (statusFilter as OrderStatus) : undefined,
    search: search.trim() || undefined,
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
  });

  const orders = (data?.data || []) as Order[];
  const orderCount = data?.total ?? orders.length;

  const columns = useMemo<ColumnDef<Order>[]>(
    () => [
      {
        accessorKey: 'orderNumber',
        header: 'Order #',
        cell: ({ row }) => (
          <span className="font-mono text-sm whitespace-nowrap">{row.original.orderNumber}</span>
        ),
      },
      {
        accessorKey: 'customer',
        header: 'Customer',
        enableSorting: false,
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.customer?.name || 'Guest customer'}</p>
            <p className="text-xs text-muted-foreground">{row.original.customer?.email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'items',
        header: 'Items',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{row.original.items?.length || 0} item(s)</span>
        ),
      },
      {
        accessorKey: 'total',
        header: 'Total',
        cell: ({ row }) => (
          <span className="font-semibold whitespace-nowrap">
            ₹{Number(row.original.total).toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        accessorKey: 'razorpayOrderId',
        header: 'Razorpay ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.razorpayOrderId || '-'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`capitalize inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              statusColors[row.original.status] || statusColors.pending
            }`}
          >
            {row.original.status}
          </span>
        ),
      },
      {
        accessorKey: 'paymentStatus',
        header: 'Payment',
        cell: ({ row }) => (
          <span
            className={`capitalize inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              paymentStatusColors[row.original.paymentStatus] || paymentStatusColors.pending
            }`}
          >
            {row.original.paymentStatus}
          </span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Date',
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap">
            {new Date(row.original.createdAt).toLocaleDateString('en-IN')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`View order ${row.original.orderNumber}`}
              onClick={() => router.push(`/dashboard/orders/${row.original._id}`)}
              title="View details"
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    [router]
  );

  if (!selectedStoreId) {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">Open your store setup to manage orders.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
          <p className="text-muted-foreground">Manage customer orders</p>
        </div>
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {orderCount} order(s)
          </span>
        </div>
      </div>

      {error && (
        <Card className="p-4 border-destructive/40 bg-destructive/5 flex items-center justify-between gap-4" role="alert">
          <p className="text-sm text-destructive">Couldn&apos;t load orders. Please try again.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      )}

      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-full sm:w-56">
            <FormSelect
              placeholder="All Statuses"
              options={[
                { value: '__all__', label: 'All Statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'processing', label: 'Processing' },
                { value: 'shipped', label: 'Shipped' },
                { value: 'delivered', label: 'Delivered' },
                { value: 'cancelled', label: 'Cancelled' },
                { value: 'refunded', label: 'Refunded' },
              ]}
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPagination((current) => ({ ...current, pageIndex: 0 }));
              }}
            />
          </div>
        </div>

        <DataTable<Order>
          columns={columns}
          data={orders}
          isLoading={isLoading}
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          pageCount={data?.totalPages || 1}
          totalRows={data?.total}
          onPaginationChange={setPagination}
          globalFilter={search}
          onGlobalFilterChange={(value) => {
            setSearch(value);
            setPagination((current) => ({ ...current, pageIndex: 0 }));
          }}
          searchPlaceholder="Search by order #, customer, email or phone..."
        />
      </Card>
    </div>
  );
}
