import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { PolicyPage } from '@/components/policies/PolicyPage';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('Terms & conditions', 'Terms & conditions for shopping with Crabtile in India.', '/terms-and-conditions');
export default function Page() {
  return (
    <main id="main-content">
      <PolicyPage slug="terms-and-conditions" settings={DEFAULT_COMMERCE_SETTINGS} />
    </main>
  );
}
