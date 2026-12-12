import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { PolicyPage } from '@/components/policies/PolicyPage';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('Contact us', 'Contact us for shopping with Crabtile in India.', '/contact');
export default function Page() {
  return (
    <main id="main-content">
      <PolicyPage slug="contact" settings={DEFAULT_COMMERCE_SETTINGS} />
    </main>
  );
}
