'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Button,
  Card,
  FormInput,
  FormTextarea,
  MediaUpload,
  BillboardSelect,
  FormCheckbox,
} from '@/components/index';
import { Checkbox } from '@/components/ui/checkbox';
import type { CreateStoreRequest, UpdateStoreRequest, Store, HomeSectionConfig } from '@repo/types';
import { DEFAULT_HOME_SECTIONS, DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { useProducts } from '@/hooks/useProducts';

const normalizeHomeSections = (sections?: HomeSectionConfig[]) =>
  [...(sections === undefined ? DEFAULT_HOME_SECTIONS : sections)].sort(
    (a, b) => a.order - b.order
  );

const storeSchema = z.object({
  name: z.string().min(1, 'Store name is required'),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  domain: z.string().optional(),
  description: z.string().optional(),
  logo: z.string().optional(),
  homeBillboards: z.array(z.string()).optional(),
  commerce: z.object({
    businessName: z.string().min(1),
    supportEmail: z.string().email(),
    supportPhone: z.string().optional(),
    grievanceName: z.string().optional(),
    grievanceEmail: z.string().optional(),
    gstin: z.string().optional(),
    businessAddress: z.string().min(1),
    shippingFee: z.number().min(0),
    freeShippingThreshold: z.number().min(0),
    codEnabled: z.boolean(),
    onlinePaymentsEnabled: z.boolean().optional(),
    processingDays: z.number().int().min(0),
    deliveryMinDays: z.number().int().min(1),
    deliveryMaxDays: z.number().int().min(1),
    returnDays: z.number().int().min(1),
    refundDays: z.number().int().min(1),
  }),
  seo: z
    .object({
      title: z.string().max(70).optional(),
      description: z.string().max(180).optional(),
      image: z.string().optional(),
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
  homeSections: z
    .array(
      z.object({
        id: z.string(),
        billboardIds: z.array(z.string()).optional(),
        showFilters: z.boolean().optional(),
        showSorting: z.boolean().optional(),
        showProductCount: z.boolean().optional(),
        type: z.enum([
          'hero',
          'banner',
          'catalog',
          'page_heading',
          'values',
          'story',
          'steps',
          'featured_categories',
          'category_collection',
          'spotlight',
          'featured_products',
          'editorial_spotlight',
          'newsletter',
        ]),
        title: z.string().min(1),
        subtitle: z.string().optional(),
        isVisible: z.boolean(),
        order: z.number(),
        categoryIds: z.array(z.string()).optional(),
        productIds: z.array(z.string()).optional(),
        limit: z.number().optional(),
        layout: z.enum(['grid', 'carousel']).optional(),
        buttonLabel: z.string().optional(),
        consentText: z.string().optional(),
        eyebrow: z.string().optional(),
        imageUrl: z.string().optional(),
        imageAlt: z.string().optional(),
        imageCaption: z.string().optional(),
        content: z.string().optional(),
        ctaLink: z.string().optional(),
        items: z.array(z.object({ title: z.string(), text: z.string().optional() })).optional(),
      })
    )
    .optional(),
});

type StoreFormData = any;

interface StoreFormProps {
  store?: Store;
  onSubmit: (data: CreateStoreRequest | UpdateStoreRequest) => Promise<void>;
  isLoading?: boolean;
}

export function StoreForm({ store, onSubmit, isLoading = false }: StoreFormProps) {
  const { data: categoriesData } = useCategories(store?._id || '');
  const { data: productsData } = useProducts(store?._id || '', { limit: 100 });
  const categories = Array.isArray(categoriesData?.data) ? categoriesData.data : [];
  const products = Array.isArray(productsData?.data) ? productsData.data : [];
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
          domain: store.domain,
          description: store.description,
          logo: store.logo,
          homeBillboards:
            store.homeBillboards?.map((b: any) => (typeof b === 'string' ? b : b._id)) || [],
          homeSections: normalizeHomeSections(store.homeSections),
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
          homeBillboards: [],
          homeSections: normalizeHomeSections(),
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
  const homeSections = watch('homeSections') || [];

  const updateSection = (index: number, patch: Partial<HomeSectionConfig>) => {
    setValue(`homeSections.${index}`, { ...homeSections[index], ...patch }, { shouldDirty: true });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= homeSections.length) return;
    const reordered = [...homeSections];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setValue(
      'homeSections',
      reordered.map((section, order) => ({ ...section, order })),
      { shouldDirty: true }
    );
  };

  const toggleSelection = (index: number, field: 'categoryIds' | 'productIds', id: string) => {
    const current = homeSections[index]?.[field] || [];
    updateSection(index, {
      [field]: current.includes(id)
        ? current.filter((value: string) => value !== id)
        : [...current, id],
    });
  };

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
    const { homeSections: _sections, homeBillboards: _banners, ...settings } = cleanedData;
    await onSubmit(settings);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      <Card className="p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4">Store Information</h3>
          <div className="space-y-4">
            <FormInput
              label="Store Name"
              placeholder="Nike Store"
              required
              error={errors.name?.message as string}
              {...register('name')}
            />

            <FormInput
              label="Slug"
              placeholder="nike-store"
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
          <FormInput label="Legal business name" {...register('commerce.businessName')} />
          <Controller
            name="commerce.supportEmail"
            control={control}
            render={({ field }) => (
              <FormInput
                label="Support email"
                type="email"
                autoComplete="off"
                {...field}
                value={field.value || ''}
                error={errors.commerce && (errors.commerce as any).supportEmail?.message}
              />
            )}
          />
          <FormInput label="Support phone (optional)" {...register('commerce.supportPhone')} />
          <FormInput label="Grievance officer name" {...register('commerce.grievanceName')} />
          <FormInput label="Grievance contact email" {...register('commerce.grievanceEmail')} />
          <FormInput label="GSTIN (if registered)" {...register('commerce.gstin')} />
          <FormInput
            label="Business / correspondence address"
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
          {...register('seo.title')}
        />
        <FormTextarea
          label="SEO description (up to 180 characters)"
          maxLength={180}
          {...register('seo.description')}
        />
        <FormInput
          label="Social sharing image URL (optional)"
          type="url"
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
                label="Left Side Text (e.g. Jordan)"
                placeholder="Jordan"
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
          <a className="merchant-secondary" href="/dashboard/storefront">
            Open storefront editor →
          </a>
        </Card>
      )}

      <div className="flex gap-2 justify-end pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <span className="animate-spin mr-2">⏳</span>}
          {store ? 'Update Store' : 'Create Store'}
        </Button>
      </div>
    </form>
  );
}
