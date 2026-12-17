import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Layers, ArrowRight, Heart } from 'lucide-react';
import { memo, useCallback } from 'react';
import toast from 'react-hot-toast';
import OptimizedImage from '../common/OptimizedImage';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { inr } from '../../utils/format';
import { KIT_TYPES } from '../admin/pricing/set/SetSteps';

const KIT_TYPE_LABELS = Object.fromEntries(KIT_TYPES);

// Sets are built part by part, so the card goes to the set builder (no quick add).
const KitCard = memo(/** @param {{ kit: any }} props */ ({ kit }) => {
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const discount = Math.round(kit.discount || 0);
  const finalPrice = Number(kit.displayPrice) > 0 ? Number(kit.displayPrice) : Number(kit.basePrice) || 0;
  const comparePrice = kit.compareAtPrice ? parseFloat(kit.compareAtPrice) : null;
  const parts = kit.partsCount || kit._count?.components || 0;
  const href = `/kits/${kit.slug}`;
  const image = kit.images?.[0]?.url || kit.image;
  const inWishlist = isInWishlist(kit.id);

  const handleWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      toast('Sign in to save sets to your wishlist', { icon: '♡' });
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    const r = inWishlist ? await removeFromWishlist(kit.id) : await addToWishlist({ kitId: kit.id });
    if (r?.success === false) toast.error(r.message || 'Could not update your wishlist');
    else toast.success(inWishlist ? 'Removed from wishlist' : 'Saved to wishlist');
  }, [isAuthenticated, inWishlist, addToWishlist, removeFromWishlist, kit.id, navigate, location]);

  return (
    <article className="group glass-card overflow-hidden relative isolate flex flex-col has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-gold-400">
      <Link to={href} className="relative block aspect-[4/5] overflow-hidden bg-obsidian-800" tabIndex={-1} aria-label={kit.name}>
        {image ? (
          <OptimizedImage src={image} alt={kit.images?.[0]?.altText || kit.name} width={500}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Layers size={48} className="text-obsidian-500" /></div>
        )}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          <span className="badge-gold bg-obsidian-950"><Layers size={10} /> {KIT_TYPE_LABELS[kit.kitType] || 'Set'}</span>
          {discount > 0 && <span className="badge-ruby bg-obsidian-950">{discount}% off</span>}
          {kit.isNewArrival && <span className="badge-gold bg-obsidian-950">New</span>}
          {kit.isBestSeller && <span className="badge-jade bg-obsidian-950">Bestseller</span>}
        </div>
        {parts > 0 && (
          <span className="absolute bottom-3 left-3 z-10 inline-flex items-center px-2 py-1 rounded-sm bg-obsidian-950 text-obsidian-50 text-xs font-semibold">
            {parts} {parts === 1 ? 'part' : 'parts'}{kit.customisable ? ' · build your own' : ''}
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={handleWishlist}
        className="absolute top-2 right-2 z-20 w-11 h-11 rounded-full flex items-center justify-center bg-white/95 text-[#0C0A09] shadow-sm hover:bg-white"
        aria-label={inWishlist ? `Remove ${kit.name} from wishlist` : `Save ${kit.name} to wishlist`}
        aria-pressed={inWishlist}
        title={inWishlist ? 'Saved' : 'Save'}
      >
        <Heart size={17} strokeWidth={1.75} className={inWishlist ? 'fill-ruby-600 text-ruby-600' : ''} />
      </button>

      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <p className="text-xs uppercase tracking-[0.08em] text-obsidian-400 mb-1.5 font-medium line-clamp-2">{kit.category?.name || 'Sets'}</p>
        <h3 className="text-[15px] sm:text-base font-semibold text-obsidian-50 leading-snug mb-2 line-clamp-2 tracking-[-0.01em]">
          <Link to={href} className="focus:outline-none after:absolute after:inset-0 after:content-[''] hover:underline underline-offset-4">{kit.name}</Link>
        </h3>
        {kit.shortDescription && <p className="text-xs text-obsidian-400 line-clamp-2 mb-3">{kit.shortDescription}</p>}
        <div className="mt-auto">
          {kit.livePricing && <span className="block text-xs text-obsidian-400">From</span>}
          <span className="text-base sm:text-lg font-bold tabular-nums text-obsidian-50">{inr(Math.round(finalPrice))}</span>
          {comparePrice && comparePrice > finalPrice && <span className="ml-1.5 text-xs text-obsidian-400 line-through tabular-nums">{inr(Math.round(comparePrice))}</span>}
        </div>
        <span className="btn-glass relative mt-4 w-full !py-2.5 text-[13px] pointer-events-none" aria-hidden="true">Build your set <ArrowRight size={14} /></span>
      </div>
    </article>
  );
});

KitCard.displayName = 'KitCard';

export default KitCard;
