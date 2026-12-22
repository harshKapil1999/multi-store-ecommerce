import { sql } from 'drizzle-orm';
import { startSession } from '../config/database';
import { Store } from '../models/store.model';
import { Page } from '../models/page.model';
import { AppError } from '../middleware/error-handler';
import { DEFAULT_COMMERCE_SETTINGS, DEFAULT_HOME_SECTIONS } from '@repo/types';
import type { CreateStoreInput } from '../validators/store.schema';

export function basicStorePages(storeId: string, name: string) {
  return [
    {
      title: `About ${name}`,
      slug: 'about-us',
      text: `Welcome to ${name}. Explore our collections and find something you love.`,
    },
    {
      title: 'Contact us',
      slug: 'contact',
      text: 'For product questions or help with your order, use the support email and business details shown in our store footer.',
    },
    { title: 'Shipping & delivery', slug: 'shipping-policy' },
    { title: 'Returns & refunds', slug: 'returns-refunds' },
    { title: 'Privacy policy', slug: 'privacy-policy' },
    { title: 'Terms & conditions', slug: 'terms-and-conditions' },
  ].map((page) => ({
    storeId,
    title: page.title,
    slug: page.slug,
    isPublished: true,
    isHomePage: false,
    sections: page.text
      ? [
          {
            type: 'text_content',
            order: 0,
            isVisible: true,
            content: `<p>${escapeHtml(page.text)}</p>`,
          },
        ]
      : [],
  }));
}
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!
  );
}

// The slug advisory lock and SQL unique index protect against concurrent duplicate slugs.
// Store creation and all starter pages commit together or roll back together.
export async function provisionStore(user: { id: string; email: string }, input: CreateStoreInput) {
  const session = await startSession();
  try {
    return await session.withTransaction(async () => {
      await session.db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${input.slug}))`);
      if (await Store.findOne({ slug: input.slug }).session(session))
        throw new AppError('This store address is already taken.', 409);
      if (
        input.homeBillboards?.length ||
        input.homeSections?.some(
          (section) => section.productIds?.length || section.categoryIds?.length || section.billboardIds?.length
        )
      )
        throw new AppError('Add products, collections and banners after creating your store.', 400);
      if (input.catalogSections?.some(section => section.productIds?.length || section.categoryIds?.length || section.billboardIds?.length)) throw new AppError('Add catalog content after creating your store.', 400);
      const commerce = input.commerce || {
        ...DEFAULT_COMMERCE_SETTINGS,
        businessName: input.name,
        supportEmail: user.email,
        businessAddress: '',
      };
      const base = `/${input.slug}`;
      const pages = basicStorePages('', input.name);
      const defaultTheme =
        input.theme?.template === 'sanctuary'
          ? {
              primaryColor: '#2c1810',
              secondaryColor: '#faf5ec',
              fontFamily: 'Cormorant Garamond',
            }
          : input.theme?.template === 'chai'
            ? {
                primaryColor: '#173e35',
                secondaryColor: '#f7f4ec',
                fontFamily: 'Georgia',
              }
            : {
                primaryColor: '#173e35',
                secondaryColor: '#f7f4ec',
                fontFamily: 'Arial',
              };
      const store = await Store.create(
        {
          ...input,
          owner: user.id,
          isActive: input.isActive ?? true,
          commerce,
          theme: {
            ...defaultTheme,
            ...input.theme,
          },
          homeSections: input.homeSections ?? [{ id: 'welcome', type: 'hero', title: input.name, subtitle: input.description || '', buttonLabel: 'Shop all products', ctaLink: `${base}/products`, isVisible: true, order: 0 }, ...DEFAULT_HOME_SECTIONS.map(section => ({...section, order: section.order + 1}))],
          navigation: input.navigation ?? [
            { label: 'Shop all', href: `${base}/products` },
            { label: 'Our story', href: `${base}/about-us` },
            { label: 'Contact', href: `${base}/contact` },
          ],
          footer: input.footer ?? {
            sections: [
              {
                title: 'Customer care',
                links: pages.map((page) => ({ label: page.title, href: `${base}/${page.slug}` })),
              },
            ],
            copyright: `© ${input.name}`,
            bottomLinks: [],
          },
        },
        { session }
      );
      await Page.create(
        pages.map((page) => ({ ...page, storeId: store._id })),
        { session }
      );
      return store;
    });
  } finally {
    await session.endSession();
  }
}
