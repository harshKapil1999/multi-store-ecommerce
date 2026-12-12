"use client";

import { toast } from 'sonner';
import { Product, ProductVariant } from '@repo/types';
import { useCart } from '@/lib/cart-store';
import { Button } from '../ui/Button';
import { cn } from '@/lib/utils';
import { ShoppingBag } from 'lucide-react';

interface AddToBagButtonProps {
  product: Product;
  selectedVariant?: ProductVariant | null;
  disabled?: boolean;
  className?: string;
}

export function AddToBagButton({
  product,
  selectedVariant,
  disabled,
  className,
}: AddToBagButtonProps) {
  const addItem = useCart((state) => state.addItem);

  const handleAdd = () => {
    if (product.hasVariants && !selectedVariant) {
      toast.error('Please select available options first.');
      return;
    }

    const existing = useCart
      .getState()
      .items.find(
        (item) =>
          item.storeId === product.storeId &&
          item.productId === product._id &&
          item.variantId === selectedVariant?._id
      );
    if (existing && existing.quantity >= Math.min(20, selectedVariant?.stock ?? product.stock)) {
      toast.error('You have reached the available quantity.');
      return;
    }
    addItem(product, selectedVariant || undefined);
    toast.success(`${product.name} added to your bag`);
  };

  const isOutOfStock = product.hasVariants
    ? selectedVariant
      ? selectedVariant.stock <= 0
      : false
    : product.stock <= 0;

  return (
    <Button
      type="button"
      onClick={handleAdd}
      disabled={disabled || (product.hasVariants && !selectedVariant) || isOutOfStock}
      className={cn(
        'w-full py-6 rounded-full font-bold flex items-center justify-center gap-2',
        className
      )}
    >
      {isOutOfStock ? (
        'Out of Stock'
      ) : product.hasVariants && !selectedVariant ? (
        'Select Options'
      ) : (
        <>
          Add to Bag
          <ShoppingBag size={20} />
        </>
      )}
    </Button>
  );
}
