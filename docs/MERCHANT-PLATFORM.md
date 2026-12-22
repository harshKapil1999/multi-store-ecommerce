# Merchant stores and platform administration

A verified merchant account can create and manage multiple isolated stores from
one workspace. The legacy `admin` commerce role is a merchant role; it does not
bypass ownership checks. Store owners cannot read another owner’s draft content,
orders, payments, customer list, uploads or settings. Public, published catalog
records remain accessible to shoppers.

## Sign up and onboarding

Open `/signup` in the admin app. Email signup requires a six digit verification
code and a password of at least 12 characters. Verified Google/Firebase identities
are exchanged for a canonical commerce user by email; the Firebase UID is not
used as the store owner ID. Existing verified users keep their store ownership.

Store creation provisions a store and six essential information pages in one
serializable transaction with a unique index on `store.slug` (migration
`0007_multi_store_per_owner` drops the earlier single-store owner cap). Store
settings, collections, products, inventory, checkout, orders and content remain
scoped by store ID. The admin switcher only selects stores returned by the
authenticated owner endpoint and clears the query cache on auth changes.

## Storefront editing

`/dashboard/storefront` has a page selector for the homepage, all-products page,
and each collection. Each page has its own saved sections, order and visibility.
The editor controls product selections, imagery, copy, navigation, announcement
and footer links. Catalog sections also control filters, sorting and result counts.
The editorial Chai template reads the same persisted settings as the editor.
The classic template uses configured navigation/footer and home sections too.
Product cards read live catalog photos, descriptions, pack sizes and prices.
`/dashboard/billboards` is the shared image/banner library. Banner forms can assign
a banner to home, all-products and collection pages. Section pickers select and
order those same records; the story section uses a library image while keeping
its own story text. Hidden or deleted banners never display a legacy image in
their place. The API validates every section reference against its store.

Migration `0005_page_sections_and_banners` adds page layouts and converts existing
Chai hero/story images into store-owned library records without changing the
published layout. Legacy image fields remain for safe rolling deployments;
new storefronts always give explicit library references precedence. Selecting
a banner in the editor removes the legacy image field when the page is saved.

`/dashboard/pages` edits information pages and policy content. New policy pages
start with store-specific templates based on business/shipping settings. Saving
custom content overrides that template. Published pages marked as the homepage
are rendered at the store root. Storefront sections are used otherwise.

Cash on delivery and online payment availability can be changed per store in
store settings. The API enforces those settings. Palampur Chai retains its
existing cash-on-delivery launch configuration.

## Separate platform database

The commerce database holds tenant commerce records. A separate PostgreSQL
**database**, configured with `PLATFORM_DATABASE_URL`, holds platform administrator
credentials, a store/owner registry and management audit events. The production
platform runtime has its own database login. Customer orders and payment details
are not copied into the platform registry. The registry refreshes from commerce
when a platform administrator lists stores; commerce remains the source of truth.

Platform administrators sign in at `/platform`. Authentication uses its own
HTTP-only cookie, JWT audience and `PLATFORM_JWT_SECRET`. Merchant sessions and
platform tokens are not interchangeable. The platform secret must differ from
both merchant signing secrets. Platform administrators can view owners and
suspend/restore stores; merchants cannot override platform suspension.
Cross-database management writes record an intent and a successful outcome; a
subsequent registry refresh reconciles an interrupted operation.

Initialize a separate database and administrator:

```sh
pnpm --filter @repo/backend build
pnpm --filter @repo/backend platform:setup -- --create-admin
```

Supply `PLATFORM_DATABASE_URL`, `PLATFORM_JWT_SECRET`, `PLATFORM_ADMIN_EMAIL`,
`PLATFORM_ADMIN_PASSWORD`, and optionally `PLATFORM_ADMIN_NAME` through the
runtime environment. The first two remain runtime settings. Remove the initial
administrator password from runtime configuration after provisioning. There is
no public platform signup or elevation from merchant accounts.

## Existing production migration

1. `scripts/remove-nike-store.cjs --apply` backs up Nike privately and removes
   only `nike-store` after checking that it has the same owner as the active
   Palampur Chai store. It verifies the Chai record and catalog are unchanged.
2. Apply migration `0004_merchant_platform` after resolving duplicate owners. It
   adds the owner constraint and platform suspension state, persists the existing
   Chai design as editable content, and backfills missing basic pages. It does
   not touch product pricing, variants or stock.
3. `scripts/prepare-platform-database.cjs --apply` provisions a separate database
   and login on the existing PostgreSQL server. It writes administrator recovery
   credentials only under the ignored `.local-backups/merchant-release` directory.
4. Configure production secrets using `scripts/deploy-backend.cjs
   --configure-platform`, then deploy a verified backend image with
   `--enable-platform`. Deploy both Next.js applications after verification.

## Validation

`apps/backend/tests/tenancy.test.cjs` checks both commerce roles against cross-store
reads and writes, concurrent onboarding, the SQL owner constraint, page ownership,
editable storefront content, canonical sign in, and platform session/suspension
isolation. It also checks atomic banner placement, inactive banner visibility,
independent category/catalog layouts, and rejection of foreign section references.
Run tests only against disposable databases:

```sh
TEST_DATABASE_URL=postgresql://localhost/commerce_test \
TEST_PLATFORM_DATABASE_URL=postgresql://localhost/platform_test \
pnpm --filter @repo/backend test
```

SaaS billing, subscriptions and custom domain provisioning are future platform
features. This change provides the account, tenant, content and control-plane
foundation without introducing subscription charges.
