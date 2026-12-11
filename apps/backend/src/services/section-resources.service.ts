import type { HomeSectionConfig } from '@repo/types';
import { Product } from '../models/product.model';
import { Category } from '../models/category.model';
import { Billboard } from '../models/billboard.model';
import { AppError } from '../middleware/error-handler';
export async function validateSectionResources(storeId: string, sections?: HomeSectionConfig[]) {
  if (!sections) return;
  const resources = [
    [Product, sections.flatMap((section) => section.productIds || [])],
    [Category, sections.flatMap((section) => section.categoryIds || [])],
    [Billboard, sections.flatMap((section) => section.billboardIds || [])],
  ] as const;
  for (const [Model, values] of resources) {
    const ids = [...new Set(values)];
    if (ids.length && (await Model.countDocuments({ _id: { $in: ids }, storeId })) !== ids.length)
      throw new AppError('Page selections must belong to this store.', 400);
  }
}
