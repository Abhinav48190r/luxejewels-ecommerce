import { Link } from 'react-router-dom';
import { Layers, Sparkles, ArrowRight } from 'lucide-react';
import { memo } from 'react';
import OptimizedImage from '../common/OptimizedImage';

const KIT_TYPE_LABELS = {
  HATH_PHOOL: 'Hathphool', COUPLE_BANDS: 'Couple bands', RING_BRACELET_SET: 'Ring + bracelet',
  NECKLACE_EARRING_SET: 'Necklace + earrings', NECKLACE_SET: 'Necklace set', BRIDAL_SET: 'Bridal set',
  BANGLE_SET: 'Bangle set', ANKLET_SET: 'Anklet set', CUSTOM_BUNDLE: 'Set',
};

// Same glass look as ProductCard so sets and products sit together nicely in both themes
const KitCard = memo(({ kit }) => {
  const discount = Math.round(kit.discount || 0);
  const finalPrice = Number(kit.displayPrice) > 0 ? Number(kit.displayPrice) : Number(kit.basePrice) || 0;
  const comparePrice = kit.compareAtPrice ? parseFloat(kit.compareAtPrice) : null;
  const parts = kit.partsCount || kit._count?.components || 0;
  const href = `/kits/${kit.slug}`;

  return (
    <article className="group glass-card overflow-hidden relative flex flex-col has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-gold-400">
      <Link to={href} className="relative block aspect-[4/5] overflow-hidden bg-obsidian-800" tabIndex={-1} aria-label={kit.name}>
        {kit.images?.[0]?.url ? (
          <OptimizedImage src={kit.images[0].url} alt={kit.images[0].altText || kit.name} width={500}
            className="w-full h-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-obsidian-800 to-obsidian-900"><Layers size={48} className="text-gold-400/40" /></div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 pointer-events-none" />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          <span className="badge-gold"><Layers size={10} /> {KIT_TYPE_LABELS[kit.kitType] || 'Set'}</span>
          {discount > 0 && <span className="badge-ruby">{discount}% Off</span>}
          {kit.isNewArrival && <span className="badge-gold">New</span>}
          {kit.isBestSeller && <span className="badge-jade">Bestseller</span>}
        </div>
        {parts > 0 && (
          <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-sm px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-white">
            <Sparkles size={10} /> {parts} {parts === 1 ? 'part' : 'parts'}{kit.customisable ? ' · build your own' : ''}
          </span>
        )}
      </Link>

      <div className="p-4 sm:p-5 relative flex flex-col flex-1">
        <div className="absolute top-0 left-5 right-5 h-px bg-gradient-to-r from-transparent via-gold-400/30 to-transparent" />
        <p className="text-[10px] uppercase tracking-[0.24em] text-gold-500 mb-1.5 font-medium truncate">{kit.category?.name || 'Sets'}</p>
        <h3 className="font-serif text-base sm:text-lg text-obsidian-50 leading-snug mb-2 line-clamp-2 group-hover:text-gold-500 transition-colors duration-300">
          <Link to={href} className="focus:outline-none after:absolute after:inset-0 after:content-['']">{kit.name}</Link>
        </h3>
        {kit.shortDescription && <p className="text-xs text-obsidian-300 line-clamp-2 mb-3">{kit.shortDescription}</p>}
        <div className="mt-auto flex items-baseline gap-1.5 flex-wrap">
          {kit.livePricing && <span className="text-[10px] uppercase tracking-wider text-obsidian-300">From</span>}
          <span className="font-sans text-sm sm:text-base font-semibold tabular-nums text-gradient-gold">₹{Math.round(finalPrice).toLocaleString('en-IN')}</span>
          {comparePrice && comparePrice > finalPrice && <span className="text-xs text-obsidian-400 line-through tabular-nums">₹{Math.round(comparePrice).toLocaleString('en-IN')}</span>}
        </div>
        <span className="mt-3 text-[11px] uppercase tracking-[0.18em] text-gold-500 font-semibold inline-flex items-center gap-1">Build your set <ArrowRight size={12} /></span>
      </div>
    </article>
  );
});

KitCard.displayName = 'KitCard';

export default KitCard;
