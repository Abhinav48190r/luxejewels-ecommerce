// Home hero: every active HERO banner from Admin → Banners, in their sort order.
// With more than one, slides move on every 7 s; hovering, focusing or the pause button
// stops them (WCAG 2.2.2), and they never move on their own for reduced-motion users.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, Star } from 'lucide-react';

export interface HeroBanner {
  id: string;
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  image: string;
  link?: string | null;
  buttonText?: string | null;
}

const FALLBACK = {
  image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1920&q=90',
  subtitle: `New Collection · ${new Date().getFullYear()}`,
  description: "Discover handcrafted jewellery designed to celebrate life's most precious moments. Each piece tells a story.",
  link: '/products',
  buttonText: 'Explore Collection',
};
const SECONDARY = { link: '/collections', text: 'View Lookbook' };
const INTERVAL_MS = 7000;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function HeroCarousel({ banners, ready }: { banners: HeroBanner[]; ready: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(reducedMotion);
  const [hovering, setHovering] = useState(false);
  const count = banners.length;
  const many = count > 1;

  useEffect(() => {
    if (!many || paused || hovering) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearInterval(t);
  }, [many, paused, hovering, count]);

  // the list can shrink after an admin edit
  const current = banners[index < count ? index : 0];
  const eyebrow = current?.subtitle || FALLBACK.subtitle;
  const description = current?.description || FALLBACK.description;
  const link = current?.link || FALLBACK.link;
  const buttonText = current?.buttonText || FALLBACK.buttonText;

  return (
    <section
      className="on-dark relative min-h-[calc(100vh-116px)] flex items-center overflow-hidden bg-black"
      aria-roledescription={many ? 'carousel' : undefined}
      aria-label="Featured"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovering(false); }}
    >
      {/* text shows straight away; the photo fades in once we know which banner to use */}
      {ready && (count ? banners : [{ id: 'fallback', image: FALLBACK.image }]).map((b, i) => (
        <img
          key={b.id}
          src={b.image}
          alt=""
          {...{ fetchpriority: i === 0 ? 'high' : 'low' }}
          loading={i === 0 ? 'eager' : 'lazy'}
          decoding="async"
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${(count ? i === (index < count ? index : 0) : true) ? 'opacity-100 animate-fade-in' : 'opacity-0'}`}
        />
      ))}

      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-black/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
      <div className="glow-orb w-[600px] h-[600px] bg-gold-500/15 top-1/3 -left-40" aria-hidden="true" />

      <div className="container-lux relative z-10 py-20 lg:py-24">
        <div key={current?.id ?? 'fallback'} className="max-w-2xl animate-fade-up" aria-live={many && !paused ? 'off' : 'polite'}>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-px bg-gold-500" />
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-200">{eyebrow}</p>
          </div>

          <h1 className="font-serif text-5xl sm:text-6xl lg:text-8xl font-bold text-white leading-[0.95] mb-8 whitespace-pre-line">
            {current?.title || (
              <>
                Timeless
                <br />
                <span className="text-gold-300">Elegance</span>
                <br />
                Refined
              </>
            )}
          </h1>

          <p className="text-lg text-white/85 leading-relaxed mb-10 max-w-md">{description}</p>

          <div className="flex flex-col sm:flex-row gap-4 mb-16">
            <Link to={link} className="btn-liquid-gold group">
              {buttonText}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to={SECONDARY.link}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-[var(--radius-control)] font-medium text-sm text-white transition-colors cursor-pointer bg-white/10 border border-white/40 hover:bg-white/20 hover:border-white"
            >
              {SECONDARY.text}
            </Link>
          </div>

          <div className="pt-8 border-t border-white/15 grid grid-cols-3 gap-6 max-w-md">
            {[
              { num: '30+', label: 'Years Crafting' },
              { num: '50k+', label: 'Happy Clients' },
              { num: '100%', label: 'Certified' },
            ].map(({ num, label }) => (
              <div key={label}>
                <p className="font-serif text-3xl text-gold-300 mb-1">{num}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-white/60">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {many && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3" data-testid="hero-controls">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full bg-black/40 border border-white/30 text-white hover:bg-black/60"
            aria-label={paused ? 'Play slides' : 'Pause slides'}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show slide ${i + 1} of ${count}`}
              aria-current={i === index ? 'true' : undefined}
              className="w-11 h-11 inline-flex items-center justify-center"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === index ? 'w-8 bg-gold-300' : 'w-3 bg-white/50'}`} />
            </button>
          ))}
        </div>
      )}

      <div className="absolute bottom-12 right-12 glass-card p-6 max-w-xs hidden lg:block animate-float z-10">
        <div className="flex items-center gap-1 mb-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} size={12} className="fill-gold-400 text-gold-400" />
          ))}
        </div>
        <p className="font-serif text-base text-obsidian-50 leading-snug mb-3">"The most beautiful ring I've ever owned."</p>
        <p className="text-xs uppercase tracking-[0.2em] text-gold-500">— Sarah M., Verified Buyer</p>
      </div>
    </section>
  );
}
