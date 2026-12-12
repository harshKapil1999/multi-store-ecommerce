import { defaultCatalogSections, type HomeSectionConfig } from '@repo/types';
import { Store } from '../models/store.model';
import { Category } from '../models/category.model';
import type { DatabaseSession } from '../config/database';
import { AppError } from '../middleware/error-handler';
export interface BannerPlacements {
  home: boolean;
  catalog: boolean;
  categoryIds: string[];
}
const contains = (sections: HomeSectionConfig[] | undefined, id: string) =>
  sections?.some((section) => section.billboardIds?.includes(id)) || false;
export async function bannerPlacementContext(storeId: string) {
  const [store, categories] = await Promise.all([
    Store.findById(storeId).select('homeSections catalogSections homeBillboards').lean(),
    Category.find({ storeId }).select('_id pageSections billboards').lean(),
  ]);
  return (id: string): BannerPlacements => ({
    home:
      contains(store?.homeSections, id) ||
      (store?.homeBillboards || []).some((b) => String(typeof b === 'string' ? b : b._id) === id),
    catalog: contains(store?.catalogSections, id),
    categoryIds: categories
      .filter(
        (category) =>
          contains(category.pageSections, id) ||
          (category.billboards || []).some((b) => String(typeof b === 'string' ? b : b._id) === id)
      )
      .map((category) => category._id),
  });
}
function assign(sections: HomeSectionConfig[], enabled: boolean, id: string): HomeSectionConfig[] {
  if (!enabled)
    return sections.map((section) => ({
      ...section,
      billboardIds: section.billboardIds?.filter((value) => value !== id),
    }));
  if (contains(sections, id)) return sections;
  const target = sections.find((section) => ['hero', 'banner'].includes(section.type));
  if (target)
    return sections.map((section) =>
      section.id === target.id
        ? { ...section, billboardIds: [...(section.billboardIds || []), id] }
        : section
    );
  if (sections.length >= 12)
    throw new AppError('This page has 12 sections. Remove a section before adding a banner.', 400);
  return [
    {
      id: `banners-${id}`,
      type: 'banner',
      title: 'Page banners',
      isVisible: true,
      order: 0,
      billboardIds: [id],
    },
    ...sections.map((section, index) => ({ ...section, order: index + 1 })),
  ];
}
// Updates the banner and all of its page references in the caller's transaction.
export async function setBannerPlacements(
  storeId: string,
  id: string,
  placements: BannerPlacements,
  session: DatabaseSession
) {
  const store = await Store.findById(storeId).session(session);
  if (!store) throw new AppError('Store not found', 404);
  const categories = await Category.find({ storeId }).session(session);
  if (
    placements.categoryIds.some((value) => !categories.some((category) => category._id === value))
  )
    throw new AppError('Banner placements must belong to this store.', 400);
  store.homeSections = assign(store.homeSections || [], placements.home, id);
  store.catalogSections = assign(
    store.catalogSections ?? defaultCatalogSections(),
    placements.catalog,
    id
  );
  store.homeBillboards = (store.homeBillboards || []).filter(
    (value) => String(typeof value === 'string' ? value : value._id) !== id
  );
  await store.save({ session });
  for (const category of categories) {
    const enabled = placements.categoryIds.includes(category._id);
    const legacyIds = (category.billboards || []).map((value) =>
      String(typeof value === 'string' ? value : value._id)
    );
    if (!enabled && !legacyIds.includes(id) && !contains(category.pageSections, id)) continue;
    category.pageSections = assign(
      category.pageSections ??
        defaultCatalogSections(category.name, category.description, legacyIds),
      enabled,
      id
    );
    category.billboards = legacyIds.filter((value) => value !== id) as any;
    await category.save({ session });
  }
}
