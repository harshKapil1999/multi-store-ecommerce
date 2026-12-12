"use client";

import { useState, useEffect, useMemo } from 'react';
import { Product, ProductVariant } from '@repo/types';
import { cn } from '@/lib/utils';

interface VariantSelectorProps {
  initialVariant?: ProductVariant | null;
  product: Product;
  variants: ProductVariant[];
  onVariantSelect: (variant: ProductVariant | null) => void;
}

export function VariantSelector({ product, variants, onVariantSelect, initialVariant }: VariantSelectorProps) {
  const activeVariants = useMemo(
    () => variants.filter((variant) => variant.isActive !== false),
    [variants]
  );

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(
    initialVariant?.attributes || {}
  );
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    initialVariant || null
  );

  // Initialize selected options
  useEffect(() => {
    if (activeVariants.length > 0 && Object.keys(selectedOptions).length === 0) {
      const firstVariant =
        activeVariants.find((v) => v.stock > 0) || activeVariants[0];
      if (firstVariant) {
        setSelectedOptions(firstVariant.attributes);
        setSelectedVariant(firstVariant);
        onVariantSelect(firstVariant);
      }
    }
  }, [activeVariants, onVariantSelect, selectedOptions]);

  const handleOptionSelect = (optionName: string, value: string) => {
    const newOptions = { ...selectedOptions, [optionName]: value };

    // 1. Try exact match for all selected options
    let matchingVariant = activeVariants.find((variant) =>
      Object.entries(newOptions).every(([name, val]) => variant.attributes[name] === val)
    );

    // 2. If exact combination does not exist, pick the best in-stock variant with this new option value
    if (!matchingVariant) {
      matchingVariant =
        activeVariants.find(
          (variant) => variant.attributes[optionName] === value && variant.stock > 0
        ) || activeVariants.find((variant) => variant.attributes[optionName] === value);
    }

    const nextOptions = matchingVariant ? { ...matchingVariant.attributes } : newOptions;
    setSelectedOptions(nextOptions);
    setSelectedVariant(matchingVariant || null);
    onVariantSelect(matchingVariant || null);
  };

  const isOptionAvailable = (optionName: string, optionValue: string): boolean => {
    const isColor = optionName.toLowerCase() === 'color' || optionName.toLowerCase() === 'colour';

    if (isColor) {
      return activeVariants.some(
        (v) => v.attributes[optionName] === optionValue && v.stock > 0
      );
    }

    const testOptions = { ...selectedOptions, [optionName]: optionValue };
    const exactInStock = activeVariants.some(
      (variant) =>
        Object.entries(testOptions).every(([name, val]) => variant.attributes[name] === val) &&
        variant.stock > 0
    );
    if (exactInStock) return true;

    // Allow switching even if current secondary option doesn't match as long as any active in-stock variant exists
    return activeVariants.some(
      (variant) => variant.attributes[optionName] === optionValue && variant.stock > 0
    );
  };

  const getColorImage = (optionName: string, value: string) => {
    const variant = activeVariants.find(
      (v) => v.attributes[optionName] === value && v.images && v.images.length > 0
    );
    return variant?.images?.[variant.featuredImageIndex || 0] || variant?.images?.[0] || product.featuredImage;
  };

  if (!product.variantOptions || product.variantOptions.length === 0) {
    return null;
  }

  const allOutOfStock = activeVariants.length === 0 || activeVariants.every((v) => v.stock <= 0);

  return (
    <div className="space-y-6">
      {allOutOfStock && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          All options are currently out of stock.
        </p>
      )}

      {product.variantOptions.map((option) => {
        const isColor = option.name.toLowerCase() === 'color' || option.name.toLowerCase() === 'colour';

        return (
          <div key={option.name}>
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="font-medium text-gray-900 dark:text-white capitalize">
                  Select {option.name}
                </span>
                {selectedOptions[option.name] && (
                  <span className="ml-2 text-sm text-gray-500">
                    {selectedOptions[option.name]}
                  </span>
                )}
              </div>
            </div>

            {isColor ? (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {option.values.map((value) => {
                  const isSelected = selectedOptions[option.name] === value;
                  const available = isOptionAvailable(option.name, value);
                  const image = getColorImage(option.name, value);

                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => available && handleOptionSelect(option.name, value)}
                      className={cn(
                        "relative aspect-square rounded-md overflow-hidden border-2 transition-all",
                        isSelected
                          ? "border-black dark:border-white opacity-100 ring-1 ring-black dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-black"
                          : "border-transparent hover:border-gray-300 dark:hover:border-zinc-700 opacity-90 hover:opacity-100",
                        !available && "opacity-50 grayscale cursor-not-allowed"
                      )}
                      disabled={!available}
                      title={`${value}${!available ? ' (Out of stock)' : ''}`}
                    >
                      <img
                        src={image}
                        alt={value}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {option.values.map((value) => {
                  const isSelected = selectedOptions[option.name] === value;
                  const available = isOptionAvailable(option.name, value);

                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => available && handleOptionSelect(option.name, value)}
                      disabled={!available}
                      className={cn(
                        "py-3 px-4 rounded-md border text-sm font-medium transition-all relative",
                        isSelected
                          ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                          : available
                          ? "border-gray-200 hover:border-black dark:border-zinc-700 dark:hover:border-white cursor-pointer"
                          : "border-gray-200 bg-gray-50 text-gray-400 dark:border-zinc-800 dark:bg-zinc-950 cursor-not-allowed line-through"
                      )}
                      title={!available ? 'Out of stock' : ''}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Show selected variant details */}
      {selectedVariant && (
        <div className="mt-6 p-4 bg-gray-50 dark:bg-zinc-900 rounded-lg border border-gray-200 dark:border-zinc-800">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Selected Variant</p>
              <p className="font-semibold text-gray-900 dark:text-white">{selectedVariant.name}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">SKU: {selectedVariant.sku}</p>
            </div>
            <div className="text-right">
              {selectedVariant.compareAtPrice && selectedVariant.compareAtPrice > selectedVariant.price && (
                 <p className="text-sm text-gray-500 line-through">₹{selectedVariant.compareAtPrice.toLocaleString('en-IN')}</p>
              )}
              <p className="text-lg font-bold text-gray-900 dark:text-white">₹{selectedVariant.price.toLocaleString('en-IN')}</p>
              <p className={cn(
                "text-sm font-medium mt-1",
                selectedVariant.stock > 0
                  ? "text-green-600 dark:text-green-400"
                  : "text-red-600 dark:text-red-400"
              )}>
                {selectedVariant.stock > 0 ? `${selectedVariant.stock} in stock` : 'Out of stock'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
