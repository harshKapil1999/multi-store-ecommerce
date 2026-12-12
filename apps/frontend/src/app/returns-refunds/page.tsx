import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { PolicyPage } from '@/components/policies/PolicyPage';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('Returns & refunds', 'Returns & refunds for shopping with Crabtile in India.', '/returns-refunds');
export default function Page() {
  return (
    <main id="main-content">
      <PolicyPage slug="returns-refunds" settings={DEFAULT_COMMERCE_SETTINGS} />
    </main>
  );
}
