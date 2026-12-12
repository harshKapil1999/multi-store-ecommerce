"use client";

import { useState } from 'react';
import { Product, ProductVariant } from '@repo/types';
import { ImageGallery } from './ImageGallery';
import { ProductInfo } from './ProductInfo';

interface ProductViewProps {
  product: Product;
  variants: ProductVariant[];
  categoryName: string;
  initialPackSize?: string;
}

export function ProductView({ product, variants, categoryName, initialPackSize }: ProductViewProps) {
  const activeVariants = variants.filter((variant) => variant.isActive !== false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    () =>
      activeVariants.find((v) => v.attributes['Pack weight'] === initialPackSize) ||
      activeVariants.find((v) => v.stock > 0) ||
      activeVariants[0] ||
      null
  );

  // Determine active images: Variant images -> Product featured + gallery
  const sortedProductMedia = [...(product.mediaGallery || [])].sort((a, b) => a.order - b.order);
  const activeFeaturedImage =
    selectedVariant && selectedVariant.images && selectedVariant.images.length > 0
      ? selectedVariant.images[selectedVariant.featuredImageIndex || 0] || selectedVariant.images[0]
      : product.featuredImage;

  const activeMediaGallery =
    selectedVariant && selectedVariant.images && selectedVariant.images.length > 0
      ? (selectedVariant.images.map((url) => ({ url, type: 'image' })) as any)
      : sortedProductMedia;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
      <ImageGallery
        productName={product.name}
        featuredImage={activeFeaturedImage}
        mediaGallery={activeMediaGallery}
      />
      <ProductInfo
        product={product}
        variants={activeVariants}
        categoryName={categoryName}
        selectedVariant={selectedVariant}
        onVariantSelect={setSelectedVariant}
      />
    </div>
  );
}
