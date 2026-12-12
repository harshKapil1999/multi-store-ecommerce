import { z } from 'zod';
import { pageSectionsSchema } from './store.schema';
const safeAssetUrl = (message: string) =>
  z
    .string()
    .refine(
      (value) =>
        /^https:\/\//i.test(value) ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(value) ||
        /^\/(?!\/)[^\\\s]+$/.test(value),
      message
    );
const imagePath = safeAssetUrl('Use an HTTPS image URL or a local image path');
export const placementsSchema = z.object({
  home: z.boolean(),
  catalog: z.boolean(),
  categoryIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).max(100),
});

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Helper for optional URL fields that allows empty string (to clear) or safe asset URLs
const optionalUrl = safeAssetUrl('Use an HTTPS URL or a local image path')
  .optional()
  .or(z.literal(''));
const optionalString = z.string().optional().or(z.literal(''));

// Billboard Schemas
export const createBillboardSchema = z.object({
  title: z.string().min(1, 'title is required').max(200),
  subtitle: optionalString,
  imageUrl: imagePath,
  placements: placementsSchema.optional(),
  categoryId: optionalString,
  ctaText: optionalString,
  ctaLink: z
    .string()
    .refine(
      (value) =>
        !value ||
        (!/[\\\s]/.test(value) &&
          !value.startsWith('//') &&
          (value.startsWith('/') || /^https:\/\//i.test(value))),
      'Use a store path or HTTPS URL'
    )
    .optional(),
  order: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

export const updateBillboardSchema = createBillboardSchema.partial();

export const reorderBillboardsSchema = z.object({
  billboards: z
    .array(
      z.object({
        id: z.string(),
        order: z.number().int().nonnegative(),
      })
    )
    .max(200),
});

export type CreateBillboardInput = z.infer<typeof createBillboardSchema>;
export type UpdateBillboardInput = z.infer<typeof updateBillboardSchema>;

// Category Schemas
export const createCategorySchema = z.object({
  name: z.string().min(1, 'name is required').max(120),
  slug: z
    .string()
    .min(1, 'slug is required')
    .max(140)
    .regex(slugRegex, 'slug must be lowercase letters, numbers and hyphens only'),
  description: optionalString,
  imageUrl: optionalUrl,
  parentId: z.string().nullable().optional(),
  isFeatured: z.boolean().optional(),
  order: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
  billboards: z.array(z.string()).max(50).optional(),
  pageSections: pageSectionsSchema.optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

// Product Media and Attribute Schemas
export const mediaSchema = z.object({
  url: safeAssetUrl('Media URL must be an HTTPS URL or local path'),
  type: z.enum(['image', 'video']),
  mimeType: z.string().max(120),
  order: z.number().int().nonnegative(),
  alt: z.string().max(300).optional(),
});

export const attributeSchema = z.object({
  name: z.string().min(1).max(80),
  value: z.string().min(1).max(200),
  isFilterable: z.boolean().optional(),
});

// Product Schemas
export const createProductSchema = z.object({
  name: z.string().min(1, 'name is required').max(200),
  slug: z
    .string()
    .min(1, 'slug is required')
    .max(140)
    .regex(slugRegex, 'slug must be lowercase letters, numbers and hyphens only'),
  description: z.string().max(15000).optional().or(z.literal('')),
  featuredImage: safeAssetUrl('featuredImage must be a valid HTTPS URL or local path'),
  mediaGallery: z.array(mediaSchema).max(30).optional(),
  mrp: z.number().finite().positive('mrp must be greater than 0').max(10_000_000),
  sellingPrice: z.number().finite().positive('sellingPrice must be greater than 0').max(10_000_000),
  categoryId: z.string().min(1, 'categoryId is required'),
  attributes: z.array(attributeSchema).max(50).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  stock: z.number().int().nonnegative().max(1_000_000).optional(),
  sku: z.string().max(120).optional(), // Optional for variant products
  hasVariants: z.boolean().optional(),
  variantOptions: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        values: z.array(z.string().min(1).max(80)).min(1).max(50),
      })
    )
    .max(10)
    .optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const updateStockSchema = z.object({
  stock: z.number().int().nonnegative('stock must be non-negative'),
});

export const listProductsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().max(80).optional(),
    packSize: z.string().trim().min(1).max(80).optional(),
    category: z.string().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    isFeatured: z.enum(['true', 'false']).optional(),
    includeInactive: z.enum(['true', 'false']).optional(),
    sortBy: z.enum(['createdAt', 'name', 'sellingPrice']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .refine(
    (value) =>
      value.minPrice === undefined ||
      value.maxPrice === undefined ||
      value.minPrice <= value.maxPrice,
    { message: 'Minimum price must not exceed maximum price', path: ['minPrice'] }
  );

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type UpdateStockInput = z.infer<typeof updateStockSchema>;
