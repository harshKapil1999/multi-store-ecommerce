import type { Store } from '@repo/types';

export type PageTemplate = {
  title: string;
  slug: string;
  description: string;
  content: string;
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildStorePageTemplates(store?: Store | null): Record<'privacy' | 'terms' | 'returns' | 'shipping', PageTemplate> {
  const storeName = escapeHtml(store?.commerce?.businessName || store?.name || 'this store');
  const supportEmail = escapeHtml(store?.commerce?.supportEmail || 'support@example.com');
  const returnDays = store?.commerce?.returnDays ?? 7;
  const refundDays = store?.commerce?.refundDays ?? 7;
  const processingDays = store?.commerce?.processingDays ?? 2;
  const minDays = store?.commerce?.deliveryMinDays ?? 3;
  const maxDays = store?.commerce?.deliveryMaxDays ?? 7;

  return {
    privacy: {
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      description: 'How customer information is collected, used, retained, and protected.',
      content: `<h2>Privacy Policy</h2><p>This policy explains how ${storeName} collects, uses, and protects personal information when customers browse the website, create an account, or place an order.</p><h3>Information we collect</h3><ul><li>Contact and delivery information provided during checkout.</li><li>Order, payment status, and customer-support history.</li><li>Technical information required for security and reliable operation.</li></ul><h3>How information is used</h3><p>Information is used to fulfil orders, provide customer support, prevent fraud, comply with legal obligations, and improve the shopping experience.</p><h3>Payments</h3><p>Payments are processed by the configured payment provider. ${storeName} does not receive or store complete card details.</p><h3>Your choices &amp; contact</h3><p>Customers may request access, correction, or deletion of eligible personal information by contacting <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>`,
    },
    terms: {
      title: 'Terms & Conditions',
      slug: 'terms-and-conditions',
      description: 'Terms governing use of the storefront and purchases.',
      content: `<h2>Terms &amp; Conditions</h2><p>These terms apply to use of ${storeName} and to orders placed through it. By placing an order, the customer agrees to these terms.</p><h3>Products and pricing</h3><p>Product descriptions, availability, and prices may change. If a pricing or availability error affects an order, the store may cancel the affected item and issue the applicable refund.</p><h3>Orders &amp; payment</h3><p>An order is accepted when confirmed by ${storeName}. Online payments are processed by the configured payment provider, and cash-on-delivery availability depends on store settings.</p><h3>Contact</h3><p>Questions can be sent to <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>`,
    },
    returns: {
      title: 'Returns & Refunds',
      slug: 'returns-refunds',
      description: 'Eligibility, process, and timing for returns and refunds.',
      content: `<h2>Returns &amp; Refunds</h2><h3>Return eligibility</h3><p>Eligible return requests may be submitted within ${returnDays} days of delivery. Returned products should be unused, in original condition, and include original packaging unless applicable law requires otherwise.</p><h3>How to request a return</h3><p>Email <a href="mailto:${supportEmail}">${supportEmail}</a> with your order number, item, and reason for the request.</p><h3>Refund timing</h3><p>Approved refunds are sent to the original payment method within ${refundDays} business days after verification.</p>`,
    },
    shipping: {
      title: 'Shipping Policy',
      slug: 'shipping-policy',
      description: 'Processing times, shipping charges, and delivery estimates.',
      content: `<h2>Shipping Policy</h2><p>Orders placed at ${storeName} are dispatched within ${processingDays} business days. Estimated delivery time is ${minDays}–${maxDays} business days after dispatch depending on your delivery PIN code.</p><p>For delivery questions, contact <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>`,
    },
  };
}

export const PAGE_TEMPLATES: Record<'privacy' | 'terms' | 'returns' | 'shipping', PageTemplate> =
  buildStorePageTemplates();
