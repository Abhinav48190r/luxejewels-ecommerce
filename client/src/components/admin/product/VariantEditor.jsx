import { useRef, useState } from 'react';
import { Plus, Trash2, Info, X, Loader2 } from 'lucide-react';
import { uploadService } from '../../../services/uploadService';
import SelectWithManual from '../SelectWithManual';
import toast from 'react-hot-toast';

const MAKING_PERCENT_OPTIONS = ['4', '6', '8', '10', '12', '15', '18', '20', '25'];
const WASTAGE_OPTIONS = ['0', '3', '5', '6', '8', '10', '12', '15'];

// ============================================
// COMPACT VARIANT IMAGE UPLOAD
// ============================================
const VariantImageUpload = ({ imageUrl, onChange }) => {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (files) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5 MB');
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      toast.error('Only JPEG, PNG, WebP, GIF allowed');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadService.uploadSingle(file, 'variants');
      if (res.success && res.data) {
        onChange(res.data.url);
        toast.success('Variant image uploaded');
      } else {
        toast.error(res.message || 'Upload failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-3">
      {/* Thumbnail or empty box */}
      {imageUrl ? (
        <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-gold-400/40 bg-white/5 flex-shrink-0 group">
          <img
            src={uploadService.getOptimizedUrl(imageUrl, 200)}
            alt="Variant"
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute inset-0 bg-obsidian-900/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            title="Remove"
          >
            <X size={14} className="text-ruby-400" />
          </button>
        </div>
      ) : (
        <div className="w-14 h-14 rounded-lg border border-dashed border-white/15 bg-white/[0.02] flex-shrink-0" />
      )}

      {/* Upload button */}
      <div className="flex-1">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files)}
        />
        <button
          type="button"
          onClick={() => !uploading && inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.15em] font-semibold rounded-lg border border-gold-400/30 bg-gold-400/5 text-gold-400 hover:bg-gold-400/15 hover:border-gold-400/50 transition-all disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 size={11} className="animate-spin" /> Uploading...
            </>
          ) : imageUrl ? (
            <>Change Image</>
          ) : (
            <>
              <Plus size={11} /> Variant Image
            </>
          )}
        </button>
        <p className="text-[9px] text-obsidian-500 mt-1">
          Optional — leave blank to use product images
        </p>
      </div>
    </div>
  );
};

// ============================================
// MAIN EDITOR
// ============================================
const VariantEditor = ({
  variants = [],
  onChange,
  sizeOptions = [],
  metalType = '',
  metalKarat = '',
  baseMakingPercent = 10,
  baseWastagePercent = 8,
}) => {
  const emptyVariant = {
    sku: '',
    size: '',
    imageUrl: '',
    metalNetWeight: '',
    stoneWeight: '',
    otherWeight: '',
    stockQuantity: 0,
    makingChargeValue: '',
    wastagePercent: '',
    makingChargeModel: '',
    makingChargeMin: '',
    makingChargeMax: '',
    price: '',
  };

  const addVariant = () => onChange([...variants, { ...emptyVariant }]);

  const updateVariant = (i, field, value) => {
    const next = variants.map((v, idx) =>
      idx === i ? { ...v, [field]: value } : v,
    );
    onChange(next);
  };

  const removeVariant = (i) => {
    onChange(variants.filter((_, idx) => idx !== i));
  };

  const computeGross = (v) => {
    const net = parseFloat(v.metalNetWeight) || 0;
    const stone = parseFloat(v.stoneWeight) || 0;
    const other = parseFloat(v.otherWeight) || 0;
    return (net + stone + other).toFixed(3);
  };

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg bg-gold-400/5 border border-gold-400/20 flex items-start gap-2">
        <Info size={14} className="text-gold-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-obsidian-300 leading-relaxed">
          Each variant is one <strong>size</strong>. <strong>Net Weight</strong> is
          required for the price to calculate. Making/Wastage dropdowns show common
          values — click "Manual" to type a custom one.
        </p>
      </div>

      {variants.length === 0 ? (
        <div className="text-center py-10 glass-card">
          <p className="text-sm text-obsidian-400 mb-4">No variants yet.</p>
          <button
            type="button"
            onClick={addVariant}
            className="btn-liquid-gold inline-flex"
          >
            <Plus size={14} /> Add First Variant
          </button>
        </div>
      ) : (
        variants.map((v, idx) => (
          <div
            key={idx}
            className="bg-obsidian-700/20 p-4 rounded-xl border border-obsidian-700/40"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-[0.2em] text-gold-400 font-semibold">
                  Variant #{idx + 1}
                </span>
                {metalType && metalKarat && (
                  <span className="text-[10px] text-obsidian-500">
                    ({metalKarat} {metalType})
                  </span>
                )}
              </div>
              {variants.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeVariant(idx)}
                  className="text-ruby-400 hover:bg-ruby-500/10 rounded-lg transition-colors p-1.5"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {/* Row 1 — sku, size, stock, price */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
              <input
                type="text"
                value={v.sku || ''}
                onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                placeholder="SKU *"
                className="input-glass text-sm !py-2"
              />

              {sizeOptions.length > 0 ? (
                <select
                  value={v.size || ''}
                  onChange={(e) => updateVariant(idx, 'size', e.target.value)}
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Select Size
                  </option>
                  {sizeOptions.map((s) => (
                    <option key={s.id} value={s.value} className="bg-obsidian-800">
                      {s.displayValue}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={v.size || ''}
                  onChange={(e) => updateVariant(idx, 'size', e.target.value)}
                  placeholder="Size"
                  className="input-glass text-sm !py-2"
                />
              )}

              <input
                type="number"
                value={v.stockQuantity || 0}
                onChange={(e) => updateVariant(idx, 'stockQuantity', e.target.value)}
                placeholder="Stock"
                min="0"
                className="input-glass text-sm !py-2 tabular-nums"
              />

              <input
                type="number"
                value={v.price || ''}
                onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                placeholder="Fallback price (₹)"
                step="0.01"
                className="input-glass text-sm !py-2 tabular-nums"
              />
            </div>

            {/* Row 2 — Compact variant image */}
            <div className="mb-3 p-3 rounded-lg bg-white/[0.02] border border-white/5">
              <VariantImageUpload
                imageUrl={v.imageUrl}
                onChange={(url) => updateVariant(idx, 'imageUrl', url)}
              />
            </div>

            {/* Row 3 — weights */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
              <div>
                <label className="block text-[9px] uppercase tracking-[0.15em] text-gold-500/70 mb-1 pl-1">
                  Net Weight (g) *
                </label>
                <input
                  type="number"
                  value={v.metalNetWeight || ''}
                  onChange={(e) => updateVariant(idx, 'metalNetWeight', e.target.value)}
                  placeholder="e.g. 4.2"
                  step="0.001"
                  className="input-glass text-sm !py-2 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase tracking-[0.15em] text-gold-500/70 mb-1 pl-1">
                  Stone Wt (g)
                </label>
                <input
                  type="number"
                  value={v.stoneWeight || ''}
                  onChange={(e) => updateVariant(idx, 'stoneWeight', e.target.value)}
                  placeholder="e.g. 0.3"
                  step="0.001"
                  className="input-glass text-sm !py-2 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase tracking-[0.15em] text-gold-500/70 mb-1 pl-1">
                  Other Wt (g)
                </label>
                <input
                  type="number"
                  value={v.otherWeight || ''}
                  onChange={(e) => updateVariant(idx, 'otherWeight', e.target.value)}
                  placeholder="Enamel"
                  step="0.001"
                  className="input-glass text-sm !py-2 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[9px] uppercase tracking-[0.15em] text-gold-500/70 mb-1 pl-1">
                  Gross Wt (g)
                </label>
                <div className="input-glass text-sm !py-2 tabular-nums bg-white/[0.02] text-obsidian-300">
                  {computeGross(v)} g
                </div>
              </div>
            </div>

            {/* Row 4 — overrides dropdowns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <SelectWithManual
                label="Making % Override"
                value={v.makingChargeValue || ''}
                onChange={(val) => updateVariant(idx, 'makingChargeValue', val)}
                options={MAKING_PERCENT_OPTIONS}
                placeholder={`Inherit from product (${baseMakingPercent}%)`}
                manualPlaceholder="Custom %"
              />
              <SelectWithManual
                label="Wastage % Override"
                value={v.wastagePercent || ''}
                onChange={(val) => updateVariant(idx, 'wastagePercent', val)}
                options={WASTAGE_OPTIONS}
                placeholder={`Inherit from product (${baseWastagePercent}%)`}
                manualPlaceholder="Custom %"
              />
            </div>
          </div>
        ))
      )}

      {variants.length > 0 && (
        <button
          type="button"
          onClick={addVariant}
          className="text-xs text-gold-500 hover:text-gold-400 font-semibold flex items-center gap-1 transition-colors"
        >
          <Plus size={12} /> Add Another Size
        </button>
      )}
    </div>
  );
};

export default VariantEditor;