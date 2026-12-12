import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { PolicyPage } from '@/components/policies/PolicyPage';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('Privacy policy', 'Privacy policy for shopping with Crabtile in India.', '/privacy-policy');
export default function Page() {
  return (
    <main id="main-content">
      <PolicyPage slug="privacy-policy" settings={DEFAULT_COMMERCE_SETTINGS} />
    </main>
  );
}
