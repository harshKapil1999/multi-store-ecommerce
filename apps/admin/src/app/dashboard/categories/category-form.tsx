'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import {
  Button,
  Card,
  FormInput,
  FormTextarea,
  FormCheckbox,
  FormSelect,
  MediaUpload,
} from '@/components/index';
import type { Category, CreateCategoryInput, UpdateCategoryInput } from '@repo/types';
import { useCategories } from '@/hooks/useCategories';

const categorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required'),
  description: z.string().optional().default(''),
  imageUrl: z.string().optional().default(''),
  parentId: z.string().optional(),
  billboards: z.array(z.string()).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

interface CategoryFormProps {
  storeId: string;
  category?: Category;
  onSubmit: (data: CreateCategoryInput | UpdateCategoryInput) => Promise<void>;
  isLoading?: boolean;
}

export function CategoryForm({
  storeId,
  category,
  onSubmit,
  isLoading = false,
}: CategoryFormProps) {
  const { data: categoriesData } = useCategories(storeId);

  // Get parent categories (only root categories, or all except current one if editing)
  const allCategories = Array.isArray(categoriesData?.data?.data)
    ? categoriesData.data.data
    : Array.isArray(categoriesData?.data)
      ? categoriesData.data
      : [];

  // Exclude current category and all of its descendants to prevent circular parent trees
  const parentOptions = useMemo(() => {
    const excluded = new Set<string>();
    if (category) {
      excluded.add(category._id);
      let added = true;
      while (added) {
        added = false;
        for (const cat of allCategories as Category[]) {
          if (cat.parentId && excluded.has(cat.parentId) && !excluded.has(cat._id)) {
            excluded.add(cat._id);
            added = true;
          }
        }
      }
    }

    return allCategories
      .filter((cat: Category) => !excluded.has(cat._id))
      .map((cat: Category) => ({
        value: cat._id,
        label: cat.parentId ? `↳ ${cat.name}` : cat.name,
      }));
  }, [allCategories, category]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    control,
    setValue,
  } = useForm<any>({
    resolver: zodResolver(categorySchema),
    defaultValues: category
      ? {
          name: category.name,
          slug: category.slug,
          description: category.description,
          imageUrl: category.imageUrl,
          parentId: category.parentId || '',
          billboards:
            category.billboards?.map((b: any) => (typeof b === 'string' ? b : b._id)) || [],
          isFeatured: category.isFeatured,
          isActive: category.isActive,
        }
      : {
          isFeatured: false,
          isActive: true,
          parentId: '',
          billboards: [],
        },
  });

  const imageUrl = watch('imageUrl');
  const nameValue = watch('name');

  // Auto-generate slug from name
  useEffect(() => {
    if (!category && nameValue) {
      const slug = nameValue
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      setValue('slug', slug);
    }
  }, [nameValue, category, setValue]);

  const handleFormSubmit = async (data: any) => {
    // Preserve empty strings when editing so existing optional fields / parentId can be cleared
    const cleanedData = {
      ...data,
      imageUrl: category ? (data.imageUrl ?? '') : (data.imageUrl || undefined),
      description: category ? (data.description ?? '') : (data.description || undefined),
      parentId: category ? (data.parentId || '') : (data.parentId || undefined),
    };
    const { billboards: _banners, ...details } = cleanedData;
    await onSubmit(details);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <Card className="p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
          <div className="space-y-4">
            <FormInput
              label="Category Name"
              placeholder="Featured Collection"
              required
              error={errors.name?.message as string | undefined}
              {...register('name')}
            />

            <FormInput
              label="Slug"
              placeholder="featured-collection"
              helperText="URL-friendly identifier"
              required
              error={errors.slug?.message as string | undefined}
              {...register('slug')}
            />

            <FormTextarea
              label="Description (Optional)"
              placeholder="Describe this category..."
              error={errors.description?.message as string | undefined}
              {...register('description')}
            />

            {/* Parent Category for Subcategory Support */}
            <FormSelect
              label="Parent Category (Optional)"
              options={[{ value: 'none', label: '— No Parent (Top Level) —' }, ...parentOptions]}
              value={watch('parentId') || 'none'}
              onValueChange={(value) => setValue('parentId', value === 'none' ? '' : value)}
              error={errors.parentId?.message as string | undefined}
            />
            <p className="text-xs text-muted-foreground -mt-2">
              Select a parent to make this a subcategory
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Category Image</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Upload Image (Optional)</label>
            <MediaUpload
              onMediaUploaded={(url) => setValue('imageUrl', url)}
              accept="image/*"
              maxSize={50}
            />
            {imageUrl && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Preview</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setValue('imageUrl', '')}
                  >
                    Remove image
                  </Button>
                </div>
                <div className="relative w-full h-48 bg-muted rounded-lg overflow-hidden">
                  <img
                    src={imageUrl}
                    alt="Category preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {category && (
        <Card className="p-6 space-y-3">
          <h3 className="text-lg font-semibold">Category page layout</h3>
          <p className="text-sm text-muted-foreground">
            Choose banners, add sections, show or hide the heading, and customize catalog filters in
            the page editor.
          </p>
          <Link className="merchant-secondary" href={`/dashboard/storefront?page=${category._id}`}>
            Customize this category page →
          </Link>
        </Card>
      )}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Settings</h3>
        <div className="space-y-3">
          <Controller
            name="isFeatured"
            control={control}
            render={({ field }) => (
              <FormCheckbox
                label="Feature this category on home page"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <FormCheckbox label="Active" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </div>
      </Card>

      <div className="flex gap-2 justify-end pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {category ? 'Update Category' : 'Create Category'}
        </Button>
      </div>
    </form>
  );
}
