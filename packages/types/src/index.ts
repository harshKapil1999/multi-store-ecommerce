// User Types
export interface User {
  _id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin' | 'store_owner';
  addresses?: UserAddress[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthUser extends User {
  token: string;
}

// Store Types
export interface Store {
  _id: string;
  name: string;
  slug: string;
  domain?: string; // Custom domain
  description: string;
  logo: string; // Cloudflare R2 URL
  owner?: string; // User ID (optional for backwards compatibility)
  theme?: StoreTheme;
  navigation?: NavItem[];
  footer?: FooterConfig;
  topBar?: TopBarConfig;
  isActive: boolean;
  platformSuspended?: boolean;
  createdAt: Date;
  updatedAt: Date;
  homeBillboards?: Billboard[]; // Populated
  homeSections?: HomeSectionConfig[];
  catalogSections?: HomeSectionConfig[];
  commerce?: CommerceSettings;
  seo?: { title?: string; description?: string; image?: string };
}

export type HomeSectionType =
  | 'banner'
  | 'page_heading'
  | 'catalog'
  | 'hero'
  | 'values'
  | 'story'
  | 'steps'
  | 'featured_categories'
  | 'category_collection'
  | 'spotlight'
  | 'featured_products'
  | 'editorial_spotlight'
  | 'newsletter';

export interface HomeSectionConfig {
  id: string;
  type: HomeSectionType;
  title: string;
  subtitle?: string;
  isVisible: boolean;
  order: number;
  categoryIds?: string[];
  billboardIds?: string[];
  showFilters?: boolean;
  showSorting?: boolean;
  showProductCount?: boolean;
  productIds?: string[];
  limit?: number;
  layout?: 'grid' | 'carousel';
  buttonLabel?: string;
  consentText?: string;
  eyebrow?: string;
  imageUrl?: string;
  imageAlt?: string;
  content?: string;
  ctaLink?: string;
  imageCaption?: string;
  items?: { title: string; text?: string }[];
}

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  {
    id: 'featured-categories',
    type: 'featured_categories',
    title: 'Shop by category',
    isVisible: true,
    order: 0,
    categoryIds: [],
    limit: 4,
    layout: 'grid',
  },
  {
    id: 'shop-by-collection',
    type: 'category_collection',
    title: 'Shop by Collection',
    isVisible: false,
    order: 1,
    categoryIds: [],
    limit: 6,
    layout: 'carousel',
  },
  {
    id: 'spotlight',
    type: 'spotlight',
    title: 'Spotlight',
    isVisible: false,
    order: 2,
    productIds: [],
    limit: 8,
    layout: 'carousel',
  },
  {
    id: 'featured-products',
    type: 'featured_products',
    title: 'Featured products',
    isVisible: true,
    order: 3,
    productIds: [],
    limit: 8,
    layout: 'grid',
  },
  {
    id: 'editorial-spotlight',
    type: 'editorial_spotlight',
    title: 'Spotlight',
    subtitle: 'Discover standout products selected for this store.',
    isVisible: false,
    order: 4,
    productIds: [],
    limit: 16,
    layout: 'grid',
  },
  {
    id: 'newsletter',
    type: 'newsletter',
    title: 'Join our community',
    subtitle: 'Sign up for product releases, store news, and member updates.',
    isVisible: false,
    order: 5,
    buttonLabel: 'Join now',
    consentText: 'You can unsubscribe at any time.',
  },
];

// Initial Palampur design content is persisted by the migration. Rendering uses
// the store record, so every merchant edit is reflected on the storefront.
export const PALAMPUR_HOME_SECTIONS: HomeSectionConfig[] = [
  {
    id: 'hero',
    type: 'hero',
    title: 'A little mountain.\nIn every cup.',
    eyebrow: 'PALAMPUR · KANGRA VALLEY · HIMACHAL PRADESH',
    subtitle: 'Comforting chai. Beautiful leaf teas.\nA slower ritual, rooted in Palampur.',
    imageUrl: '/chai/kangra-garden.jpg',
    imageAlt: 'Tea gardens at Nagri near Palampur, with the Himalayan Dhauladhar mountains beyond',
    buttonLabel: 'Find your everyday tea',
    ctaLink: '/chai#teas',
    imageCaption: 'THE PALAMPUR CHAI COLLECTION · 32.11° N 76.54° E',
    isVisible: true,
    order: 0,
  },
  {
    id: 'values',
    type: 'values',
    title: 'Our values',
    items: [
      { title: 'A Kangra Valley story' },
      { title: 'Loose leaf & real spices' },
      { title: 'Made for your daily ritual' },
    ],
    isVisible: true,
    order: 1,
  },
  {
    id: 'teas',
    type: 'featured_products',
    title: 'Find a new favourite.',
    eyebrow: 'YOUR CUP, YOUR MOMENT',
    buttonLabel: 'Explore all teas',
    ctaLink: '/chai/products',
    limit: 6,
    layout: 'grid',
    isVisible: true,
    order: 2,
  },
  {
    id: 'our-story',
    type: 'story',
    title: 'From Palampur,\nwith warmth.',
    eyebrow: 'A PLACE WORTH PAUSING FOR',
    imageUrl: '/chai/kangra-garden.jpg',
    imageAlt: 'Green Kangra tea gardens framed by snow-capped Dhauladhar peaks',
    imageCaption: 'NAGRI, KANGRA VALLEY',
    content:
      'In Himachal Pradesh’s Kangra Valley, tea gardens sit beneath the Dhauladhar mountains. Palampur is the inspiration behind our collection: a place where a cup of tea invites you to slow down.\n\nStart with the familiar warmth of masala, ginger or cardamom chai. Explore the quieter side of tea with Kangra black, green and fragrant kahwa blends.',
    buttonLabel: 'Explore the collection',
    ctaLink: '/chai/products',
    isVisible: true,
    order: 3,
  },
  {
    id: 'brewing',
    type: 'steps',
    title: 'Good tea.\nA little time.',
    eyebrow: 'THE EVERYDAY RITUAL',
    items: [
      {
        title: 'Measure a moment',
        text: 'Use about 2 g of loose tea per cup. Let the blend set the mood.',
      },
      {
        title: 'Bring it to life',
        text: 'Simmer chai with water and milk. Steep green teas gently at 80°C.',
      },
      {
        title: 'Make it yours',
        text: 'Strain, pour and savour. Find the exact brewing guide on each tea’s page.',
      },
    ],
    isVisible: true,
    order: 4,
  },
  {
    id: 'newsletter',
    type: 'newsletter',
    title: 'Stay for another cup.',
    subtitle: 'Tea notes, new blends and little moments from Palampur Chai.',
    buttonLabel: 'Keep me in the loop',
    consentText: 'Subscribe to tea updates. Unsubscribe whenever you like.',
    isVisible: true,
    order: 5,
  },
];

export interface StoreTheme {
  template?: 'classic' | 'chai' | 'sanctuary';
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
}

export interface NavLink {
  label: string;
  href: string;
  categoryId?: string;
}

export interface NavColumn {
  title: string;
  links: NavLink[];
}

export interface NavItem {
  label: string;
  href?: string;
  categoryId?: string;
  columns?: NavColumn[];
}

export interface FooterSection {
  title: string;
  links: NavLink[];
}

export interface FooterConfig {
  sections: FooterSection[];
  copyright: string;
  bottomLinks: NavLink[];
}

export interface TopBarConfig {
  isVisible: boolean;
  logo?: string; // Cloudflare R2 URL
  text?: string; // Alternative to logo
  message?: string; // Promotional message
  links: NavLink[]; // e.g., Find a Store, Help
  backgroundColor?: string;
}

// Billboard Types
export interface BannerPlacements {
  home: boolean;
  catalog: boolean;
  categoryIds: string[];
}

export interface Billboard {
  placements?: BannerPlacements;
  _id: string;
  storeId: string; // Reference to Store
  categoryId?: string; // Optional reference to Category
  title: string;
  subtitle?: string;
  imageUrl: string; // Cloudflare R2 URL
  ctaText?: string;
  ctaLink?: string;
  order: number; // Display order
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Media Types
export interface Media {
  url: string; // Cloudflare R2 URL
  type: 'image' | 'video';
  mimeType: string; // image/png, image/jpg, image/webp, video/mp4
  order: number;
  alt?: string;
}

// Attribute Types
export interface Attribute {
  name: string; // Size, Color, Brand, Gender, etc.
  value: string; // Large, Red, Nike, Unisex, etc.
  isFilterable: boolean;
}

// Product Types
export interface Product {
  _id: string;
  storeId: string;
  name: string;
  slug: string;
  description: string;
  featuredImage: string; // Cloudflare R2 URL
  sku: string;
  mediaGallery: Media[];
  mrp: number; // Maximum Retail Price
  sellingPrice: number;
  categoryId: string;
  attributes: Attribute[];
  isFeatured: boolean;
  isActive: boolean;
  stock: number;
  hasVariants: boolean; // Whether product has variants
  variantOptions?: VariantOption[]; // Defines available variant types
  createdAt: Date;
  updatedAt: Date;
}

// Variant Types
export interface VariantOption {
  name: string; // e.g., "Size", "Color", "Material"
  values: string[]; // e.g., ["S", "M", "L", "XL"] or ["Red", "Blue", "Green"]
}

export interface ProductVariant {
  _id: string;
  productId: string;
  storeId?: string;
  name: string; // e.g., "Red - Size M"
  sku: string;
  price: number;
  compareAtPrice?: number; // MRP / original price for showing discounts
  stock: number;
  attributes: Record<string, string>; // e.g., { size: 'M', color: 'Red' }
  images?: string[];
  featuredImageIndex?: number; // Index of featured image in images array
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateVariantInput {
  name: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  attributes: Record<string, string>;
  images?: string[];
  featuredImageIndex?: number;
  isActive?: boolean;
}

export interface UpdateVariantInput {
  name?: string;
  sku?: string;
  price?: number;
  compareAtPrice?: number;
  stock?: number;
  attributes?: Record<string, string>;
  images?: string[];
  featuredImageIndex?: number;
  isActive?: boolean;
}

// Category Types
export interface Category {
  _id: string;
  storeId: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string; // Cloudflare R2 URL
  parentId?: string;
  isFeatured: boolean;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  billboards?: Billboard[]; // Populated
  pageSections?: HomeSectionConfig[];
}

export interface CategoryWithChildren extends Category {
  children: CategoryWithChildren[];
}

// Order Types
export interface Order {
  _id: string;
  storeId: string;
  orderNumber: string;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number; // Promo code discount
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  transactionId?: string; // Reference to Transaction
  razorpayOrderId?: string;
  checkoutKey?: string;
  checkoutFingerprint?: string;
  paymentCreationStartedAt?: Date;
  inventoryStatus?: 'uncommitted' | 'committed' | 'released' | 'review';
  shippingAddress: Address;
  billingAddress: Address;
  fulfillment?: OrderFulfillment;
  statusHistory?: OrderStatusHistoryEntry[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  productId: string;
  variantId?: string;
  name: string;
  sku?: string;
  quantity: number;
  price: number;
  total: number;
  image?: string;
}

export interface OrderCustomer {
  userId?: string;
  email: string;
  name: string;
  phone?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderFulfillment {
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDelivery?: Date;
  shippedAt?: Date;
  deliveredAt?: Date;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  at: Date;
  note?: string;
}

export interface Address {
  firstName: string;
  lastName: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  phone?: string;
}

export interface UserAddress extends Address {
  _id?: string;
  isDefault?: boolean;
}

export interface CustomerSummary {
  id: string;
  email: string;
  name: string;
  phone?: string;
  userId?: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: Date;
  lastOrderStatus: OrderStatus;
  latestShippingAddress?: Address;
}

export interface CustomerAddress extends Address {
  source: 'shipping' | 'billing';
  lastUsedAt: Date;
}

export interface CustomerDetail extends CustomerSummary {
  firstOrderAt: Date;
  addresses: CustomerAddress[];
  orders: Order[];
}

// Cart Types
export interface CartItem {
  storeId: string;
  productId: string;
  variantId?: string;
  quantity: number;
  product?: Product;
  variant?: ProductVariant;
  selectedAttributes?: Record<string, string>; // For display purposes
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  total: number;
}

// Transaction Types
export interface Transaction {
  _id: string;
  orderId: string;
  storeId: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  refundPending?: boolean;
  refundError?: string;
  refundId?: string;
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
  method?: string; // card, netbanking, upi, etc.
  email?: string;
  phone?: string;
  notes?: Record<string, string>;
  errorCode?: string;
  errorDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTransactionInput {
  orderId: string;
  storeId: string;
  amount: number;
  currency?: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResponse {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  receipt?: string;
  status: string;
}

export interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Store API Input/Output Types
export interface CreateStoreRequest {
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  theme?: Partial<StoreTheme>;
  isActive?: boolean;
  domain?: string;
  navigation?: NavItem[];
  footer?: FooterConfig;
  topBar?: TopBarConfig;
  homeBillboards?: string[];
  homeSections?: HomeSectionConfig[];
  catalogSections?: HomeSectionConfig[];
  commerce?: CommerceSettings;
  seo?: { title?: string; description?: string; image?: string };
}

export interface UpdateStoreRequest {
  name?: string;
  slug?: string;
  description?: string;
  logo?: string;
  theme?: Partial<StoreTheme>;
  isActive?: boolean;
  domain?: string;
  navigation?: NavItem[];
  footer?: FooterConfig;
  topBar?: TopBarConfig;
  homeBillboards?: string[];
  homeSections?: HomeSectionConfig[];
  catalogSections?: HomeSectionConfig[];
  commerce?: CommerceSettings;
  seo?: { title?: string; description?: string; image?: string };
}

export interface ToggleStoreRequest {
  isActive?: boolean; // if omitted, server toggles
}

export interface ToggleStoreResponse {
  _id: string;
  isActive: boolean;
}

// Billboard API Input Types
export interface CreateBillboardInput {
  placements?: BannerPlacements;
  title: string;
  subtitle?: string;
  imageUrl: string;
  categoryId?: string;
  ctaText?: string;
  ctaLink?: string;
  order?: number;
  isActive?: boolean;
}

export interface UpdateBillboardInput {
  placements?: BannerPlacements;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  categoryId?: string;
  ctaText?: string;
  ctaLink?: string;
  order?: number;
  isActive?: boolean;
}

// Category API Input Types
export interface CreateCategoryInput {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentId?: string;
  isFeatured?: boolean;
  order?: number;
  isActive?: boolean;
  billboards?: string[];
  pageSections?: HomeSectionConfig[];
}

export interface UpdateCategoryInput {
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  parentId?: string;
  isFeatured?: boolean;
  order?: number;
  isActive?: boolean;
  billboards?: string[];
  pageSections?: HomeSectionConfig[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Query Parameters
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ProductFilters extends PaginationParams {
  storeId?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  isFeatured?: boolean;
  isActive?: boolean;
}

// Product API Input Types (from validators)
export interface CreateProductInput {
  name: string;
  slug: string;
  sku?: string;
  description?: string;
  featuredImage: string;
  mediaGallery?: Media[];
  mrp: number;
  sellingPrice: number;
  categoryId: string;
  attributes?: Attribute[];
  isFeatured?: boolean;
  isActive?: boolean;
  stock?: number;
  hasVariants?: boolean;
  variantOptions?: VariantOption[];
}

export interface UpdateProductInput {
  name?: string;
  slug?: string;
  sku?: string;
  description?: string;
  featuredImage?: string;
  mediaGallery?: Media[];
  mrp?: number;
  sellingPrice?: number;
  categoryId?: string;
  attributes?: Attribute[];
  isFeatured?: boolean;
  isActive?: boolean;
  stock?: number;
  hasVariants?: boolean;
  variantOptions?: VariantOption[];
}

export interface UpdateStockInput {
  stock: number;
}

export interface OrderFilters extends PaginationParams {
  storeId?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  customerId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

// File Upload Types
export interface UploadedFile {
  url: string;
  key: string;
  filename: string;
  size: number;
  contentType: string;
}

// Page Types
export type SectionType =
  | 'hero'
  | 'billboard'
  | 'featured_products'
  | 'featured_categories'
  | 'product_grid'
  | 'category_grid'
  | 'text_content'
  | 'custom_html';

export interface PageSection {
  _id: string;
  type: SectionType;
  title?: string;
  order: number;
  isVisible: boolean;

  // Billboard Section
  billboardId?: string;

  // Featured Products Section
  productIds?: string[];
  productsLimit?: number;
  showFeaturedOnly?: boolean;
  categoryFilter?: string;

  // Featured Categories Section
  categoryIds?: string[];
  categoriesLimit?: number;

  // Text Content Section
  content?: string;

  // Custom HTML Section
  html?: string;

  // Layout options
  layout?: 'grid' | 'carousel' | 'list' | 'masonry';
  columns?: number;
  backgroundColor?: string;
  padding?: string;
}

export interface Page {
  _id: string;
  storeId: string;
  title: string;
  slug: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  isPublished: boolean;
  isHomePage: boolean;
  sections: PageSection[];
  createdAt: Date;
  updatedAt: Date;
}

// Page API Input Types
export interface CreatePageInput {
  title: string;
  slug: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  isPublished?: boolean;
  isHomePage?: boolean;
  sections?: Omit<PageSection, '_id'>[];
}

export interface UpdatePageInput {
  title?: string;
  slug?: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  isPublished?: boolean;
  isHomePage?: boolean;
  sections?: Omit<PageSection, '_id'>[];
}

export interface AddPageSectionInput {
  type: SectionType;
  title?: string;
  order?: number;
  isVisible?: boolean;
  billboardId?: string;
  productIds?: string[];
  productsLimit?: number;
  showFeaturedOnly?: boolean;
  categoryFilter?: string;
  categoryIds?: string[];
  categoriesLimit?: number;
  content?: string;
  html?: string;
  layout?: 'grid' | 'carousel' | 'list' | 'masonry';
  columns?: number;
  backgroundColor?: string;
  padding?: string;
}

export interface UpdatePageSectionInput extends Partial<AddPageSectionInput> {
  _id: string;
}

export interface CommerceSettings {
  businessName: string;
  supportEmail: string;
  supportPhone?: string;
  grievanceName?: string;
  grievanceEmail?: string;
  gstin?: string;
  businessAddress: string;
  shippingFee: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  onlinePaymentsEnabled?: boolean;
  processingDays: number;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  returnDays: number;
  refundDays: number;
}

export const DEFAULT_COMMERCE_SETTINGS: CommerceSettings = {
  businessName: 'Crabtile',
  supportEmail: 'support@crabtile.com',
  businessAddress: 'Himachal Pradesh, India',
  shippingFee: 99,
  freeShippingThreshold: 2500,
  codEnabled: true,
  processingDays: 2,
  deliveryMinDays: 3,
  deliveryMaxDays: 7,
  returnDays: 7,
  refundDays: 7,
};

export function getShipping(subtotal: number, settings?: Partial<CommerceSettings>) {
  const config = { ...DEFAULT_COMMERCE_SETTINGS, ...settings };
  return subtotal >= config.freeShippingThreshold ? 0 : config.shippingFee;
}

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
  refunded: [],
};

export { POLICY_TITLES, policySections } from './policies';

export function defaultCatalogSections(
  title = 'All products',
  description = '',
  billboardIds: string[] = []
): HomeSectionConfig[] {
  return [
    {
      id: 'page-banners',
      type: 'banner',
      title: 'Page banners',
      billboardIds,
      isVisible: true,
      order: 0,
    },
    {
      id: 'page-heading',
      type: 'page_heading',
      title,
      subtitle: description,
      isVisible: true,
      order: 1,
    },
    {
      id: 'product-catalog',
      type: 'catalog',
      title: 'Products',
      isVisible: true,
      order: 2,
      showFilters: true,
      showSorting: true,
      showProductCount: true,
    },
  ];
}
