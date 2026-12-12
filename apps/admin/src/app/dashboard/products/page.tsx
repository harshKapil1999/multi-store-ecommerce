'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelectedStore } from '@/contexts/store-context';
import {
  useProducts,
  useDeleteProduct,
  useUpdateStock,
} from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import {
  DataTable,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Card,
  FormInput,
  FormSelect,
} from '@/components/index';
import type { ColumnDef } from '@tanstack/react-table';
import type { Product, ProductFilters } from '@repo/types';
import { Plus, Edit, Trash2, ExternalLink, Boxes, Layers, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

const FRONTEND_URL = (process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000').replace(
  /\/$/,
  ''
);

export function ProductsPage() {
  const router = useRouter();
  const { store, selectedStoreId } = useSelectedStore();
  const [isStockOpen, setIsStockOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newStock, setNewStock] = useState('0');
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState<Partial<ProductFilters>>({
    limit: 20,
    page: 1,
  });

  // Debounce product search so typing does not fire a request on every keystroke
  useEffect(() => {
    const handle = window.setTimeout(() => {
      setFilters((current) =>
        (current.search || '') === searchInput.trim()
          ? current
          : { ...current, search: searchInput.trim() || undefined, page: 1 }
      );
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const { data, isLoading, error, refetch } = useProducts(selectedStoreId || '', filters);
  const { data: categoriesData } = useCategories(selectedStoreId || '');
  const deleteMutation = useDeleteProduct(selectedStoreId || '');
  const updateStockMutation = useUpdateStock(selectedStoreId || '', selectedProduct?._id || '');

  const products = (data?.data || []) as Product[];
  const categories = useMemo(() => {
    const categoriesList = Array.isArray(categoriesData?.data?.data)
      ? categoriesData.data.data
      : Array.isArray(categoriesData?.data)
        ? categoriesData.data
        : [];
    return [
      { value: '__all__', label: 'All Categories' },
      ...categoriesList.map((cat: any) => ({
        value: cat._id,
        label: cat.name,
      })),
    ];
  }, [categoriesData]);

  const storeSlug = store?.slug;
  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Product',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            {row.original.featuredImage && (
              <img
                src={row.original.featuredImage}
                alt={row.original.name}
                loading="lazy"
                className="h-9 w-9 rounded object-cover shrink-0 bg-muted"
              />
            )}
            <div className="min-w-0">
              <p className="font-medium truncate max-w-[240px]">{row.original.name}</p>
              <p className="text-xs text-muted-foreground truncate max-w-[240px]">
                /{row.original.slug}
              </p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'sellingPrice',
        header: 'Price',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">₹{Number(row.original.sellingPrice).toLocaleString('en-IN')}</p>
            {row.original.mrp > row.original.sellingPrice && (
              <p className="text-xs text-muted-foreground line-through">
                ₹{Number(row.original.mrp).toLocaleString('en-IN')}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'stock',
        header: 'Stock',
        cell: ({ row }) => (
          <span
            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
              row.original.stock > 0
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }`}
          >
            {row.original.stock}
          </span>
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
            {storeSlug && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`View ${row.original.name} on storefront`}
                title="View on storefront"
                onClick={() => {
                  const productUrl = `${FRONTEND_URL}/${storeSlug}/product/${row.original.slug}`;
                  window.open(productUrl, '_blank', 'noopener,noreferrer');
                }}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Update stock for ${row.original.name}`}
              title="Update stock"
              onClick={() => {
                setSelectedProduct(row.original);
                setNewStock(String(row.original.stock));
                setIsStockOpen(true);
              }}
            >
              <Boxes className="h-4 w-4" />
            </Button>
            {row.original.hasVariants && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Manage variants for ${row.original.name}`}
                title="Manage variants"
                onClick={() => router.push(`/dashboard/products/${row.original._id}/variants`)}
              >
                <Layers className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit ${row.original.name}`}
              title="Edit product"
              onClick={() => router.push(`/dashboard/products/${row.original._id}/edit`)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Delete ${row.original.name}`}
              title="Delete product"
              onClick={() => {
                if (
                  window.confirm(
                    `Are you sure you want to delete "${row.original.name}"? This also deletes its variants.`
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
    [deleteMutation, router, storeSlug]
  );

  if (!selectedStoreId) {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">Open your store setup to manage products.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground">Manage your product catalog</p>
        </div>
        <Button onClick={() => router.push('/dashboard/products/new')}>
          <Plus className="mr-2 h-4 w-4" />
          New Product
        </Button>
      </div>

      <Card className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormInput
            placeholder="Search products..."
            aria-label="Search products"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <FormSelect
            placeholder="All Categories"
            options={categories}
            value={filters.category || '__all__'}
            onValueChange={(value) =>
              setFilters((current) => ({
                ...current,
                category: value === '__all__' ? undefined : value,
                page: 1,
              }))
            }
          />
        </div>
      </Card>

      {error && (
        <Card className="p-4 border-destructive/40 bg-destructive/5 flex items-center justify-between gap-4" role="alert">
          <p className="text-sm text-destructive">Couldn&apos;t load products. Please try again.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </Card>
      )}

      <Card className="p-6">
        <DataTable<Product>
          columns={columns}
          data={products}
          isLoading={isLoading}
          pageIndex={(filters.page || 1) - 1}
          pageSize={filters.limit || 20}
          pageCount={data?.totalPages || 1}
          totalRows={data?.total}
          onPaginationChange={(pagination) => {
            setFilters((current) => ({
              ...current,
              page: pagination.pageIndex + 1,
              limit: pagination.pageSize,
            }));
          }}
        />
      </Card>

      {/* Update Stock Dialog */}
      {selectedProduct && (
        <Dialog open={isStockOpen} onOpenChange={setIsStockOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Stock: {selectedProduct.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">
                  Current Stock: {selectedProduct.stock}
                </p>
                <FormInput
                  type="number"
                  min={0}
                  step={1}
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  placeholder="New stock quantity"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsStockOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    const parsed = Number(newStock);
                    if (!Number.isInteger(parsed) || parsed < 0) {
                      toast.error('Enter a whole number of 0 or more.');
                      return;
                    }
                    updateStockMutation.mutate(
                      { stock: parsed },
                      {
                        onSuccess: () => setIsStockOpen(false),
                      }
                    );
                  }}
                  disabled={updateStockMutation.isPending}
                >
                  Update Stock
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export default ProductsPage;
