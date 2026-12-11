'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  Card,
  FormInput,
  FormTextarea,
  MediaUpload,
} from '@/components/index';
import { useSelectedStore } from '@/contexts/store-context';
import { useCategories } from '@/hooks/useCategories';
import type { Billboard, CreateBillboardInput, UpdateBillboardInput } from '@repo/types';

const billboardSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Keep the title under 200 characters'),
  subtitle: z.string().optional().default(''),
  imageUrl: z.string().min(1, 'Image URL is required'),
  ctaText: z.string().optional().default(''),
  ctaLink: z.string().optional().default(''),
  isActive: z.boolean().default(true),
});

interface BillboardFormProps {
  billboard?: Billboard;
  onSubmit: (data: CreateBillboardInput | UpdateBillboardInput) => Promise<void>;
  isLoading?: boolean;
}

export function BillboardForm({ billboard, onSubmit, isLoading = false }: BillboardFormProps) {
  const { selectedStoreId } = useSelectedStore();
  const { data: categories } = useCategories(selectedStoreId || '');
  const [placements, setPlacements] = useState(
    billboard?.placements || { home: false, catalog: false, categoryIds: [] as string[] }
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    control,
    setValue,
  } = useForm<any>({
    resolver: zodResolver(billboardSchema),
    defaultValues: billboard
      ? {
          title: billboard.title,
          subtitle: billboard.subtitle,
          imageUrl: billboard.imageUrl,
          ctaText: billboard.ctaText,
          ctaLink: billboard.ctaLink,
          isActive: billboard.isActive,
        }
      : {
          isActive: true,
        },
  });

  const imageUrl = watch('imageUrl');

  const handleFormSubmit = async (data: any) => {
    // Empty strings intentionally clear previously saved copy and buttons.
    await onSubmit({ ...data, placements });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <Card className="p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4">Banner content</h3>
          <div className="space-y-4">
            <FormTextarea
              label="Title"
              placeholder="A welcome from your store"
              required
              error={errors.title?.message as string | undefined}
              {...register('title')}
            />

            <FormTextarea
              label="Subtitle (Optional)"
              placeholder="Discover the latest trends..."
              error={errors.subtitle?.message as string | undefined}
              {...register('subtitle')}
            />

            <FormInput
              label="Button label (optional)"
              placeholder="Shop Now"
              error={errors.ctaText?.message as string | undefined}
              {...register('ctaText')}
            />

            <FormInput
              label="Button link (optional)"
              placeholder="/men or /running-shoes"
              helperText="Use /products, a full store page path, or an https:// link. Store paths are added automatically."
              error={errors.ctaLink?.message as string | undefined}
              {...register('ctaLink')}
            />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Banner image</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Upload Image <span className="text-red-500">*</span>
            </label>
            <MediaUpload
              onMediaUploaded={(url) => setValue('imageUrl', url)}
              accept="image/*"
              maxSize={50}
            />
            <FormInput label="Image URL" placeholder="https://…" {...register('imageUrl')} />
            {imageUrl && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Preview</p>
                <div className="relative w-full h-48 bg-muted rounded-lg overflow-hidden">
                  <img
                    src={imageUrl}
                    alt="Billboard preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
            {errors.imageUrl && (
              <p className="text-sm text-red-500">
                {typeof errors.imageUrl?.message === 'string'
                  ? errors.imageUrl.message
                  : 'Image URL is required'}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Settings</h3>
        <div className="flex items-center">
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={field.value} onChange={field.onChange} />
                Show this banner on assigned pages
              </label>
            )}
          />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h3 className="text-lg font-semibold">Where should this banner appear?</h3>
        <p className="text-sm text-muted-foreground">
          Choose pages to connect this banner now. Use the storefront editor to arrange sections or
          hide a placement. Leaving everything unchecked keeps it in the library.
        </p>
        <div className="merchant-placement-options">
          <label>
            <input
              type="checkbox"
              checked={placements.home}
              onChange={(event) => setPlacements({ ...placements, home: event.target.checked })}
            />
            Homepage
          </label>
          <label>
            <input
              type="checkbox"
              checked={placements.catalog}
              onChange={(event) => setPlacements({ ...placements, catalog: event.target.checked })}
            />
            All products page
          </label>
          {categories?.data?.map((category: { _id: string; name: string }) => (
            <label key={category._id}>
              <input
                type="checkbox"
                checked={placements.categoryIds.includes(category._id)}
                onChange={(event) =>
                  setPlacements({
                    ...placements,
                    categoryIds: event.target.checked
                      ? [...placements.categoryIds, category._id]
                      : placements.categoryIds.filter((id) => id !== category._id),
                  })
                }
              />
              Category · {category.name}
            </label>
          ))}
        </div>
      </Card>
      <div className="flex gap-2 justify-end pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <span className="animate-spin mr-2">⏳</span>}
          {billboard ? 'Save banner' : 'Create banner'}
        </Button>
      </div>
    </form>
  );
}
