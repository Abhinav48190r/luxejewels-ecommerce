import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowRight, Gem } from 'lucide-react';

// Elegant inline SVG socials
const IconFacebook = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const IconInstagram = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
  </svg>
);

const IconTwitter = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const IconPinterest = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0a12 12 0 00-4.373 23.178c-.06-.998-.114-2.53.024-3.62.124-.98 1.02-6.238 1.02-6.238s-.26-.522-.26-1.293c0-1.212.703-2.117 1.576-2.117.744 0 1.103.559 1.103 1.228 0 .748-.477 1.867-.723 2.905-.207.87.435 1.58 1.29 1.58 1.548 0 2.74-1.634 2.74-3.99 0-2.088-1.5-3.548-3.644-3.548-2.483 0-3.94 1.862-3.94 3.787 0 .749.287 1.553.646 1.99a.26.26 0 01.06.247c-.066.276-.214.87-.243 1.005-.038.158-.126.192-.29.115-1.084-.505-1.762-2.09-1.762-3.363 0-2.738 1.99-5.254 5.734-5.254 3.01 0 5.348 2.144 5.348 5.01 0 2.99-1.885 5.396-4.502 5.396-.879 0-1.705-.457-1.987-.996l-.54 2.057c-.196.75-.72 1.686-1.075 2.262A12 12 0 1012 0z"/>
  </svg>
);

const Footer = () => {
  const year = new Date().getFullYear();

  const sections = [
    {
      title: 'Shop',
      links: [
        { label: 'All Jewelry', to: '/products' },
        { label: 'New Arrivals', to: '/products?sort=newest' },
        { label: 'Best Sellers', to: '/products?sort=popularity' },
        { label: 'Collections', to: '/collections' },
        { label: 'Sale', to: '/products?sort=price-asc' }
      ]
    },
    {
      title: 'Categories',
      links: [
        { label: 'Rings', to: '/products?category=rings' },
        { label: 'Necklaces', to: '/products?category=necklaces' },
        { label: 'Earrings', to: '/products?category=earrings' },
        { label: 'Bracelets', to: '/products?category=bracelets' },
        { label: 'Pendants', to: '/products?category=pendants' }
      ]
    },
    {
      title: 'Client Care',
      links: [
        { label: 'Contact Us', to: '/contact' },
        { label: 'Shipping & Returns', to: '/shipping' },
        { label: 'Size Guide', to: '/size-guide' },
        { label: 'Jewelry Care', to: '/care' },
        { label: 'FAQs', to: '/faq' }
      ]
    }
  ];

  const socials = [
    { Icon: IconFacebook, href: '#', label: 'Facebook' },
    { Icon: IconInstagram, href: '#', label: 'Instagram' },
    { Icon: IconTwitter, href: '#', label: 'Twitter' },
    { Icon: IconPinterest, href: '#', label: 'Pinterest' }
  ];

  return (
    <footer className="bg-ink-900 text-ivory-100 mt-auto">
      {/* Newsletter */}
      <div className="border-b border-ink-700">
        <div className="container-lux py-16 md:py-20">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <p className="section-eyebrow text-gold-400">Newsletter</p>
              <h3 className="font-serif text-3xl md:text-4xl text-ivory-100 leading-tight">
                Be the first to know.
              </h3>
              <p className="text-ivory-200/70 mt-3 max-w-md leading-relaxed">
                Exclusive previews, private sales, and stories from our atelier — delivered monthly.
              </p>
            </div>
            <form className="flex gap-0 max-w-md ml-auto w-full">
              <div className="relative flex-1">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ivory-200/50" />
                <input
                  type="email"
                  placeholder="your@email.com"
                  className="w-full bg-transparent border border-ivory-200/20 text-ivory-100
                             placeholder-ivory-200/40 pl-11 pr-4 py-4
                             focus:outline-none focus:border-gold-400 transition-colors"
                />
              </div>
              <button
                type="submit"
                className="bg-gold-500 hover:bg-gold-400 text-ink-900 px-7 py-4
                           font-medium transition-colors flex items-center gap-2"
              >
                Join
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container-lux py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-10 lg:gap-8">
          {/* Brand */}
          <div className="col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <Gem size={22} className="text-gold-400" />
              <span className="text-2xl font-serif font-bold text-ivory-100">
                Luxe<span className="text-gold-400">Jewels</span>
              </span>
            </Link>
            <p className="text-ivory-200/60 text-sm leading-relaxed max-w-sm mb-6">
              Since 1995, we've crafted jewelry that celebrates life's most precious
              moments — each piece responsibly sourced, meticulously made, and designed to last forever.
            </p>

            {/* Socials */}
            <div className="flex gap-3">
              {socials.map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-9 h-9 flex items-center justify-center
                             border border-ivory-200/15 text-ivory-200/70
                             hover:border-gold-400 hover:text-gold-400
                             transition-colors duration-300"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </div>

          {/* Link Sections */}
          {sections.map((section) => (
            <div key={section.title}>
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-400 mb-5">
                {section.title}
              </h4>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-ivory-200/70 hover:text-ivory-100
                                 transition-colors duration-300 inline-block"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Contact Strip */}
        <div className="mt-16 pt-10 border-t border-ink-700 grid sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <MapPin size={18} className="text-gold-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-200/40 mb-1">Visit Us</p>
              <p className="text-sm text-ivory-200/80">123 Luxury Avenue, New York, NY 10001</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone size={18} className="text-gold-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-200/40 mb-1">Call Us</p>
              <a href="tel:+15551234567" className="text-sm text-ivory-200/80 hover:text-gold-400 transition-colors">
                +1 (555) 123-4567
              </a>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail size={18} className="text-gold-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ivory-200/40 mb-1">Email Us</p>
              <a href="mailto:care@luxejewels.com" className="text-sm text-ivory-200/80 hover:text-gold-400 transition-colors">
                care@luxejewels.com
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-ink-700">
        <div className="container-lux py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-ivory-200/50">
              © {year} LuxeJewels. All rights reserved.
            </p>
            <div className="flex gap-7 text-xs text-ivory-200/50">
              <Link to="/privacy" className="hover:text-gold-400 transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-gold-400 transition-colors">Terms</Link>
              <Link to="/shipping" className="hover:text-gold-400 transition-colors">Shipping</Link>
              <Link to="/cookies" className="hover:text-gold-400 transition-colors">Cookies</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;