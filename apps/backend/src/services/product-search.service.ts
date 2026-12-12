import Fuse from 'fuse.js';
import type { FilterQuery } from '../db/repository';
import { Product, IProduct } from '../models/product.model';

type SearchableProduct = {
  _id: unknown;
  name: string;
  slug: string;
  description?: string;
  sku?: string;
  featuredImage: string;
  sellingPrice: number;
  attributes?: Array<{ value: string }>;
  isFeatured?: boolean;
  [key: string]: unknown;
};

const MAX_CANDIDATES = 400;

const normalizeSearch = (value: unknown) => String(value ?? '').trim().slice(0, 80);

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const flexiblePattern = (term: string) => {
  const compact = term.replace(/[\s_-]+/g, '');
  return compact.split('').map(escapeRegex).join('[\\s_-]*');
};

const normalizedValue = (value: unknown) => String(value ?? '').toLowerCase().replace(/[\s_-]+/g, '');

export async function searchProducts(
  baseQuery: FilterQuery<IProduct>,
  rawTerm: unknown,
  options?: { projection?: string }
): Promise<SearchableProduct[]> {
  const term = normalizeSearch(rawTerm);
  if (!term) return [];

  const regex = new RegExp(flexiblePattern(term), 'i');

  const textQuery = Product.find({ ...baseQuery, $text: { $search: term } })
    .limit(MAX_CANDIDATES)
    .lean();
  const candidateQuery = Product.find(baseQuery)
    .sort({ isFeatured: -1, createdAt: -1 })
    .limit(MAX_CANDIDATES)
    .lean();

  if (options?.projection) {
    textQuery.select(options.projection);
    candidateQuery.select(options.projection);
  }

  const [textMatches, candidates] = await Promise.all([textQuery, candidateQuery]);

  // Fast in-memory flexible regex match over candidates avoids a 3rd unindexed full-table regex DB scan.
  const flexibleMatches = candidates.filter((product: any) => {
    if (regex.test(String(product.name || ''))) return true;
    if (product.sku && regex.test(String(product.sku))) return true;
    if (product.description && regex.test(String(product.description))) return true;
    if (
      Array.isArray(product.attributes) &&
      product.attributes.some((attr: any) => regex.test(String(attr?.value || '')))
    ) {
      return true;
    }
    return false;
  });

  const fuse = new Fuse(candidates, {
    includeScore: true,
    ignoreLocation: true,
    threshold: 0.42,
    minMatchCharLength: Math.min(2, term.length),
    keys: [
      { name: 'name', weight: 0.58 },
      { name: 'sku', weight: 0.2 },
      { name: 'attributes.value', weight: 0.12 },
      { name: 'description', weight: 0.1 },
    ],
  });

  const fuseResults = fuse.search(term);
  const textIds = new Set(textMatches.map((product) => String(product._id)));
  const fuzzyScores = new Map(
    fuseResults.map((result) => [String(result.item._id), result.score ?? 1])
  );
  const combined = new Map<string, SearchableProduct>();

  for (const product of [...textMatches, ...flexibleMatches]) {
    combined.set(String(product._id), product as unknown as SearchableProduct);
  }
  for (const result of fuseResults) {
    combined.set(String(result.item._id), result.item as unknown as SearchableProduct);
  }

  const normalizedTerm = normalizedValue(term);
  const scored = [...combined.values()].map((product) => {
    const name = normalizedValue(product.name);
    const sku = normalizedValue(product.sku);
    let score = 0;
    if (name === normalizedTerm || sku === normalizedTerm) score += 100;
    else if (name.startsWith(normalizedTerm) || sku.startsWith(normalizedTerm)) score += 70;
    else if (name.includes(normalizedTerm) || sku.includes(normalizedTerm)) score += 45;
    if (textIds.has(String(product._id))) score += 30;
    score += (1 - (fuzzyScores.get(String(product._id)) ?? 1)) * 25;
    if (product.isFeatured) score += 2;
    return { product, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.product);
}
