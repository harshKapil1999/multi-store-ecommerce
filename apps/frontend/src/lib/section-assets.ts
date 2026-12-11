import type { Billboard, HomeSectionConfig, Product } from '@repo/types';
import { api } from './api';
export async function sectionAssets(
  storeId: string,
  sections: HomeSectionConfig[],
  products: Product[] | Promise<Product[]> = []
) {
  const ids = [...new Set(sections.flatMap((section) => section.billboardIds || []))];
  const banners = Promise.all(
    ids.map((id) => api.get<Billboard>(`/stores/${storeId}/billboards/${id}`).catch(() => null))
  );
  const catalog = await products;
  const catalogIds = new Set(catalog.map((product) => product._id));
  const productIds = [...new Set(sections.flatMap((section) => section.productIds || []))]
    .filter((id) => !catalogIds.has(id));
  const [billboards, extras] = await Promise.all([
    banners,
    Promise.all(productIds.map((id) =>
      api.get<Product>(`/stores/${storeId}/products/${id}`).catch(() => null)
    )),
  ]);
  return {
    billboards: billboards.filter((banner): banner is Billboard => Boolean(banner)),
    products: [...catalog, ...extras.filter((product): product is Product => Boolean(product))],
  };
}
