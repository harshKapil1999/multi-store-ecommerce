import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { PolicyPage } from '@/components/policies/PolicyPage';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('About Crabtile', 'About Crabtile for shopping with Crabtile in India.', '/about-us');
export default function Page() {
  return (
    <main id="main-content">
      <PolicyPage slug="about-us" settings={DEFAULT_COMMERCE_SETTINGS} />
    </main>
  );
}
