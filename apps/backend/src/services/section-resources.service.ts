import type { HomeSectionConfig } from '@repo/types';
import { Product } from '../models/product.model';
import { Category } from '../models/category.model';
import { Billboard } from '../models/billboard.model';
import { Store } from '../models/store.model';
import { Page } from '../models/page.model';
import type { DatabaseSession } from '../config/database';
import { AppError } from '../middleware/error-handler';

export async function validateSectionResources(storeId: string, sections?: HomeSectionConfig[]) {
  if (!sections) return;
  const resources = [
    [Product, [...new Set(sections.flatMap((section) => section.productIds || []))]],
    [Category, [...new Set(sections.flatMap((section) => section.categoryIds || []))]],
    [Billboard, [...new Set(sections.flatMap((section) => section.billboardIds || []))]],
  ] as const;

  const checks = await Promise.all(
    resources.map(async ([Model, ids]) => {
      if (!ids.length) return true;
      const count = await Model.countDocuments({ _id: { $in: ids }, storeId });
      return count === ids.length;
    })
  );
  if (checks.some((valid) => !valid)) {
    throw new AppError('Page selections must belong to this store.', 400);
  }
}

function stripIdFromHomeSections(
  sections: HomeSectionConfig[] | undefined,
  field: 'productIds' | 'billboardIds',
  id: string
): { sections: HomeSectionConfig[]; changed: boolean } {
  if (!Array.isArray(sections) || sections.length === 0) {
    return { sections: sections || [], changed: false };
  }
  let changed = false;
  const next = sections.map((section) => {
    const list = section[field];
    if (!Array.isArray(list) || !list.includes(id)) return section;
    changed = true;
    return { ...section, [field]: list.filter((value) => value !== id) };
  });
  return { sections: next, changed };
}

/**
 * Remove a deleted product or billboard ID from all referencing Store, Category, and Page JSONB arrays
 * so subsequent edits never fail validateSectionResources / validatePageResources with 400.
 */
export async function pruneDeletedResource(
  storeId: string,
  kind: 'product' | 'billboard',
  resourceId: string,
  session?: DatabaseSession
) {
  const field = kind === 'product' ? 'productIds' : 'billboardIds';
  const findOpts = (q: any) => (session ? q.session(session) : q);
  const saveOpts = session ? { session } : {};

  const [store, categories, pages] = await Promise.all([
    findOpts(Store.findById(storeId)),
    findOpts(Category.find({ storeId })),
    findOpts(Page.find({ storeId })),
  ]);

  if (store) {
    const homeRes = stripIdFromHomeSections(store.homeSections, field, resourceId);
    const catalogRes = stripIdFromHomeSections(store.catalogSections, field, resourceId);
    let storeChanged = homeRes.changed || catalogRes.changed;
    if (homeRes.changed) store.homeSections = homeRes.sections;
    if (catalogRes.changed) store.catalogSections = catalogRes.sections;
    if (kind === 'billboard' && Array.isArray(store.homeBillboards)) {
      const nextBillboards = store.homeBillboards.filter(
        (b: any) => String(typeof b === 'string' ? b : b?._id) !== resourceId
      );
      if (nextBillboards.length !== store.homeBillboards.length) {
        store.homeBillboards = nextBillboards;
        storeChanged = true;
      }
    }
    if (storeChanged) await store.save(saveOpts);
  }

  for (const category of categories) {
    const pageRes = stripIdFromHomeSections(category.pageSections, field, resourceId);
    let catChanged = pageRes.changed;
    if (pageRes.changed) category.pageSections = pageRes.sections;
    if (kind === 'billboard' && Array.isArray(category.billboards)) {
      const nextBillboards = category.billboards.filter(
        (b: any) => String(typeof b === 'string' ? b : b?._id) !== resourceId
      );
      if (nextBillboards.length !== category.billboards.length) {
        category.billboards = nextBillboards;
        catChanged = true;
      }
    }
    if (catChanged) await category.save(saveOpts);
  }

  for (const page of pages) {
    if (!Array.isArray(page.sections) || page.sections.length === 0) continue;
    let pageChanged = false;
    const nextSections = page.sections.map((section: any) => {
      if (kind === 'product' && Array.isArray(section.productIds) && section.productIds.includes(resourceId)) {
        pageChanged = true;
        return { ...section, productIds: section.productIds.filter((v: string) => v !== resourceId) };
      }
      if (kind === 'billboard') {
        let updated = section;
        if (section.billboardId === resourceId) {
          pageChanged = true;
          updated = { ...updated, billboardId: undefined };
        }
        if (Array.isArray(section.billboardIds) && section.billboardIds.includes(resourceId)) {
          pageChanged = true;
          updated = {
            ...updated,
            billboardIds: section.billboardIds.filter((v: string) => v !== resourceId),
          };
        }
        return updated;
      }
      return section;
    });
    if (pageChanged) {
      page.sections = nextSections;
      await page.save(saveOpts);
    }
  }
}
