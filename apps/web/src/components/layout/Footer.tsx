import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Facebook, Instagram, Twitter, Loader2, ShieldCheck, Gem, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import InstallAppButton from '../common/InstallAppButton';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { newsletterService } from '../../services/newsletterService';
import { errorMessage } from '../../lib/api';
import { openConsentSettings } from '../../lib/consent';

// ============================================
// PINTEREST ICON (inline SVG — lucide doesn't ship one)
// ============================================
const PinterestIcon = ({ size = 16, className = '' }: { size?: number; className?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.223.083.344-.091.379-.293 1.194-.333 1.361-.052.218-.173.265-.4.159-1.492-.694-2.424-2.875-2.424-4.626 0-3.769 2.739-7.229 7.895-7.229 4.145 0 7.367 2.954 7.367 6.902 0 4.118-2.597 7.43-6.2 7.43-1.211 0-2.35-.63-2.739-1.374l-.745 2.84c-.27 1.04-1 2.343-1.488 3.137C9.05 23.86 10.492 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
  </svg>
);

// ============================================
// SOCIAL LINKS — update hrefs to your profiles
// ============================================
const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: 'https://facebook.com/luxejewels',
    Icon: Facebook,
  },
  {
    name: 'Instagram',
    href: 'https://instagram.com/luxejewels',
    Icon: Instagram,
  },
  {
    name: 'Twitter',
    href: 'https://twitter.com/luxejewels',
    Icon: Twitter,
  },
  {
    name: 'Pinterest',
    href: 'https://pinterest.com/luxejewels',
    Icon: PinterestIcon,
  },
];

const TRUST = [
  { Icon: ShieldCheck, label: 'BIS hallmarked gold with HUID' },
  { Icon: Gem, label: 'Certified diamonds' },
  { Icon: Truck, label: 'Free insured shipping' },
];

const Footer = () => {
  const year = new Date().getFullYear();
  const { payment, grievance, analytics } = useStoreSettings() as ReturnType<typeof useStoreSettings> & { analytics?: { gtmId?: string } };
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [joined, setJoined] = useState(false);

  const subscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return toast.error('Please enter a valid email');
    setSending(true);
    try {
      await newsletterService.subscribe(email.trim());
      setJoined(true);
      setEmail('');
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't add you just now. Please try again."));
    } finally {
      setSending(false);
    }
  };

  const payWith = [
    ...(payment?.razorpayEnabled !== false ? ['UPI', 'Visa', 'Mastercard', 'RuPay', 'Net banking'] : []),
    ...(payment?.codEnabled ? ['Cash on delivery'] : []),
  ];

  const sections = [
    {
      title: 'Shop',
      links: [
        { label: 'All Jewellery', to: '/products' },
        { label: 'New Arrivals', to: '/products?sort=newest' },
        { label: 'Best Sellers', to: '/products?sort=popularity' },
        { label: 'Collections', to: '/collections' }
      ]
    },
    {
      title: 'Categories',
      links: [
        { label: 'Rings', to: '/products?category=rings' },
        { label: 'Necklaces', to: '/products?category=necklaces' },
        { label: 'Earrings', to: '/products?category=earrings' },
        { label: 'Bracelets', to: '/products?category=bracelets' }
      ]
    },
    {
      title: 'Client Care',
      links: [
        { label: 'Contact', to: '/contact' },
        { label: 'FAQ', to: '/faq' },
        { label: 'Shipping & Returns', to: '/shipping' },
        { label: 'Grievance Officer', to: '/grievance' },
        { label: 'Size Guide', to: '/size-guide' },
        { label: 'Jewellery Care', to: '/care' }
      ]
    },
    {
      title: 'Company',
      links: [
        { label: 'Our Story', to: '/about' },
        { label: 'Sustainability', to: '/sustainability' },
        { label: 'Certifications', to: '/certifications' },
        { label: 'Press', to: '/press' }
      ]
    }
  ];

  return (
    <footer
      className="relative mt-auto overflow-hidden bg-obsidian-950 text-obsidian-100 border-t border-obsidian-700"
    >
      {/* Newsletter */}
      <div className="relative border-b border-obsidian-700">
        <div className="container-lux py-20">
          <div className="relative max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <div>
                <p className="eyebrow mb-3">
                  Newsletter
                </p>
                <h3 className="font-serif text-3xl md:text-4xl text-obsidian-50 leading-tight mb-3">
                  Be the first <br />
                  <span className="text-obsidian-400 font-normal">to know.</span>
                </h3>
                <p className="text-obsidian-400 text-sm leading-relaxed">
                  Exclusive previews, private sales, and stories from our atelier.
                </p>
              </div>
              {joined ? (
                <p role="status" className="text-sm text-obsidian-200 leading-relaxed">
                  <span className="block font-serif text-xl text-obsidian-50 mb-1">You're on the list.</span>
                  Look out for a welcome email. Every email has an unsubscribe link.
                </p>
              ) : (
                <form onSubmit={subscribe} noValidate>
                  <div className="flex gap-3">
                    <label htmlFor="newsletter-email" className="sr-only">Email address</label>
                    <input
                      id="newsletter-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="input-glass flex-1"
                      aria-describedby="newsletter-consent"
                    />
                    <button type="submit" className="btn-liquid-gold px-6" aria-label="Subscribe" disabled={sending}>
                      {sending ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
                    </button>
                  </div>
                  <p id="newsletter-consent" className="mt-3 text-xs text-obsidian-500 leading-relaxed">
                    By subscribing you agree to receive emails from us. Unsubscribe at any time. See our{' '}
                    <Link to="/privacy" className="underline underline-offset-2 hover:text-obsidian-50">privacy policy</Link>.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="relative container-lux py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10">
          {/* Brand */}
          <div className="col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 min-h-[44px] mb-6 group">
              <span className="font-serif text-3xl font-bold">
                <span className="text-obsidian-50">Luxe</span>
                <span className="text-gradient-gold">Jewels</span>
              </span>
            </Link>
            <p className="text-obsidian-400 text-sm leading-relaxed max-w-sm mb-8">
              Since 1995, we've crafted jewellery that celebrates life's most precious
              moments — each piece responsibly sourced, meticulously made, and designed to last forever.
            </p>

            {/* Socials — real icons */}
            <div className="flex gap-3">
              {SOCIAL_LINKS.map(({ name, href, Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  title={name}
                  className="group w-11 h-11 flex items-center justify-center rounded-full
                             border border-obsidian-700 hover:border-obsidian-50"
                >
                  <Icon
                    size={16}
                    className="text-obsidian-400 group-hover:text-obsidian-50"
                  />
                </a>
              ))}
            </div>
          </div>

          {/* Link Sections */}
          {sections.map((section) => (
            <div key={section.title}>
              <h4 className="eyebrow mb-5">
                {section.title}
              </h4>
              <ul className="space-y-0.5 lg:space-y-3">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-obsidian-400 hover:text-obsidian-50 hover:underline underline-offset-4 inline-flex items-center min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Trust, ways to pay and the grievance officer (Consumer Protection (E-Commerce) Rules 2020) */}
        <div className="mt-16 pt-8 border-t border-obsidian-700 grid gap-8 md:grid-cols-3">
          <ul className="space-y-2" aria-label="Our promise">
            {TRUST.map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-2.5 text-sm text-obsidian-300">
                <Icon size={16} className="text-gold-400 shrink-0" aria-hidden="true" /> {label}
              </li>
            ))}
          </ul>
          {payWith.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Ways to pay</p>
              <ul className="flex flex-wrap gap-2" aria-label="Ways to pay">
                {payWith.map((p) => (
                  <li key={p} className="px-2.5 py-1 rounded border border-obsidian-700 text-xs text-obsidian-300">{p}</li>
                ))}
              </ul>
            </div>
          )}
          {grievance?.name && (
            <div data-testid="footer-grievance">
              <p className="eyebrow mb-3">Grievance officer</p>
              <p className="text-sm text-obsidian-200">{grievance.name}{grievance.designation ? `, ${grievance.designation}` : ''}</p>
              {grievance.email && (
                <a href={`mailto:${grievance.email}`} className="block text-sm text-obsidian-400 hover:text-obsidian-50 hover:underline underline-offset-4 mt-1">{grievance.email}</a>
              )}
              {grievance.phone && <p className="text-sm text-obsidian-400 mt-1">{grievance.phone}</p>}
              <Link to="/grievance" className="inline-block text-xs text-gold-500 hover:text-gold-400 mt-2">How we handle complaints</Link>
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-8 border-t border-obsidian-700">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-obsidian-500">
              © {year} LuxeJewels. All rights reserved.
            </p>
            <InstallAppButton />
            <div className="flex gap-7 text-xs text-obsidian-500">
              <Link to="/privacy" className="inline-flex items-center min-h-[44px] px-1 hover:text-obsidian-50 hover:underline underline-offset-4">Privacy</Link>
              <Link to="/terms" className="inline-flex items-center min-h-[44px] px-1 hover:text-obsidian-50 hover:underline underline-offset-4">Terms</Link>
              <Link to="/shipping" className="inline-flex items-center min-h-[44px] px-1 hover:text-obsidian-50 hover:underline underline-offset-4">Shipping</Link>
              <Link to="/grievance" className="inline-flex items-center min-h-[44px] px-1 hover:text-obsidian-50 hover:underline underline-offset-4">Grievances</Link>
              {analytics?.gtmId && (
                <button type="button" onClick={openConsentSettings} className="inline-flex items-center min-h-[44px] px-1 hover:text-obsidian-50 hover:underline underline-offset-4">Cookie settings</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;