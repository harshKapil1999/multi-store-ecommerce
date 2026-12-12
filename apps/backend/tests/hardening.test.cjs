const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const request = require('supertest');
const jwt = require('jsonwebtoken');

if (!process.env.TEST_DATABASE_URL || !process.env.TEST_PLATFORM_DATABASE_URL) {
  throw new Error('Set isolated TEST_DATABASE_URL and TEST_PLATFORM_DATABASE_URL');
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.PLATFORM_DATABASE_URL = process.env.TEST_PLATFORM_DATABASE_URL;
process.env.REDIS_URL = '';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
process.env.SESSION_SECRET = crypto.randomBytes(48).toString('hex');
process.env.PLATFORM_JWT_SECRET = crypto.randomBytes(48).toString('hex');

const app = require('../dist/index').default;
const { getDB, disconnectDB } = require('../dist/config/database');
const { sql } = require('drizzle-orm');
const {
  platformDatabase,
  migratePlatformDatabase,
  closePlatformDatabase,
} = require('../dist/config/platform-database');
const { User } = require('../dist/models/user.model');
const { Store } = require('../dist/models/store.model');
const { Category } = require('../dist/models/category.model');
const { Product } = require('../dist/models/product.model');
const { ProductVariant } = require('../dist/models/variant.model');
const { Billboard } = require('../dist/models/billboard.model');
const { Order } = require('../dist/models/order.model');
const { Transaction } = require('../dist/models/transaction.model');
const { Page } = require('../dist/models/page.model');

let ownerA, ownerB, buyer, storeA, storeB, catA, catB, tokenA, tokenB, buyerToken;

const sign = (user) =>
  jwt.sign({ id: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET);

const auth = (method, path, credential = tokenA) =>
  request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${credential}`);

before(async () => {
  await require('drizzle-orm/node-postgres/migrator').migrate(getDB(), {
    migrationsFolder: require('node:path').join(__dirname, '../drizzle'),
  });
  await getDB().execute(
    sql`TRUNCATE TABLE "user", store, "order", product, category, page, billboard, transaction, newsletter_subscriber, product_variant, otp CASCADE`
  );
  await migratePlatformDatabase();
  await platformDatabase().query(
    'TRUNCATE platform_administrator,platform_store,platform_audit RESTART IDENTITY'
  );

  ownerA = await User.create({
    email: 'hardening-a@example.test',
    name: 'Merchant A',
    password: 'unused',
    role: 'store_owner',
    emailVerified: true,
  });
  ownerB = await User.create({
    email: 'hardening-b@example.test',
    name: 'Merchant B',
    password: 'unused',
    role: 'store_owner',
    emailVerified: true,
  });
  buyer = await User.create({
    email: 'buyer@example.test',
    name: 'Regular Buyer',
    password: 'unused',
    role: 'customer',
    emailVerified: true,
  });

  tokenA = sign(ownerA);
  tokenB = sign(ownerB);
  buyerToken = sign(buyer);

  const resA = await auth('post', '/stores', tokenA).send({
    name: 'Store Alpha',
    slug: 'store-alpha',
  });
  assert.equal(resA.status, 201, JSON.stringify(resA.body));
  storeA = resA.body.data;

  const resB = await auth('post', '/stores', tokenB).send({
    name: 'Store Beta',
    slug: 'store-beta',
  });
  assert.equal(resB.status, 201, JSON.stringify(resB.body));
  storeB = resB.body.data;

  catA = await Category.create({
    storeId: storeA._id,
    name: 'Alpha Cat',
    slug: 'alpha-cat',
    isActive: true,
  });
  catB = await Category.create({
    storeId: storeB._id,
    name: 'Beta Cat',
    slug: 'beta-cat',
    isActive: true,
  });
});

after(async () => {
  await closePlatformDatabase();
  await disconnectDB();
});

test('variant SKUs are scoped per store and owners can read variants while their store is paused', async () => {
  const prodA = await Product.create({
    storeId: storeA._id,
    categoryId: catA._id,
    name: 'Alpha Tee',
    slug: 'alpha-tee',
    featuredImage: 'https://example.test/a.jpg',
    mrp: 500,
    sellingPrice: 400,
    stock: 0,
    hasVariants: true,
    isActive: true,
  });
  const prodB = await Product.create({
    storeId: storeB._id,
    categoryId: catB._id,
    name: 'Beta Tee',
    slug: 'beta-tee',
    featuredImage: 'https://example.test/b.jpg',
    mrp: 600,
    sellingPrice: 500,
    stock: 0,
    hasVariants: true,
    isActive: true,
  });

  // Store A creates variant with SKU 'SHARED-SKU-100'
  const vA = await auth('post', `/products/${prodA._id}/variants`, tokenA).send({
    name: 'Alpha M',
    sku: 'SHARED-SKU-100',
    price: 400,
    stock: 10,
    attributes: { Size: 'M' },
  });
  assert.equal(vA.status, 201, JSON.stringify(vA.body));

  // Duplicate SKU within the SAME store must fail with 409
  const dupA = await auth('post', `/products/${prodA._id}/variants`, tokenA).send({
    name: 'Alpha L',
    sku: 'SHARED-SKU-100',
    price: 400,
    stock: 5,
    attributes: { Size: 'L' },
  });
  assert.equal(dupA.status, 409);

  // Store B can use the EXACT same SKU 'SHARED-SKU-100' independently
  const vB = await auth('post', `/products/${prodB._id}/variants`, tokenB).send({
    name: 'Beta M',
    sku: 'SHARED-SKU-100',
    price: 500,
    stock: 8,
    attributes: { Size: 'M' },
  });
  assert.equal(vB.status, 201, JSON.stringify(vB.body));

  // Pause Store A: owner can still manage/read variants; public & Store B cannot
  await auth('patch', `/stores/${storeA._id}/toggle`, tokenA).send({ isActive: false });
  const ownerReadList = await auth('get', `/products/${prodA._id}/variants`, tokenA);
  assert.equal(ownerReadList.status, 200);
  assert.equal(ownerReadList.body.data.length, 1);
  const ownerReadOne = await auth('get', `/variants/${vA.body.data._id}`, tokenA);
  assert.equal(ownerReadOne.status, 200);

  const anonReadList = await request(app).get(`/api/v1/products/${prodA._id}/variants`);
  assert.equal(anonReadList.status, 404);
  const foreignReadOne = await auth('get', `/variants/${vA.body.data._id}`, tokenB);
  assert.equal(foreignReadOne.status, 404);

  // Restore Store A
  await auth('patch', `/stores/${storeA._id}/toggle`, tokenA).send({ isActive: true });
});

test('expired or malformed JWT on optionalAuthenticate does not break public catalog browsing', async () => {
  const res = await request(app)
    .get(`/api/v1/stores/${storeA._id}/products`)
    .set('Authorization', 'Bearer not.a.valid.jwt');
  assert.equal(res.status, 200);
});

test('deleting a product or billboard cascades variants and prunes dangling references from store sections', async () => {
  const prod = await Product.create({
    storeId: storeA._id,
    categoryId: catA._id,
    name: 'Removable Mug',
    slug: 'removable-mug',
    featuredImage: 'https://example.test/mug.jpg',
    mrp: 300,
    sellingPrice: 250,
    stock: 5,
    hasVariants: true,
    isActive: true,
  });
  await ProductVariant.create({
    storeId: storeA._id,
    productId: prod._id,
    name: 'Removable Variant',
    sku: 'REM-MUG-1',
    price: 250,
    stock: 5,
    attributes: { Pack: '1' },
  });
  const banner = await Billboard.create({
    storeId: storeA._id,
    title: 'Removable Banner',
    imageUrl: 'https://example.test/banner.jpg',
    isActive: true,
  });

  const saveSections = await auth('put', `/stores/${storeA._id}`, tokenA).send({
    homeSections: [
      {
        id: 'sec-banner',
        type: 'banner',
        title: 'Promo',
        isVisible: true,
        order: 0,
        billboardIds: [banner._id],
      },
      {
        id: 'sec-products',
        type: 'featured_products',
        title: 'Featured',
        isVisible: true,
        order: 1,
        productIds: [prod._id],
      },
    ],
  });
  assert.equal(saveSections.status, 200, JSON.stringify(saveSections.body));

  // Delete product and billboard
  assert.equal((await auth('delete', `/stores/${storeA._id}/products/${prod._id}`, tokenA)).status, 200);
  assert.equal(await ProductVariant.countDocuments({ productId: prod._id }), 0);
  assert.equal((await auth('delete', `/stores/${storeA._id}/billboards/${banner._id}`, tokenA)).status, 200);

  // Store sections should have been pruned and subsequent store save should succeed
  const refreshed = await Store.findById(storeA._id);
  const bannerSec = refreshed.homeSections.find((s) => s.id === 'sec-banner');
  const productSec = refreshed.homeSections.find((s) => s.id === 'sec-products');
  assert.deepEqual(bannerSec.billboardIds, []);
  assert.deepEqual(productSec.productIds, []);

  const followUpSave = await auth('put', `/stores/${storeA._id}`, tokenA).send({
    description: 'Updated cleanly after delete',
  });
  assert.equal(followUpSave.status, 200);
});

test('merchants shopping at another store can read their own buyer orders while merchant isolation holds', async () => {
  const betaProduct = await Product.create({
    storeId: storeB._id,
    categoryId: catB._id,
    name: 'Beta Notebook',
    slug: 'beta-notebook',
    featuredImage: 'https://example.test/nb.jpg',
    mrp: 400,
    sellingPrice: 350,
    stock: 20,
    isActive: true,
  });

  // Owner A places a COD order as a buyer at Store B
  const placed = await auth('post', '/orders', tokenA).send({
    storeId: storeB._id,
    paymentMethod: 'cod',
    checkoutKey: crypto.randomUUID(),
    items: [{ productId: betaProduct._id, quantity: 1 }],
    customer: {
      firstName: 'Merchant',
      lastName: 'A',
      email: ownerA.email,
      phone: '9876543210',
    },
    shippingAddress: {
      firstName: 'Merchant',
      lastName: 'A',
      addressLine1: '123 Mall Road',
      city: 'Shimla',
      state: 'Himachal Pradesh',
      pincode: '171001',
      country: 'India',
    },
    billingAddress: {
      firstName: 'Merchant',
      lastName: 'A',
      addressLine1: '123 Mall Road',
      city: 'Shimla',
      state: 'Himachal Pradesh',
      pincode: '171001',
      country: 'India',
    },
  });
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const ownOrder = placed.body.data;

  // Owner A can view their own buyer order at Store B
  const readOwn = await auth('get', `/orders/${ownOrder._id}?storeId=${storeB._id}`, tokenA);
  assert.equal(readOwn.status, 200);
  assert.equal(readOwn.body.data._id, ownOrder._id);

  // Owner A can list their own buyer orders at Store B via scope=customer
  const listOwn = await auth('get', `/orders?storeId=${storeB._id}&scope=customer`, tokenA);
  assert.equal(listOwn.status, 200);
  assert.equal(listOwn.body.data.data.length, 1);
  assert.equal(listOwn.body.data.data[0]._id, ownOrder._id);

  // Without scope=customer, merchant query for foreign storeId MUST still return 403
  assert.equal((await auth('get', `/orders?storeId=${storeB._id}`, tokenA)).status, 403);

  // Another buyer's order at Store B MUST still return 403 for Owner A
  const someoneElses = await Order.create({
    storeId: storeB._id,
    orderNumber: 'ORD-OTHER-BUYER',
    customer: { userId: buyer._id, email: buyer.email, name: 'Regular Buyer' },
    items: [],
    subtotal: 350,
    total: 350,
    status: 'confirmed',
    paymentStatus: 'paid',
  });
  assert.equal((await auth('get', `/orders/${someoneElses._id}`, tokenA)).status, 403);

  // Regular buyer cannot read merchant transaction endpoints
  const tx = await Transaction.create({
    storeId: storeB._id,
    orderId: someoneElses._id,
    razorpayOrderId: 'order_buyer_guard',
    amount: 350,
    status: 'captured',
  });
  assert.equal((await auth('get', `/transactions/${tx._id}`, buyerToken)).status, 403);
  assert.equal((await auth('get', `/transactions/order/${someoneElses._id}`, buyerToken)).status, 403);
});

test('inventory review reconciliation, cancellation cleanup, search, JSONB merge, and page partial updates', async () => {
  const stockProduct = await Product.create({
    storeId: storeA._id,
    categoryId: catA._id,
    name: 'Reconcile Bottle',
    slug: 'reconcile-bottle',
    featuredImage: 'https://example.test/bottle.jpg',
    mrp: 500,
    sellingPrice: 450,
    stock: 5,
    isActive: true,
  });

  // Create two paid orders flagged for inventory review
  const reviewOrder1 = await Order.create({
    storeId: storeA._id,
    orderNumber: 'ORD-REV-001',
    customer: { userId: buyer._id, email: buyer.email, name: 'Regular Buyer' },
    items: [
      {
        productId: stockProduct._id,
        name: stockProduct.name,
        price: 450,
        quantity: 2,
        total: 900,
      },
    ],
    subtotal: 900,
    shipping: 0,
    total: 900,
    status: 'pending',
    paymentStatus: 'paid',
    paymentMethod: 'razorpay',
    inventoryStatus: 'review',
  });
  const reviewOrder2 = await Order.create({
    storeId: storeA._id,
    orderNumber: 'ORD-REV-002',
    customer: { userId: buyer._id, email: buyer.email, name: 'Regular Buyer' },
    items: [
      {
        productId: stockProduct._id,
        name: stockProduct.name,
        price: 450,
        quantity: 1,
        total: 450,
      },
    ],
    subtotal: 450,
    shipping: 0,
    total: 450,
    status: 'pending',
    paymentStatus: 'paid',
    paymentMethod: 'razorpay',
    inventoryStatus: 'review',
  });

  let stats = await auth('get', `/stores/${storeA._id}/stats`, tokenA);
  assert.equal(stats.status, 200);
  assert.equal(stats.body.data.reviewOrders, 2);

  // Reconcile reviewOrder1 -> deducts 2 stock (5 -> 3), confirms order, sets inventoryStatus='committed'
  const reconciled = await auth('post', `/orders/${reviewOrder1._id}/reconcile-inventory`, tokenA);
  assert.equal(reconciled.status, 200, JSON.stringify(reconciled.body));
  assert.equal(reconciled.body.data.inventoryStatus, 'committed');
  assert.equal(reconciled.body.data.status, 'confirmed');
  assert.equal((await Product.findById(stockProduct._id)).stock, 3);

  // Cancel reviewOrder2 -> sets inventoryStatus='released' and clears reviewOrders count
  const cancelled = await auth('put', `/orders/${reviewOrder2._id}/status`, tokenA).send({
    status: 'cancelled',
    note: 'Out of stock',
  });
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
  assert.equal(cancelled.body.data.inventoryStatus, 'released');

  stats = await auth('get', `/stores/${storeA._id}/stats`, tokenA);
  assert.equal(stats.body.data.reviewOrders, 0);

  // Order search & customer detail lookup
  const searchRes = await auth('get', `/orders/store/${storeA._id}?search=ORD-REV-001`, tokenA);
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.data.data.length, 1);
  assert.equal(searchRes.body.data.data[0].orderNumber, 'ORD-REV-001');

  const customerDetail = await auth(
    'get',
    `/stores/${storeA._id}/customers/${encodeURIComponent(buyer.email)}`,
    tokenA
  );
  assert.equal(customerDetail.status, 200);
  assert.equal(customerDetail.body.data.orderCount, 2);

  // Partial store commerce update preserves existing nested keys
  const beforeCommerce = (await Store.findById(storeA._id)).commerce;
  const merged = await auth('put', `/stores/${storeA._id}`, tokenA).send({
    commerce: { shippingFee: 49 },
  });
  assert.equal(merged.status, 200, JSON.stringify(merged.body));
  assert.equal(merged.body.data.commerce.shippingFee, 49);
  assert.equal(merged.body.data.commerce.supportEmail, beforeCommerce.supportEmail);
  assert.equal(merged.body.data.commerce.businessName, beforeCommerce.businessName);

  // Partial page section update ({ isVisible: false }) preserves existing content
  const page = await Page.findOne({ storeId: storeA._id, slug: 'about-us' });
  const targetSection = page.sections[0];
  const originalContent = targetSection.content;
  const toggleSection = await auth(
    'put',
    `/stores/${storeA._id}/pages/${page._id}/sections/${targetSection._id}`,
    tokenA
  ).send({ isVisible: false });
  assert.equal(toggleSection.status, 200, JSON.stringify(toggleSection.body));
  const updatedSection = toggleSection.body.data.sections.find(
    (s) => s._id === targetSection._id
  );
  assert.equal(updatedSection.isVisible, false);
  assert.equal(updatedSection.content, originalContent);
});
