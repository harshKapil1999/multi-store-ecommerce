import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Coffee,
  Layers3,
  Leaf,
  Package,
  Paintbrush,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import { getSession } from '@/lib/session';
export const dynamic = 'force-dynamic';
export default async function LandingPage() {
  const session = await getSession();
  const start = session ? '/dashboard' : '/signup';
  return (
    <div className="merchant-landing">
      <header className="landing-header">
        <Link href="/" className="landing-logo">
          <span>
            <Store size={22} />
          </span>
          crabtile<small>MERCHANT</small>
        </Link>
        <nav aria-label="Main navigation">
          <a href="#your-store">Your storefront</a>
          <a href="#everyday">Built for your day</a>
          <a href="#getting-started">How it works</a>
        </nav>
        <div>
          <Link className="landing-signin" href={session ? '/dashboard' : '/login'}>
            {session ? 'Open dashboard' : 'Sign in'}
          </Link>
          <Link className="landing-button" href={start}>
            {session ? 'Your workspace' : 'Create your store'}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <span className="landing-eyebrow">
              <i /> FOR THE PEOPLE BEHIND INDEPENDENT BUSINESSES
            </span>
            <h1>
              A little shop.
              <br />A world of{' '}
              <br />
              <em>possibility.</em>
              <Sparkles className="landing-spark" size={35} />
            </h1>
            <p>
              You make something worth sharing.
              <br />
              We make it easier to bring it online.
            </p>
            <div className="landing-hero-actions">
              <Link className="landing-button" href={start}>
                {session ? 'Back to your store' : 'Let’s build your store'}
                <ArrowRight size={17} />
              </Link>
              <a href="#getting-started">
                See how it works
                <ChevronRight size={16} />
              </a>
            </div>
            <div className="landing-reassurance">
              <span>
                <Check size={14} />
                Your own storefront
              </span>
              <span>
                <Check size={14} />
                Made for everyday business
              </span>
            </div>
          </div>
          <div
            className="landing-hero-visual"
            aria-label="Illustrative preview of a merchant store"
          >
            <div className="landing-orbit landing-orbit-one" />
            <div className="landing-orbit landing-orbit-two" />
            <div className="landing-workspace">
              <div className="landing-preview-top">
                <span className="landing-preview-dot" />
                <span className="landing-preview-dot" />
                <span className="landing-preview-dot" />
                <span className="landing-preview-address">
                  <Store size={11} /> your-store.crabtile
                </span>
              </div>
              <div className="landing-preview-nav">
                <span>
                  the little store<span>✳</span>
                </span>
                <div>
                  Our collection <ShoppingBag size={14} />
                </div>
              </div>
              <div className="landing-preview-hero">
                <span>THOUGHTFULLY MADE. HAPPILY SHARED.</span>
                <h2>
                  Good things.
                  <br />
                  <em>Every day.</em>
                </h2>
                <span className="landing-preview-shop">
                  Explore the collection <ArrowRight size={12} />
                </span>
                <div className="landing-preview-sun" />
                <div className="landing-illustration-pot">
                  <i />
                  <i />
                  <i />
                  <span />
                </div>
                <div className="landing-illustration-tin">
                  <Leaf size={27} />
                  <span>
                    DAILY
                    <br />
                    RITUAL
                  </span>
                  <small>LOOSE LEAF TEA</small>
                </div>
                <div className="landing-illustration-cup">
                  <Coffee size={42} />
                </div>
              </div>
              <div className="landing-preview-products">
                <div>
                  <i className="landing-product-art art-one">
                    <Leaf size={24} />
                  </i>
                  <span>A little ritual</span>
                  <small>Made with care</small>
                </div>
                <div>
                  <i className="landing-product-art art-two">
                    <Coffee size={26} />
                  </i>
                  <span>Your everyday favourite</span>
                  <small>A moment for you</small>
                </div>
                <div>
                  <i className="landing-product-art art-three">
                    <ShoppingBag size={24} />
                  </i>
                  <span>Something lovely</span>
                  <small>Picked by you</small>
                </div>
              </div>
            </div>
            <div className="landing-float landing-order-float">
              <span>
                <CheckCheck size={20} />
              </span>
              <div>
                <strong>A new order. A happy moment.</strong>
                <small>All the details, right in your dashboard.</small>
              </div>
            </div>
            <div className="landing-float landing-edit-float">
              <Paintbrush size={18} />
              <span>A storefront that feels like you.</span>
            </div>
            <span className="landing-preview-label">AN ILLUSTRATION OF WHAT’S POSSIBLE</span>
          </div>
        </section>
        <div className="landing-feature-rail">
          <span>
            <Store size={20} />
            Your brand, front and centre
          </span>
          <span>
            <Package size={20} />
            Your products, beautifully presented
          </span>
          <span>
            <Layers3 size={20} />
            Your business, in one place
          </span>
        </div>
        <section id="your-store" className="landing-story-section">
          <div className="landing-section-heading">
            <span className="landing-eyebrow">MORE YOU. LESS TO FIGURE OUT.</span>
            <h2>
              Make it feel
              <br />
              like <em>your shop.</em>
            </h2>
            <p>
              From your first welcome to your favourite products, give every corner of your online
              store a little personality.
            </p>
          </div>
          <div className="landing-editor-demo">
            <div className="landing-demo-heading">
              <span>
                <Paintbrush size={17} />
                Your storefront
              </span>
              <span className="landing-demo-saved">
                <Check size={12} />
                Saved
              </span>
            </div>
            {[
              { icon: Store, label: 'A warm welcome', detail: 'Your banner, your story' },
              {
                icon: Package,
                label: 'Your favourite products',
                detail: 'Show the things you love',
              },
              { icon: Leaf, label: 'A little about you', detail: 'Give your business a voice' },
            ].map((item, index) => (
              <div key={item.label} className="landing-demo-section">
                <span>0{index + 1}</span>
                <item.icon size={18} />
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </div>
                <Check size={15} />
              </div>
            ))}
            <div className="landing-demo-note">
              <Sparkles size={15} />
              Add a section. Move it around. Make it yours.
            </div>
          </div>
        </section>
        <section id="everyday" className="landing-everyday">
          <div className="landing-centred-heading">
            <span className="landing-eyebrow">BEHIND EVERY LOVELY SHOP, A BUSY PERSON.</span>
            <h2>
              A little less admin.
              <br />
              <em>A little more possibility.</em>
            </h2>
          </div>
          <div className="landing-benefits">
            {[
              {
                icon: Package,
                title: 'A home for your products.',
                copy: 'Photos, prices, variants and stock. Keep your collection clear and ready to shop.',
                number: '01',
              },
              {
                icon: ShoppingBag,
                title: 'Take care of every order.',
                copy: 'See what’s been ordered, follow payments and keep customers updated from one dashboard.',
                number: '02',
              },
              {
                icon: Paintbrush,
                title: 'Keep things feeling fresh.',
                copy: 'Change banners, arrange page sections and share your story whenever inspiration strikes.',
                number: '03',
              },
            ].map((item) => (
              <article key={item.title}>
                <span className="landing-benefit-number">{item.number}</span>
                <item.icon size={26} />
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="getting-started" className="landing-start">
          <div className="landing-section-heading">
            <span className="landing-eyebrow">THE NEXT CHAPTER STARTS SMALL.</span>
            <h2>
              From an idea
              <br />
              to <em>“we’re open.”</em>
            </h2>
            <Link className="landing-button" href={start}>
              {session ? 'Open your store' : 'Start your store'}
              <ArrowRight size={16} />
            </Link>
          </div>
          <ol>
            {[
              {
                title: 'Make yourself at home.',
                copy: 'Create your merchant account and tell us a little about your business.',
              },
              {
                title: 'Add your own touch.',
                copy: 'Your basic pages are ready. Add products, choose your banners and make the storefront yours.',
              },
              {
                title: 'Share it with the world.',
                copy: 'Review your details, open your store and send customers your new shop link.',
              },
            ].map((item, index) => (
              <li key={item.title}>
                <span>0{index + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="landing-final">
          <span className="landing-eyebrow">HERE’S TO YOUR NEXT CHAPTER.</span>
          <h2>
            Your business deserves
            <br />
            <em>a lovely place online.</em>
          </h2>
          <Link className="landing-button" href={start}>
            {session ? 'Go to your dashboard' : 'Create your store'}
            <ArrowUpRight size={16} />
          </Link>
          <p>One account. One store. Something entirely yours.</p>
        </section>
      </main>
      <footer className="landing-footer">
        <Link href="/" className="landing-logo">
          <Store size={21} />
          crabtile<small>MERCHANT</small>
        </Link>
        <span>Made for the people behind independent businesses.</span>
        <div>
          <Link href="/login">Merchant sign in</Link>
          <Link href="/platform">Platform administration</Link>
        </div>
        <small>© {new Date().getFullYear()} Crabtile</small>
      </footer>
    </div>
  );
}
