const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const request = require('supertest');
const jwt = require('jsonwebtoken');
if (!process.env.TEST_DATABASE_URL || !process.env.TEST_PLATFORM_DATABASE_URL)
  throw new Error('Set isolated TEST_DATABASE_URL and TEST_PLATFORM_DATABASE_URL');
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
const { Page } = require('../dist/models/page.model');
const { Category } = require('../dist/models/category.model');
const { Product } = require('../dist/models/product.model');
const { ProductVariant } = require('../dist/models/variant.model');
const { Order } = require('../dist/models/order.model');
const { Transaction } = require('../dist/models/transaction.model');
let owner, other, store, foreign, category, product, variant, order, transaction, token, otherToken;
const sign = (user) =>
  jwt.sign({ id: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET);
const auth = (method, path, credential = token) =>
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
  owner = await User.create({
    email: 'merchant-one@example.test',
    name: 'Owner one',
    password: 'unused',
    role: 'admin',
    emailVerified: true,
  });
  other = await User.create({
    email: 'merchant-two@example.test',
    name: 'Owner two',
    password: 'unused',
    role: 'store_owner',
    emailVerified: true,
  });
  token = sign(owner);
  otherToken = sign(other);
  const a = await auth('post', '/stores').send({
    name: 'Owner one store',
    slug: 'owner-one',
    description: 'Only owner one',
  });
  assert.equal(a.status, 201, JSON.stringify(a.body));
  store = a.body.data;
  const b = await auth('post', '/stores', otherToken).send({
    name: 'Owner two store',
    slug: 'owner-two',
  });
  assert.equal(b.status, 201, JSON.stringify(b.body));
  foreign = b.body.data;
  category = await Category.create({
    storeId: foreign._id,
    name: 'Private collection',
    slug: 'private',
    isActive: false,
  });
  product = await Product.create({
    storeId: foreign._id,
    categoryId: category._id,
    name: 'Private product',
    slug: 'private-product',
    featuredImage: 'https://example.test/p.jpg',
    mrp: 100,
    sellingPrice: 100,
    stock: 10,
    isActive: false,
  });
  variant = await ProductVariant.create({
    productId: product._id,
    name: 'Private variant',
    sku: 'PRIVATE-SKU',
    price: 100,
    stock: 5,
    attributes: { Size: 'M' },
    isActive: false,
  });
  order = await Order.create({
    storeId: foreign._id,
    orderNumber: 'TENANT-PRIVATE',
    customer: { userId: other._id, email: other.email, name: 'Private buyer' },
    items: [],
    subtotal: 100,
    total: 100,
    status: 'pending',
    paymentStatus: 'pending',
  });
  transaction = await Transaction.create({
    storeId: foreign._id,
    orderId: order._id,
    razorpayOrderId: 'order_private',
    amount: 100,
  });
});
after(async () => {
  await closePlatformDatabase();
  await disconnectDB();
});
test('merchant listing and store settings never expose another owner, even legacy admin', async () => {
  const result = await auth('get', '/stores/admin');
  assert.equal(result.status, 200);
  assert.deepEqual(
    result.body.data.data.map((s) => s._id),
    [store._id]
  );
  assert.equal((await auth('get', `/stores/admin/${foreign._id}`)).status, 404);
  for (const [method, path, body] of [
    ['put', `/stores/${foreign._id}`, { name: 'Hijacked' }],
    ['patch', `/stores/${foreign._id}/toggle`, { isActive: false }],
    ['delete', `/stores/${foreign._id}`, {}],
    ['get', `/stores/${foreign._id}/stats`, {}],
  ])
    assert.equal((await auth(method, path).send(body)).status, 403, `${method} ${path}`);
});
test('orders, payments, customers, variants, uploads and drafts are isolated for admin merchants', async () => {
  for (const path of [
    `/orders/${order._id}`,
    `/orders/store/${foreign._id}`,
    `/orders?storeId=${foreign._id}`,
    `/transactions/${transaction._id}`,
    `/transactions/order/${order._id}`,
    `/transactions/store/${foreign._id}`,
    `/stores/${foreign._id}/customers`,
    `/stores/${foreign._id}/newsletter`,
    `/orders/${order._id}/shipment`,
    `/stores/${foreign._id}/pages/admin`,
  ])
    assert.equal((await auth('get', path)).status, 403, path);
  const listing = await auth('get', '/orders');
  assert.equal(listing.body.data.total, 0);
  const transactions = await auth('get', '/transactions');
  assert.equal(transactions.body.data.total, 0);
  assert.equal(
    (await auth('put', `/orders/${order._id}/status`).send({ status: 'confirmed' })).status,
    403
  );
  assert.equal(
    (await auth('post', '/payment/refund').send({ transactionId: transaction._id })).status,
    403
  );
  assert.equal(
    (await auth('put', `/variants/${variant._id}`).send({ name: 'Changed' })).status,
    403
  );
  assert.equal((await auth('get', `/stores/${foreign._id}/products/${product._id}`)).status, 404);
  assert.equal(
    (await auth('delete', `/media/${encodeURIComponent(`uploads/${other._id}/photo.jpg`)}`)).status,
    403
  );
  assert.equal((await auth('get', `/products/${product._id}/variants`)).status, 404);
});
test('one account can own multiple stores while duplicate slugs remain rejected atomically', async () => {
  const second = await auth('post', '/stores').send({
    name: 'Owner one second store',
    slug: 'owner-one-second',
    theme: { template: 'sanctuary' },
  });
  assert.equal(second.status, 201, JSON.stringify(second.body));
  assert.equal(await Page.countDocuments({ storeId: second.body.data._id }), 6);
  const owned = await auth('get', '/stores/admin');
  assert.equal(owned.status, 200);
  const ownedIds = owned.body.data.data.map((s) => s._id).sort();
  assert.deepEqual(ownedIds, [store._id, second.body.data._id].sort());

  const newcomer = await User.create({
    email: 'concurrent@example.test',
    name: 'New owner',
    password: 'unused',
    role: 'store_owner',
    emailVerified: true,
  });
  const credential = sign(newcomer);
  const results = await Promise.all(
    ['Shared shop A', 'Shared shop B'].map((name) =>
      auth('post', '/stores', credential).send({ name, slug: 'same-concurrent-slug' })
    )
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await Store.countDocuments({ slug: 'same-concurrent-slug' }), 1);
  const made = await Store.findOne({ slug: 'same-concurrent-slug' });
  assert.equal(await Page.countDocuments({ storeId: made._id }), 6);
});
test('onboarding creates editable basic pages and uses the owner email, never another business defaults', async () => {
  assert.equal(await Page.countDocuments({ storeId: store._id }), 6);
  assert.equal(store.commerce.supportEmail, owner.email);
  assert.equal(store.commerce.businessName, store.name);
  const shipping = await Page.findOne({ storeId: store._id, slug: 'shipping-policy' });
  const read = await auth('get', `/stores/${store._id}/pages/${shipping._id}`);
  assert.equal(read.status, 200);
  assert.ok(read.body.data.sections.length);
  const update = await auth('put', `/stores/${store._id}/pages/${shipping._id}`).send({
    sections: [
      {
        type: 'text_content',
        order: 0,
        isVisible: true,
        content: '<p>Our store shipping details</p>',
      },
    ],
  });
  assert.equal(update.status, 200);
  const publicPage = await request(app).get(
    `/api/v1/stores/${store._id}/pages/slug/shipping-policy`
  );
  assert.equal(publicPage.body.data.sections[0].content, '<p>Our store shipping details</p>');
});
test('storefront content persists, rejects foreign selections, and does not permit changing ownership', async () => {
  const sections = [
    {
      id: 'welcome',
      type: 'hero',
      title: 'An editable heading',
      isVisible: true,
      order: 0,
      eyebrow: 'Our independent shop',
      imageUrl: '/chai/kangra-garden.jpg',
    },
    {
      id: 'ritual',
      type: 'steps',
      title: 'A simple ritual',
      isVisible: false,
      order: 1,
      items: [{ title: 'First', text: 'Your own instructions' }],
    },
  ];
  const updated = await auth('put', `/stores/${store._id}`).send({
    homeSections: sections,
    theme: { template: 'chai' },
    owner: other._id,
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  const publicStore = await request(app).get('/api/v1/stores/slug/owner-one');
  assert.equal(publicStore.body.data.homeSections[0].title, 'An editable heading');
  assert.equal(publicStore.body.data.theme.template, 'chai');
  assert.equal((await Store.findById(store._id)).owner, owner._id);
  assert.equal(
    (
      await auth('put', `/stores/${store._id}`).send({
        homeSections: [
          {
            id: 'bad',
            type: 'featured_products',
            title: 'Invalid',
            order: 0,
            isVisible: true,
            productIds: [product._id],
          },
        ],
      })
    ).status,
    400
  );
  assert.equal(
    (
      await auth('put', `/stores/${store._id}`).send({
        homeSections: [{ ...sections[0], ctaLink: 'javascript:alert(1)' }],
      })
    ).status,
    400
  );
});
test('merchant registration fixes the role and Firebase exchange binds identity by verified email', async () => {
  const { issueOtp } = require('../dist/services/otp.service');
  const email = 'new-merchant@example.test';
  const otp = await issueOtp(email);
  const registered = await request(app)
    .post('/api/v1/users/merchant/register')
    .send({ email, name: 'Merchant', password: 'correct-password-123', otp, role: 'admin' });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.data.user.role, 'store_owner');
  const signed = jwt.sign(
    { userId: 'firebase-uid', email: owner.email, role: 'store_owner' },
    process.env.SESSION_SECRET
  );
  const exchange = await request(app)
    .post('/api/v1/users/merchant/session')
    .set('Cookie', `session=${signed}`);
  assert.equal(exchange.status, 200);
  assert.equal(exchange.body.data.user.id, owner._id);
  const stale = jwt.sign(
    { userId: owner._id, email: other.email, role: 'admin' },
    process.env.SESSION_SECRET
  );
  assert.equal(
    (await request(app).get('/api/v1/stores/admin').set('Cookie', `session=${stale}`)).status,
    401
  );
});
test('platform authentication is separate, registry contains owners and suspensions cannot be overridden by merchants', async () => {
  const bcrypt = require('bcryptjs');
  await platformDatabase().query(
    'INSERT INTO platform_administrator(id,email,name,password_hash) VALUES ($1,$2,$3,$4)',
    [
      'platform-test',
      'platform@example.test',
      'Platform',
      await bcrypt.hash('platform-password-123', 10),
    ]
  );
  assert.equal((await auth('get', '/platform/stores')).status, 401);
  const login = await request(app)
    .post('/api/v1/platform/auth/login')
    .send({ email: 'platform@example.test', password: 'platform-password-123' });
  assert.equal(login.status, 200);
  const platformToken = login.body.data.token;
  assert.equal((await auth('get', '/stores/admin', platformToken)).status, 401);
  const registry = await auth('get', '/platform/stores', platformToken);
  assert.equal(registry.status, 200);
  assert.equal(
    registry.body.data.find((row) => row.store_id === store._id).owner_email,
    owner.email
  );
  assert.equal(
    (await auth('patch', `/platform/stores/${store._id}`, platformToken).send({ isActive: false }))
      .status,
    200
  );
  assert.equal((await request(app).get(`/api/v1/stores/slug/${store.slug}`)).status, 404);
  await auth('patch', `/stores/${store._id}/toggle`).send({ isActive: true });
  assert.equal((await request(app).get(`/api/v1/stores/slug/${store.slug}`)).status, 404);
  assert.equal((await request(app).get(`/api/v1/stores/${store._id}/products`)).status, 403);
  assert.equal(
    (await auth('patch', `/platform/stores/${store._id}`, platformToken).send({ isActive: true }))
      .status,
    200
  );
  assert.equal((await request(app).get(`/api/v1/stores/slug/${store.slug}`)).status, 200);
  const audit = await platformDatabase().query('SELECT count(*)::int AS count FROM platform_audit');
  assert.ok(audit.rows[0].count >= 4);
});

test('pages reject foreign resource references and public variant lists remain usable', async () => {
  const page = await Page.findOne({ storeId: store._id, slug: 'about-us' });
  const section = {
    type: 'featured_products',
    title: 'Foreign products',
    order: 0,
    isVisible: true,
    productIds: [product._id],
  };
  assert.equal(
    (
      await auth('post', `/stores/${store._id}/pages`).send({
        title: 'Cross store',
        slug: 'cross-store',
        sections: [section],
      })
    ).status,
    400
  );
  assert.equal(
    (await auth('put', `/stores/${store._id}/pages/${page._id}`).send({ sections: [section] }))
      .status,
    400
  );
  assert.equal(
    (await auth('post', `/stores/${store._id}/pages/${page._id}/sections`).send(section)).status,
    400
  );
  await Product.updateOne({ _id: product._id }, { $set: { isActive: true } });
  await ProductVariant.updateOne({ _id: variant._id }, { $set: { isActive: true } });
  const variants = await request(app).get(`/api/v1/products/${product._id}/variants`);
  assert.equal(variants.status, 200);
  assert.equal(variants.body.data.length, 1);
});

test('banners connect atomically to the homepage, catalog and selected category',async()=>{
 const {Billboard}=require('../dist/models/billboard.model');
 const ownCategory=await Category.create({storeId:store._id,name:'Our tea',slug:'our-tea',isActive:true});
 const result=await auth('post',`/stores/${store._id}/billboards`).send({title:'Our new welcome',subtitle:'From our shop',imageUrl:'https://example.test/welcome.jpg',ctaText:'Browse tea',ctaLink:`/${store.slug}/products`,isActive:true,placements:{home:true,catalog:true,categoryIds:[ownCategory._id]}});
 assert.equal(result.status,201,JSON.stringify(result.body));const banner=result.body.data;
 const updated=await Store.findById(store._id);assert.ok(updated.homeSections.some(section=>section.billboardIds?.includes(banner._id)));assert.ok(updated.catalogSections.some(section=>section.billboardIds?.includes(banner._id)));
 const categoryPage=await Category.findById(ownCategory._id);assert.ok(categoryPage.pageSections.some(section=>section.billboardIds?.includes(banner._id)));
 const listed=await auth('get',`/stores/${store._id}/billboards`);const placement=listed.body.data.data.find(item=>item._id===banner._id).placements;assert.deepEqual(placement,{home:true,catalog:true,categoryIds:[ownCategory._id]});
 const changed=await auth('put',`/stores/${store._id}/billboards/${banner._id}`).send({title:'Edited once for every placement',imageUrl:'https://example.test/edited.jpg'});assert.equal(changed.status,200);
 const published=await request(app).get(`/api/v1/stores/${store._id}/billboards/${banner._id}`);assert.equal(published.body.data.title,'Edited once for every placement');assert.equal(published.body.data.imageUrl,'https://example.test/edited.jpg');
 await auth('put',`/stores/${store._id}/billboards/${banner._id}`).send({isActive:false});
 assert.equal((await request(app).get(`/api/v1/stores/${store._id}/billboards/${banner._id}`)).status,404);
 const publicLibrary=await request(app).get(`/api/v1/stores/${store._id}/billboards`);assert.ok(!publicLibrary.body.data.data.some(item=>item._id===banner._id));
 const privateLibrary=await auth('get',`/stores/${store._id}/billboards`);assert.ok(privateLibrary.body.data.data.some(item=>item._id===banner._id));
 const moved=await auth('put',`/stores/${store._id}/billboards/${banner._id}`).send({isActive:true,placements:{home:false,catalog:false,categoryIds:[ownCategory._id]}});assert.equal(moved.status,200);
 const final=await Store.findById(store._id);assert.ok(!final.homeSections.some(section=>section.billboardIds?.includes(banner._id)));assert.ok(!final.catalogSections.some(section=>section.billboardIds?.includes(banner._id)));
 const rejected=await auth('put',`/stores/${store._id}/billboards/${banner._id}`).send({title:'Must roll back',placements:{home:true,catalog:false,categoryIds:[category._id]}});assert.equal(rejected.status,400);assert.equal((await Billboard.findById(banner._id)).title,'Edited once for every placement');
 const before=await Billboard.countDocuments({storeId:store._id});const invalid=await auth('post',`/stores/${store._id}/billboards`).send({title:'Foreign page',imageUrl:'https://example.test/foreign.jpg',placements:{home:false,catalog:false,categoryIds:[category._id]}});assert.equal(invalid.status,400);assert.equal(await Billboard.countDocuments({storeId:store._id}),before);
});
test('category and catalog sections have independent visibility, order and tenant checks',async()=>{
 const ownCategory=await Category.findOne({storeId:store._id,slug:'our-tea'});const before=await Store.findById(store._id);
 const sections=[{id:'custom-heading',type:'page_heading',title:'Our category heading',isVisible:false,order:2},{id:'our-catalog',type:'catalog',title:'Products',isVisible:true,order:1,showFilters:false,showSorting:false,showProductCount:false}];
 assert.equal((await auth('put',`/stores/${store._id}/categories/${ownCategory._id}`).send({pageSections:sections})).status,200);
 const published=await request(app).get(`/api/v1/stores/${store._id}/categories/slug/our-tea`);assert.deepEqual(published.body.data.pageSections,sections);
 assert.deepEqual((await Store.findById(store._id)).homeSections,before.homeSections);
 assert.equal((await auth('put',`/stores/${store._id}`).send({catalogSections:sections})).status,200);
 const catalogStore=await request(app).get(`/api/v1/stores/slug/${store.slug}`);assert.deepEqual(catalogStore.body.data.catalogSections,sections);
 const foreignBanner=await require('../dist/models/billboard.model').Billboard.create({storeId:foreign._id,title:'Foreign banner',imageUrl:'https://example.test/foreign.jpg'});
 const bad=[{id:'banner',type:'banner',title:'Foreign selection',isVisible:true,order:0,billboardIds:[foreignBanner._id]}];
 assert.equal((await auth('put',`/stores/${store._id}/categories/${ownCategory._id}`).send({pageSections:bad})).status,400);
 assert.equal((await auth('put',`/stores/${store._id}`).send({catalogSections:bad})).status,400);
 assert.equal((await auth('put',`/stores/${store._id}`).send({homeSections:bad})).status,400);
 assert.equal((await auth('put',`/stores/${store._id}/categories/${category._id}`).send({pageSections:sections})).status,404);
 assert.equal((await auth('put',`/stores/${store._id}`).send({catalogSections:[...sections,{...sections[1],id:'duplicate-catalog'}]})).status,400);
});
