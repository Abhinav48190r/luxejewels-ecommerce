import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Facebook, Instagram, Twitter } from 'lucide-react';
import toast from 'react-hot-toast';

// ============================================
// PINTEREST ICON (inline SVG — lucide doesn't ship one)
// ============================================
const PinterestIcon = ({ size = 16, className = '' }) => (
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

const Footer = () => {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const subscribe = (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Please enter a valid email');
    toast.success('You are on the list — welcome to LuxeJewels');
    setEmail('');
  };

  const sections = [
    {
      title: 'Shop',
      links: [
        { label: 'All Jewelry', to: '/products' },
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
        { label: 'Shipping & Returns', to: '/shipping' },
        { label: 'Size Guide', to: '/size-guide' },
        { label: 'Jewelry Care', to: '/care' }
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
      className="on-dark relative mt-auto overflow-hidden bg-[#050505] text-[#E5E5E5]"
      style={{ colorScheme: 'dark' }}
    >
      {/* Decorative glow orbs */}
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/20 -top-40 -left-40" aria-hidden="true" />
      <div className="glow-orb w-[400px] h-[400px] bg-champagne-500/10 bottom-0 right-0" aria-hidden="true" />

      {/* Newsletter */}
      <div className="relative border-b border-white/5">
        <div className="container-lux py-20">
          <div
            className="relative overflow-hidden rounded-2xl p-10 md:p-14 max-w-4xl mx-auto backdrop-blur-xl"
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.37)',
            }}
          >
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-400 mb-3">
                  Newsletter
                </p>
                <h3 className="font-serif text-3xl md:text-4xl text-[#F5F5F5] leading-tight mb-3">
                  Be the first <br />
                  <span className="text-gradient-gold italic font-normal">to know.</span>
                </h3>
                <p className="text-[#A6A6A6] text-sm leading-relaxed">
                  Exclusive previews, private sales, and stories from our atelier.
                </p>
              </div>
              <form className="flex gap-3" onSubmit={subscribe} noValidate>
                <label htmlFor="newsletter-email" className="sr-only">Email address</label>
                <input
                  id="newsletter-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="flex-1 px-4 py-3 rounded-xl transition-all duration-300 text-[#F5F5F5] placeholder-[#8C8C8C] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                />
                <button
                  type="submit"
                  className="btn-liquid-gold px-6"
                  aria-label="Subscribe"
                >
                  <ArrowRight size={18} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="relative container-lux py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10">
          {/* Brand */}
          <div className="col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 mb-6 group">
              <span className="font-serif text-3xl font-bold">
                <span className="text-[#F5F5F5]">Luxe</span>
                <span className="text-gradient-gold">Jewels</span>
              </span>
            </Link>
            <p className="text-[#A6A6A6] text-sm leading-relaxed max-w-sm mb-8">
              Since 1995, we've crafted jewelry that celebrates life's most precious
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
                  className="group w-10 h-10 flex items-center justify-center rounded-full
                             border border-white/10 bg-white/[0.03]
                             hover:border-gold-400/60 hover:bg-gold-400/10
                             hover:shadow-gold-glow transition-all duration-500"
                >
                  <Icon
                    size={16}
                    className="text-[#A6A6A6] group-hover:text-gold-300 transition-colors duration-300"
                  />
                </a>
              ))}
            </div>
          </div>

          {/* Link Sections */}
          {sections.map((section) => (
            <div key={section.title}>
              <h4 className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold-400 mb-5">
                {section.title}
              </h4>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-[#A6A6A6] hover:text-gold-300 transition-colors duration-300 inline-block"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 pt-8 border-t border-white/5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[#8C8C8C]">
              © {year} LuxeJewels. All rights reserved.
            </p>
            <div className="flex gap-7 text-xs text-[#8C8C8C]">
              <Link to="/privacy" className="hover:text-gold-300 transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-gold-300 transition-colors">Terms</Link>
              <Link to="/shipping" className="hover:text-gold-300 transition-colors">Shipping</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;