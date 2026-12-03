import { useState, useEffect } from 'react';
import { Plus, Trash2, Info } from 'lucide-react';

const PRICING_BASIS = [
  { value: 'PER_STONE', label: 'Per Stone (₹/piece)' },
  { value: 'PER_PARCEL', label: 'Per Parcel (₹/carat)' },
  { value: 'PER_CARAT', label: 'Per Carat (₹/carat)' },
];

const STONE_CATEGORY = [
  { value: 'MAIN', label: 'Main (individually listed)' },
  { value: 'SIDE', label: 'Side (parcel/melee)' },
];

const SHAPE_OPTIONS = [
  'Round',
  'Round Brilliant',
  'Princess',
  'Oval',
  'Pear',
  'Marquise',
  'Emerald Cut',
  'Cushion',
  'Heart',
  'Asscher',
  'Radiant',
  'Baguette',
];

const CLARITY_OPTIONS = [
  'FL',
  'IF',
  'VVS1',
  'VVS2',
  'VS1',
  'VS2',
  'SI1',
  'SI2',
  'I1',
  'AAA',
  'AA',
  'A',
];

const COLOR_OPTIONS = [
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'Colorless',
  'Near Colorless',
  'Fancy',
];

const CUT_OPTIONS = ['Excellent', 'Very Good', 'Good', 'Fair'];

const CERT_OPTIONS = ['IGI', 'GIA', 'HRD', 'AGS', 'SGL', 'BIS'];

const ORIGIN_OPTIONS = ['Natural', 'Lab-Grown', 'Synthetic', 'Organic'];

const StoneLinesEditor = ({ stones = [], onChange, stoneMaster = [] }) => {
  const [lines, setLines] = useState(stones);

  useEffect(() => {
    setLines(stones);
  }, [stones]);

  const updateLine = (index, patch) => {
    const next = lines.map((s, i) => (i === index ? { ...s, ...patch } : s));
    setLines(next);
    onChange(next);
  };

  const addLine = () => {
    const empty = {
      category: 'MAIN',
      stoneType: '',
      shape: '',
      cut: '',
      colorGrade: '',
      clarity: '',
      origin: '',
      caratPerStone: '',
      stoneCount: 1,
      totalCarat: '',
      pricingBasis: 'PER_CARAT',
      rate: '',
      certification: '',
      certificationNo: '',
      sortOrder: lines.length,
    };
    const next = [...lines, empty];
    setLines(next);
    onChange(next);
  };

  const removeLine = (index) => {
    const next = lines.filter((_, i) => i !== index);
    setLines(next);
    onChange(next);
  };

  const recalcTotalCarat = (line) => {
    const cps = parseFloat(line.caratPerStone) || 0;
    const cnt = parseInt(line.stoneCount) || 1;
    return cps > 0 && cnt > 0 ? (cps * cnt).toFixed(3) : '';
  };

  const calcTotalValue = (line) => {
    const rate = parseFloat(line.rate) || 0;
    if (rate <= 0) return 0;
    if (line.pricingBasis === 'PER_STONE') {
      return rate * (parseInt(line.stoneCount) || 1);
    }
    const tc =
      parseFloat(line.totalCarat) ||
      parseFloat(line.caratPerStone) * (parseInt(line.stoneCount) || 1) ||
      0;
    return rate * tc;
  };

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg bg-gold-400/5 border border-gold-400/20 flex items-start gap-2">
        <Info size={14} className="text-gold-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-obsidian-300 leading-relaxed">
          Stones are priced per line. <strong>Main</strong> stones are listed
          separately on the invoice. <strong>Side</strong> stones (melee) are
          priced as a parcel.
        </p>
      </div>

      {lines.length === 0 ? (
        <div className="text-center py-10 glass-card">
          <p className="text-sm text-obsidian-400 mb-4">No stones added yet.</p>
          <button
            type="button"
            onClick={addLine}
            className="btn-liquid-gold inline-flex"
          >
            <Plus size={14} /> Add Stone Line
          </button>
        </div>
      ) : (
        lines.map((line, idx) => {
          const totalValue = calcTotalValue(line);
          return (
            <div
              key={idx}
              className="bg-obsidian-700/20 p-4 rounded-xl border border-obsidian-700/40"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs uppercase tracking-[0.2em] text-gold-400 font-semibold">
                  Stone Line #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeLine(idx)}
                  className="text-ruby-400 hover:bg-ruby-500/10 rounded-lg transition-colors p-1.5"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Row 1 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
                <select
                  value={line.category}
                  onChange={(e) =>
                    updateLine(idx, { category: e.target.value })
                  }
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  {STONE_CATEGORY.map((c) => (
                    <option
                      key={c.value}
                      value={c.value}
                      className="bg-obsidian-800"
                    >
                      {c.label}
                    </option>
                  ))}
                </select>

                <select
                  value={line.stoneType || ''}
                  onChange={(e) =>
                    updateLine(idx, { stoneType: e.target.value })
                  }
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Select Stone
                  </option>
                  {stoneMaster.map((s) => (
                    <option
                      key={s.id || s.name}
                      value={s.name}
                      className="bg-obsidian-800"
                    >
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  value={line.shape || ''}
                  onChange={(e) => updateLine(idx, { shape: e.target.value })}
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Shape
                  </option>
                  {SHAPE_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-obsidian-800">
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={line.cut || ''}
                  onChange={(e) => updateLine(idx, { cut: e.target.value })}
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Cut
                  </option>
                  {CUT_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-obsidian-800">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 2 */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-2">
                <select
                  value={line.colorGrade || ''}
                  onChange={(e) =>
                    updateLine(idx, { colorGrade: e.target.value })
                  }
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Color Grade
                  </option>
                  {COLOR_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-obsidian-800">
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={line.clarity || ''}
                  onChange={(e) => updateLine(idx, { clarity: e.target.value })}
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Clarity
                  </option>
                  {CLARITY_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-obsidian-800">
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={line.origin || ''}
                  onChange={(e) => updateLine(idx, { origin: e.target.value })}
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Origin
                  </option>
                  {ORIGIN_OPTIONS.map((s) => (
                    <option key={s} value={s} className="bg-obsidian-800">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 3 — pricing */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
                <select
                  value={line.pricingBasis}
                  onChange={(e) =>
                    updateLine(idx, { pricingBasis: e.target.value })
                  }
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  {PRICING_BASIS.map((p) => (
                    <option
                      key={p.value}
                      value={p.value}
                      className="bg-obsidian-800"
                    >
                      {p.label}
                    </option>
                  ))}
                </select>

                {line.pricingBasis !== 'PER_STONE' && (
                  <input
                    type="number"
                    value={line.caratPerStone || ''}
                    onChange={(e) =>
                      updateLine(idx, {
                        caratPerStone: e.target.value,
                        totalCarat:
                          recalcTotalCarat({
                            ...line,
                            caratPerStone: e.target.value,
                          }) || '',
                      })
                    }
                    placeholder="Carat / stone"
                    step="0.001"
                    className="input-glass text-sm !py-2 tabular-nums"
                  />
                )}

                <input
                  type="number"
                  value={line.stoneCount || 1}
                  onChange={(e) =>
                    updateLine(idx, {
                      stoneCount: e.target.value,
                      totalCarat:
                        recalcTotalCarat({
                          ...line,
                          stoneCount: e.target.value,
                        }) || '',
                    })
                  }
                  placeholder="Count"
                  min="1"
                  className="input-glass text-sm !py-2 tabular-nums"
                />

                <input
                  type="number"
                  value={line.rate || ''}
                  onChange={(e) => updateLine(idx, { rate: e.target.value })}
                  placeholder="Rate (₹)"
                  step="0.01"
                  className="input-glass text-sm !py-2 tabular-nums"
                />

                <div className="rounded-lg bg-white/[0.02] border border-white/5 px-3 py-2 text-right">
                  <p className="text-[9px] uppercase tracking-[0.15em] text-gold-500/70">
                    Total
                  </p>
                  <p className="text-sm font-semibold text-gradient-gold tabular-nums">
                    ₹{Math.round(totalValue).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Row 4 — certification */}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={line.certification || ''}
                  onChange={(e) =>
                    updateLine(idx, { certification: e.target.value })
                  }
                  className="input-glass text-sm !py-2 cursor-pointer"
                >
                  <option value="" className="bg-obsidian-800">
                    Certification (optional)
                  </option>
                  {CERT_OPTIONS.map((c) => (
                    <option key={c} value={c} className="bg-obsidian-800">
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={line.certificationNo || ''}
                  onChange={(e) =>
                    updateLine(idx, { certificationNo: e.target.value })
                  }
                  placeholder="Cert no."
                  className="input-glass text-sm !py-2"
                />
              </div>
            </div>
          );
        })
      )}

      {lines.length > 0 && (
        <button
          type="button"
          onClick={addLine}
          className="text-xs text-gold-500 hover:text-gold-400 font-semibold flex items-center gap-1 transition-colors"
        >
          <Plus size={12} /> Add Another Stone Line
        </button>
      )}
    </div>
  );
};

export default StoneLinesEditor;