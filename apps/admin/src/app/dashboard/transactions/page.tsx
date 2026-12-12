'use client';

import { useMemo, useState } from 'react';
import { useSelectedStore } from '@/contexts/store-context';
import { useTransactions } from '@/hooks/useTransactions';
import { DataTable, Card, FormSelect } from '@/components/index';
import type { ColumnDef } from '@tanstack/react-table';
import type { Transaction } from '@repo/types';
import { CreditCard, IndianRupee, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const txStatusStyles: Record<string, string> = {
  captured: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  authorized: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
  created: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  refunded: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
};

export default function TransactionsPage() {
  const { selectedStoreId } = useSelectedStore();
  const [statusFilter, setStatusFilter] = useState('__all__');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 20 });
  const { data, isLoading, error, refetch } = useTransactions(
    selectedStoreId || undefined,
    pagination.pageIndex + 1,
    pagination.pageSize,
    {
      status: statusFilter !== '__all__' ? statusFilter : undefined,
      search: search.trim() || undefined,
    }
  );

  const transactions = (data?.data || []) as Transaction[];

  const columns = useMemo<ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: 'razorpayPaymentId',
        header: 'Payment / Razorpay ID',
        cell: ({ row }) => (
          <div>
            <span className="font-mono text-sm">
              {row.original.razorpayPaymentId || row.original.razorpayOrderId || '-'}
            </span>
            {row.original.razorpayPaymentId && row.original.razorpayOrderId && (
              <p className="font-mono text-[11px] text-muted-foreground">
                {row.original.razorpayOrderId}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'orderId',
        header: 'Order',
        cell: ({ row }) => (
          <Link
            href={`/dashboard/orders/${row.original.orderId}`}
            className="font-mono text-xs text-primary underline underline-offset-4 hover:opacity-80"
          >
            {row.original.orderId}
          </Link>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span
            className={`font-semibold whitespace-nowrap ${
              row.original.status === 'captured'
                ? 'text-green-600 dark:text-green-400'
                : row.original.status === 'failed'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-foreground'
            }`}
          >
            ₹{Number(row.original.amount).toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`capitalize inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              txStatusStyles[row.original.status] || txStatusStyles.created
            }`}
          >
            {row.original.status}
          </span>
        ),
      },
      {
        accessorKey: 'method',
        header: 'Method',
        cell: ({ row }) => (
          <span className="text-sm capitalize">{row.original.method || '-'}</span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Date',
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap">
            {new Date(row.original.createdAt).toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <Link href={`/dashboard/transactions/${row.original._id}`}>
            <Button variant="outline" size="sm">
              Review
            </Button>
          </Link>
        ),
      },
    ],
    []
  );

  if (!selectedStoreId) {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">Open your store setup to view payments.</p>
      </Card>
    );
  }

  const capturedTotal = transactions
    .filter((t) => t.status === 'captured')
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const refundedTotal = transactions
    .filter((t) => t.status === 'refunded')
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const failedCount = transactions.filter((t) => t.status === 'failed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
          <p className="text-muted-foreground">Track all online payments and refunds</p>
        </div>
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {data?.total || 0} transaction(s)
          </span>
        </div>
      </div>

      {error && (
        <Card className="p-4 border-destructive/40 bg-destructive/5 flex items-center justify-between gap-4" role="alert">
          <p className="text-sm text-destructive">Unable to load transactions. Please try again.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
              <IndianRupee className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Captured on this page</p>
              <p className="text-2xl font-bold">₹{capturedTotal.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <IndianRupee className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Refunded on this page</p>
              <p className="text-2xl font-bold">₹{refundedTotal.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
              <CreditCard className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Failed on this page</p>
              <p className="text-2xl font-bold">{failedCount}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6 space-y-4">
        <div className="w-full sm:w-56">
          <FormSelect
            placeholder="All Statuses"
            options={[
              { value: '__all__', label: 'All Statuses' },
              { value: 'captured', label: 'Captured' },
              { value: 'authorized', label: 'Authorized' },
              { value: 'created', label: 'Created' },
              { value: 'failed', label: 'Failed' },
              { value: 'refunded', label: 'Refunded' },
            ]}
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPagination((current) => ({ ...current, pageIndex: 0 }));
            }}
          />
        </div>

        <DataTable<Transaction>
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
          searchPlaceholder="Search by payment ID, order ID or email..."
          columns={columns}
          data={transactions}
          isLoading={isLoading}
        />
      </Card>
    </div>
  );
}
