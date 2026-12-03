import { Link } from 'react-router-dom';
import { Package, Star, ExternalLink, Gem } from 'lucide-react';
import { uploadService } from '../../services/uploadService';

const ROLE_LABELS = {
  MEDALLION: 'Central Medallion',
  BRACELET: 'Bracelet',
  RING: 'Ring',
  CHAIN: 'Chain',
  NECKLACE: 'Necklace',
  PENDANT: 'Pendant',
  EARRING: 'Earring Pair',
  EAR_TOPS: 'Ear Tops',
  EAR_DROPS: 'Ear Drops',
  TIKKA: 'Tikka',
  MAANG_TIKKA: 'Maang Tikka',
  MATHAPATTI: 'Mathapatti',
  NOSE_PIN: 'Nose Pin',
  BANGLE: 'Bangle',
  KADA: 'Kada',
  ANKLET: 'Anklet',
  MENS_BAND: "Men's Band",
  WOMENS_BAND: "Women's Band",
  ACCESSORY: 'Accessory',
  COMPONENT: 'Component',
};

const FINGER_NAMES = {
  1: 'Thumb',
  2: 'Index',
  3: 'Middle',
  4: 'Ring',
  5: 'Pinky',
};

const formatINR = (n) =>
  Math.round(parseFloat(n) || 0).toLocaleString('en-IN');

const ComponentRow = ({ component, breakdown }) => {
  const isLinked = Boolean(component.productId);
  const product = component.product;

  const name = isLinked
    ? product?.name
    : component.componentName || ROLE_LABELS[component.role] || 'Component';

  const image = isLinked
    ? product?.images?.[0]?.url
    : component.componentImageUrl;

  const metal =
    (isLinked ? product?.metalType : component.componentMetalType) || null;
  const karat =
    (isLinked ? product?.metalPurity : component.componentMetalKarat) || null;
  const stone =
    (isLinked ? product?.stoneType : component.componentStoneType) || null;
  const size = component.componentSize || null;

  const slug = isLinked ? product?.slug : null;

  // Price from breakdown (lineTotal accounts for qty)
  const price =
    breakdown?.lineTotal ??
    (isLinked
      ? product?.basePrice
        ? parseFloat(product.basePrice)
        : null
      : component.componentPrice
        ? parseFloat(component.componentPrice)
        : null);

  const content = (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-gold-400/30 transition-all">
      <div className="w-12 h-12 rounded-lg overflow-hidden bg-white/5 flex-shrink-0 flex items-center justify-center">
        {image ? (
          <img
            src={uploadService.getOptimizedUrl(image, 200)}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <Package size={16} className="text-obsidian-500" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-obsidian-100 truncate">
          {name}
        </p>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
          <span className="text-[10px] uppercase tracking-[0.15em] text-gold-500/80">
            {ROLE_LABELS[component.role]}
          </span>
          {size && (
            <span className="text-[10px] uppercase tracking-[0.15em] text-obsidian-500">
              · {size}
            </span>
          )}
          {component.fingerSlot && (
            <span className="text-[10px] uppercase tracking-[0.15em] text-obsidian-500">
              · {FINGER_NAMES[component.fingerSlot]} finger
            </span>
          )}
        </div>
        {(metal || karat || stone) && (
          <p className="text-[10px] text-obsidian-500 mt-1 truncate">
            {[karat, metal, stone].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      <div className="flex-shrink-0 text-right">
        {component.quantity > 1 && (
          <p className="text-[10px] uppercase tracking-[0.15em] text-obsidian-500 tabular-nums">
            ×{component.quantity}
          </p>
        )}
        {price != null && price > 0 && (
          <p className="text-sm font-semibold text-gold-400 tabular-nums">
            ₹{formatINR(price)}
          </p>
        )}
        {breakdown?.stoneValue > 0 && (
          <p className="text-[9px] text-obsidian-500 flex items-center gap-1 justify-end mt-0.5">
            <Gem size={8} /> ₹{formatINR(breakdown.stoneValue)}
          </p>
        )}
      </div>

      {isLinked && slug && (
        <ExternalLink
          size={12}
          className="text-obsidian-500 group-hover:text-gold-400 flex-shrink-0"
        />
      )}
    </div>
  );

  if (isLinked && slug) {
    return (
      <Link to={`/products/${slug}`} className="group block">
        {content}
      </Link>
    );
  }

  return content;
};

const KitComponentGroup = ({ groupId, components, title, breakdowns = {} }) => {
  if (!components || components.length === 0) return null;

  const displayTitle =
    title ||
    groupId
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  // Sum group total from per-component breakdowns
  const groupTotal = components.reduce(
    (sum, c) => sum + (breakdowns[c.id]?.lineTotal || 0),
    0,
  );

  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Star size={12} className="text-gold-400 fill-gold-400" />
          <span className="text-[10px] uppercase tracking-[0.24em] text-gold-400/80 font-semibold">
            {displayTitle}
          </span>
          <span className="text-[10px] text-obsidian-500 tabular-nums">
            ({components.length} component{components.length !== 1 ? 's' : ''})
          </span>
        </div>
        {groupTotal > 0 && (
          <span className="text-sm font-semibold text-gradient-gold tabular-nums">
            ₹{formatINR(groupTotal)}
          </span>
        )}
      </div>

      <div className="space-y-2">
        {components.map((c, i) => (
          <ComponentRow
            key={c.id || i}
            component={c}
            breakdown={breakdowns[c.id]}
          />
        ))}
      </div>
    </div>
  );
};

export default KitComponentGroup;