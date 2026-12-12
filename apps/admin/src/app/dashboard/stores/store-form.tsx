'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Button,
  Card,
  FormInput,
  FormTextarea,
  MediaUpload,
  FormCheckbox,
} from '@/components/index';
import type { CreateStoreRequest, UpdateStoreRequest, Store } from '@repo/types';
import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { Loader2, Plus, X } from 'lucide-react';

const storeSchema = z.object({
  name: z.string().min(1, 'Store name is required'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  domain: z.string().optional(),
  description: z.string().optional(),
  logo: z.string().optional(),
  commerce: z.object({
    businessName: z.string().min(1, 'Legal business name is required'),
    supportEmail: z.string().email('Enter a valid support email'),
    supportPhone: z.string().optional(),
    grievanceName: z.string().optional(),
    grievanceEmail: z
      .string()
      .email('Enter a valid grievance email')
      .or(z.literal(''))
      .optional(),
    gstin: z.string().optional(),
    businessAddress: z.string().min(1, 'Business address is required'),
    shippingFee: z.coerce.number().min(0, 'Shipping fee cannot be negative'),
    freeShippingThreshold: z.coerce.number().min(0, 'Threshold cannot be negative'),
    codEnabled: z.boolean(),
    onlinePaymentsEnabled: z.boolean().optional(),
    processingDays: z.coerce.number().int().min(0, 'Must be 0 or more'),
    deliveryMinDays: z.coerce.number().int().min(1, 'Must be at least 1'),
    deliveryMaxDays: z.coerce.number().int().min(1, 'Must be at least 1'),
    returnDays: z.coerce.number().int().min(1, 'Must be at least 1'),
    refundDays: z.coerce.number().int().min(1, 'Must be at least 1'),
  }),
  seo: z
    .object({
      title: z.string().max(70, 'SEO title cannot exceed 70 characters').optional(),
      description: z.string().max(180, 'SEO description cannot exceed 180 characters').optional(),
      image: z.string().url('Enter a valid image URL').or(z.literal('')).optional(),
    })
    .optional(),
  topBar: z
    .object({
      isVisible: z.boolean().default(true),
      text: z.string().optional().default(''),
      logo: z.string().optional().default(''),
      message: z.string().optional().default(''),
      backgroundColor: z.string().optional().default('#F5F5F5'),
      links: z
        .array(
          z.object({
            label: z.string(),
            href: z.string(),
          })
        )
        .optional()
        .default([]),
    })
    .optional(),
});

type StoreFormData = z.infer<typeof storeSchema>;

interface StoreFormProps {
  store?: Store;
  onSubmit: (data: CreateStoreRequest | UpdateStoreRequest) => Promise<void>;
  isLoading?: boolean;
}

export function StoreForm({ store, onSubmit, isLoading = false }: StoreFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    control,
  } = useForm<any>({
    resolver: zodResolver(storeSchema),
    defaultValues: store
      ? {
          commerce: { ...DEFAULT_COMMERCE_SETTINGS, ...store.commerce },
          seo: store.seo || {},
          name: store.name,
          slug: store.slug,
          domain: store.domain || '',
          description: store.description || '',
          logo: store.logo || '',
          topBar: store.topBar || {
            isVisible: true,
            text: '',
            message: '',
            backgroundColor: '#F5F5F5',
            links: [],
          },
        }
      : {
          commerce: DEFAULT_COMMERCE_SETTINGS,
          seo: {},
          name: '',
          slug: '',
          domain: '',
          description: '',
          logo: '',
          topBar: {
            isVisible: true,
            text: '',
            message: '',
            backgroundColor: '#F5F5F5',
            links: [],
          },
        },
  });

  const nameValue = watch('name');

  // Auto-generate slug from name
  useEffect(() => {
    if (!store && nameValue) {
      const slug = nameValue
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      setValue('slug', slug);
    }
  }, [nameValue, store, setValue]);

  const handleFormSubmit = async (data: StoreFormData) => {
    // Preserve empty values so existing optional fields can be cleared.
    const cleanedData = {
      ...data,
      domain: data.domain || '',
      description: data.description || '',
      logo: data.logo || '',
    };
    await onSubmit(cleanedData as CreateStoreRequest | UpdateStoreRequest);
  };

  const handleFormInvalid = (fieldErrors: any) => {
    const collectFirstError = (obj: any): string | undefined => {
      if (!obj || typeof obj !== 'object') return undefined;
      if (typeof obj.message === 'string') return obj.message;
      for (const value of Object.values(obj)) {
        const nested = collectFirstError(value);
        if (nested) return nested;
      }
      return undefined;
    };
    toast.error(collectFirstError(fieldErrors) || 'Please review the highlighted store fields.');
  };

  const commerceErrors = (errors.commerce || {}) as Record<string, { message?: string } | undefined>;
  const seoErrors = (errors.seo || {}) as Record<string, { message?: string } | undefined>;

  return (
    <form onSubmit={handleSubmit(handleFormSubmit, handleFormInvalid)} className="space-y-6">
      <Card className="p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4">Store Information</h3>
          <div className="space-y-4">
            <FormInput
              label="Store Name"
              placeholder="Acme Goods"
              required
              error={errors.name?.message as string}
              {...register('name')}
            />

            <FormInput
              label="Slug"
              placeholder="acme-goods"
              helperText="URL-friendly identifier (lowercase alphanumeric with hyphens)"
              required
              error={errors.slug?.message as string}
              {...register('slug')}
            />

            <FormInput
              label="Domain (Optional)"
              placeholder="brand.example.com"
              helperText="Optional custom domain for this individual storefront. The platform domain is configured during deployment."
              error={errors.domain?.message as string}
              {...register('domain')}
            />

            <FormTextarea
              label="Description (Optional)"
              placeholder="Tell us about your store..."
              error={errors.description?.message as string}
              {...register('description')}
            />
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-5">
        <h3 id="commerce" className="text-lg font-semibold">
          Business, shipping & returns
        </h3>
        <p className="text-sm text-muted-foreground">
          These details appear on your contact and policy pages. Shipping fees are also used at
          checkout. Review them before accepting orders.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <FormInput
            label="Legal business name"
            required
            error={commerceErrors.businessName?.message}
            {...register('commerce.businessName')}
          />
          <Controller
            name="commerce.supportEmail"
            control={control}
            render={({ field }) => (
              <FormInput
                label="Support email"
                type="email"
                required
                autoComplete="off"
                {...field}
                value={field.value || ''}
                error={commerceErrors.supportEmail?.message}
              />
            )}
          />
          <FormInput
            label="Support phone (optional)"
            error={commerceErrors.supportPhone?.message}
            {...register('commerce.supportPhone')}
          />
          <FormInput
            label="Grievance officer name"
            error={commerceErrors.grievanceName?.message}
            {...register('commerce.grievanceName')}
          />
          <FormInput
            label="Grievance contact email"
            type="email"
            error={commerceErrors.grievanceEmail?.message}
            {...register('commerce.grievanceEmail')}
          />
          <FormInput
            label="GSTIN (if registered)"
            error={commerceErrors.gstin?.message}
            {...register('commerce.gstin')}
          />
          <FormInput
            label="Business / correspondence address"
            required
            error={commerceErrors.businessAddress?.message}
            {...register('commerce.businessAddress')}
          />
          {(
            [
              ['shippingFee', 'Shipping fee (₹)'],
              ['freeShippingThreshold', 'Free shipping from (₹)'],
              ['processingDays', 'Dispatch within (business days)'],
              ['deliveryMinDays', 'Delivery minimum (business days)'],
              ['deliveryMaxDays', 'Delivery maximum (business days)'],
              ['returnDays', 'Return request window (days)'],
              ['refundDays', 'Refund processing maximum (business days)'],
            ] as const
          ).map(([field, label]) => (
            <FormInput
              key={field}
              label={label}
              type="number"
              min={0}
              error={commerceErrors[field]?.message}
              {...register(`commerce.${field}`, { valueAsNumber: true })}
            />
          ))}
        </div>
        <Controller
          name="commerce.onlinePaymentsEnabled"
          control={control}
          render={({ field }) => (
            <FormCheckbox
              label="Offer online payments through Razorpay"
              checked={field.value !== false}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Controller
          name="commerce.codEnabled"
          control={control}
          render={({ field }) => (
            <FormCheckbox
              label="Offer cash on delivery"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </Card>
      <Card className="p-6 space-y-4">
        <h3 className="text-lg font-semibold">Search engine appearance</h3>
        <FormInput
          label="SEO title (up to 70 characters)"
          maxLength={70}
          error={seoErrors.title?.message}
          {...register('seo.title')}
        />
        <FormTextarea
          label="SEO description (up to 180 characters)"
          maxLength={180}
          error={seoErrors.description?.message}
          {...register('seo.description')}
        />
        <FormInput
          label="Social sharing image URL (optional)"
          type="url"
          error={seoErrors.image?.message}
          {...register('seo.image')}
        />
      </Card>
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Store Logo</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Upload Logo (Optional)</label>
            <MediaUpload
              onMediaUploaded={(url) => setValue('logo', url)}
              accept="image/*"
              maxSize={5}
            />
            {watch('logo') && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Preview</p>
                <div className="relative w-32 h-32 bg-muted rounded-lg overflow-hidden">
                  <img
                    src={watch('logo')}
                    alt="Store logo preview"
                    className="w-full h-full object-contain p-2"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold">Announcement Bar</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Shown above the storefront navigation. Use it for a short promotion or support link.
            </p>
          </div>
          <Controller
            name="topBar.isVisible"
            control={control}
            render={({ field }) => (
              <FormCheckbox
                label="Visible"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>

        {watch('topBar')?.isVisible && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label="Left Side Text (Optional)"
                placeholder="Brand label"
                {...register('topBar.text')}
              />
              <FormInput
                label="Background Color"
                type="color"
                {...register('topBar.backgroundColor')}
              />
            </div>

            <FormInput
              label="Promotion Message"
              placeholder="Free Delivery on orders above ₹2,500"
              {...register('topBar.message')}
            />

            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Utility Links</h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const currentLinks = watch('topBar.links') || [];
                    setValue('topBar.links', [...currentLinks, { label: '', href: '' }]);
                  }}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Link
                </Button>
              </div>

              <div className="space-y-3">
                {(watch('topBar.links') || []).map((link: any, index: number) => (
                  <div key={index} className="flex items-end gap-3">
                    <div className="flex-1">
                      <FormInput
                        label="Label"
                        placeholder="Help"
                        {...register(`topBar.links.${index}.label`)}
                      />
                    </div>
                    <div className="flex-1">
                      <FormInput
                        label="URL"
                        placeholder="/help"
                        {...register(`topBar.links.${index}.href`)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-500 mb-1"
                      onClick={() => {
                        const current = [...(watch('topBar.links') || [])];
                        current.splice(index, 1);
                        setValue('topBar.links', current);
                      }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      {store && (
        <Card className="p-6 space-y-3">
          <h3 className="text-lg font-semibold">Page sections & banners</h3>
          <p className="text-sm text-muted-foreground">
            Manage the homepage, product listing and category layouts in one place.
          </p>
          <Link className="merchant-secondary" href="/dashboard/storefront">
            Open storefront editor →
          </Link>
        </Card>
      )}

      <div className="flex gap-2 justify-end pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {store ? 'Update Store' : 'Create Store'}
        </Button>
      </div>
    </form>
  );
}
