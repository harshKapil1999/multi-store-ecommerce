"use client";

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { Media } from '@repo/types';

interface ImageGalleryProps {
  featuredImage: string;
  productName: string;
  mediaGallery: Media[];
}

export function ImageGallery({ featuredImage, mediaGallery, productName }: ImageGalleryProps) {
  const images = useMemo(() => {
    const allImages = [
      ...(featuredImage ? [{ url: featuredImage, type: 'image' as const }] : []),
      ...(mediaGallery || []).filter((item) => Boolean(item?.url)),
    ];
    return allImages.filter(
      (img, index, self) => index === self.findIndex((t) => t.url === img.url)
    );
  }, [featuredImage, mediaGallery]);

  const [activeImage, setActiveImage] = useState(images[0]);

  useEffect(() => {
    setActiveImage(images[0]);
  }, [images]);

  const currentImage = activeImage && images.some((item) => item.url === activeImage.url)
    ? activeImage
    : images[0];

  return (
    <div className="flex flex-col-reverse md:flex-row gap-4 relative md:sticky md:top-24">
      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex md:flex-col gap-4 overflow-x-auto md:overflow-y-auto md:w-20 md:h-[600px] scrollbar-hide">
          {images.map((img, idx) => (
            <button
              type="button"
              aria-label={`View ${productName} image ${idx + 1}`}
              key={img.url}
              onClick={() => setActiveImage(img)}
              onMouseEnter={() => setActiveImage(img)}
              className={`flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-md overflow-hidden border-2 transition-all ${
                currentImage?.url === img.url
                  ? 'border-black dark:border-white'
                  : 'border-transparent hover:border-gray-200'
              }`}
            >
              {img.type === 'video' ? (
                <video preload="none" src={img.url} className="w-full h-full object-cover" muted />
              ) : (
                <Image
                  width={80}
                  height={80}
                  sizes="80px"
                  src={img.url}
                  alt={`${productName} thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Main Image */}
      <div className="flex-1 aspect-[3/4] md:aspect-auto md:h-[600px] bg-gray-100 dark:bg-zinc-900 rounded-lg overflow-hidden relative group">
        {!currentImage ? (
          <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">
            No product image available
          </div>
        ) : currentImage.type === 'video' ? (
          <video
            src={currentImage.url}
            controls
            autoPlay
            muted
            loop
            className="w-full h-full object-contain"
          />
        ) : (
          <Image
            fill
            sizes="(max-width: 767px) 100vw, 50vw"
            fetchPriority="high"
            loading="eager"
            src={currentImage.url}
            alt={productName}
            className="w-full h-full object-cover object-center"
          />
        )}
      </div>
    </div>
  );
}
