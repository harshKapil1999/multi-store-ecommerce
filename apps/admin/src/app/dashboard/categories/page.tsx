'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useSelectedStore } from '@/contexts/store-context';
import {
  useCategories,
  useDeleteCategory,
} from '@/hooks/useCategories';
import {
  DataTable,
  Button,
  Card,
} from '@/components/index';
import type { ColumnDef } from '@tanstack/react-table';
import type { Category } from '@repo/types';
import { Plus, Edit, Trash2, Star, ExternalLink, FolderTree, RotateCcw } from 'lucide-react';

const FRONTEND_URL = (process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000').replace(
  /\/$/,
  ''
);

export function CategoriesPage() {
  const router = useRouter();
  const { store: currentStore, selectedStoreId } = useSelectedStore();

  const { data, isLoading, error, refetch } = useCategories(selectedStoreId || '');
  const deleteMutation = useDeleteCategory(selectedStoreId || '');

  const categories = useMemo(() => (data?.data || []) as Category[], [data?.data]);
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name])),
    [categories]
  );

  const storeSlug = currentStore?.slug;
  const columns = useMemo<ColumnDef<Category>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            {row.original.imageUrl && (
              <img
                src={row.original.imageUrl}
                alt={row.original.name}
                loading="lazy"
                className="h-9 w-9 rounded object-cover shrink-0 bg-muted"
              />
            )}
            <div>
              <div className="flex items-center gap-2">
                {row.original.parentId && (
                  <span className="text-muted-foreground">↳</span>
                )}
                <p className="font-medium">{row.original.name}</p>
              </div>
              <p className="text-xs text-muted-foreground">/{row.original.slug}</p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'parentId',
        header: 'Parent Category',
        cell: ({ row }) => (
          <div>
            {row.original.parentId ? (
              <span className="text-sm flex items-center gap-1">
                <FolderTree className="h-3 w-3" />
                {categoryMap.get(row.original.parentId) || 'Unknown'}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">— (Top Level)</span>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'isFeatured',
        header: 'Featured',
        cell: ({ row }) => (
          <div>
            {row.original.isFeatured && (
              <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                <Star className="h-4 w-4 fill-current" />
                <span className="text-sm">Featured</span>
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <span
            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
              row.original.isActive
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
            }`}
          >
            {row.original.isActive ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`View ${row.original.name} on storefront`}
              onClick={() => {
                if (storeSlug) {
                  const categoryUrl = `${FRONTEND_URL}/${storeSlug}/category/${row.original.slug}`;
                  window.open(categoryUrl, '_blank', 'noopener,noreferrer');
                }
              }}
              title="View on storefront"
              disabled={!storeSlug}
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit ${row.original.name}`}
              title="Edit collection"
              onClick={() => router.push(`/dashboard/categories/${row.original._id}/edit`)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Delete ${row.original.name}`}
              title="Delete collection"
              onClick={() => {
                if (
                  window.confirm(
                    `Are you sure you want to delete "${row.original.name}"?`
                  )
                ) {
                  deleteMutation.mutate(row.original._id);
                }
              }}
              disabled={deleteMutation.isPending}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ),
      },
    ],
    [categoryMap, storeSlug, deleteMutation, router]
  );

  if (!selectedStoreId) {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">Open your store setup to manage collections.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Collections</h1>
          <p className="text-muted-foreground">
            Manage product categories. Use &ldquo;Parent Category&rdquo; to create subcategories.
          </p>
        </div>
        <Button onClick={() => router.push('/dashboard/categories/new')}>
          <Plus className="mr-2 h-4 w-4" />
          New Collection
        </Button>
      </div>

      {/* Info Card about Category Hierarchy */}
      <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>Tip:</strong> Categories without a parent are &ldquo;Top Level&rdquo; categories shown in the main navigation.
          To create a subcategory, select its parent when creating/editing.
        </p>
      </Card>

      {error && (
        <Card className="p-4 border-destructive/40 bg-destructive/5 flex items-center justify-between gap-4" role="alert">
          <p className="text-sm text-destructive">Couldn&apos;t load collections. Please try again.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      )}

      <Card className="p-6">
        <DataTable<Category>
          columns={columns}
          data={categories}
          isLoading={isLoading}
          searchPlaceholder="Filter collections..."
        />
      </Card>
    </div>
  );
}

export default CategoriesPage;
