// Customer-facing set configurator (also used as the admin "try it" preview).
// It only collects choices; every price shown comes from the server engine.
import { Minus, Plus } from 'lucide-react';

const inr = (v) => '₹' + Math.round(Number(v) || 0).toLocaleString('en-IN');

const Pill = ({ on, onClick, children, disabled }) => (
  <button type="button" disabled={disabled} onClick={onClick} aria-pressed={on}
    className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition disabled:opacity-40 ${on ? 'border-gold-400 bg-gold-400/15 text-gold-600 shadow-gold-glow' : 'border-obsidian-700/40 text-obsidian-200 hover:border-gold-400/60 hover:bg-gold-400/5'}`}>
    {children}
  </button>
);

/**
 * props:
 *  options  – from the engine's setOptions()
 *  sel      – { v, col, opt, comps: { [id]: { on, count, sizes } } }
 *  onChange – (nextSel) => void
 *  result   – priced set from the engine (selection echoes the resolved choice)
 */
export default function SetConfigurator({ options, sel, onChange, result }) {
  if (!options) return null;
  const resolved = result?.selection || sel;
  const metal = options.metals.find((m) => m.value === resolved.v) || options.metals[0];
  const comps = resolved.comps || {};
  const setComp = (id, patch) => onChange({ ...sel, comps: { ...(sel.comps || {}), [id]: { ...(comps[id] || {}), ...(sel.comps?.[id] || {}), ...patch } } });

  return (
    <div className="space-y-6">
      {options.metals.length > 0 && (
        <div>
          <div className="text-sm font-semibold text-obsidian-100 mb-2">Metal</div>
          <div className="flex flex-wrap gap-2">
            {options.metals.map((m) => <Pill key={m.value} on={m.value === metal?.value} onClick={() => onChange({ ...sel, v: m.value, col: '' })}>{m.purity} {m.metal}</Pill>)}
          </div>
        </div>
      )}
      {metal && metal.colours.length > 0 && (
        <div>
          <div className="text-sm font-semibold text-obsidian-100 mb-2">Colour</div>
          <div className="flex flex-wrap gap-2">
            {metal.colours.map((c) => (
              <Pill key={c.name} on={c.name === resolved.col} onClick={() => onChange({ ...sel, col: c.name })}>
                <span className="inline-block w-3.5 h-3.5 rounded-full mr-2 align-middle border border-black/20" style={{ background: c.hex }} />{c.name}
              </Pill>
            ))}
          </div>
        </div>
      )}
      {options.stones.length > 0 && (
        <div>
          <div className="text-sm font-semibold text-obsidian-100 mb-2">Stone</div>
          <div className="flex flex-wrap gap-2">
            {options.stones.map((s) => <Pill key={s.key} on={s.key === resolved.opt} onClick={() => onChange({ ...sel, opt: s.key })}>{s.label}</Pill>)}
          </div>
        </div>
      )}

      <div>
        <div className="text-sm font-semibold text-obsidian-100 mb-2">Build your set</div>
        <div className="space-y-3">
          {options.components.map((c) => {
            const cs = comps[c.id] || { on: !c.optional || c.defaultOn, count: c.qty.def, sizes: [] };
            const line = result?.components?.find((x) => x.id === c.id);
            const leader = c.follows ? options.components.find((x) => x.id === c.follows) : null;
            const canCount = !c.follows && Number(c.qty.max) > Number(c.qty.min);
            return (
              <div key={c.id} className={`p-4 rounded-2xl border ${cs.on ? 'border-white/15 bg-white/[0.03]' : 'border-white/5 opacity-70'}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-obsidian-50">{c.name}{cs.count > 1 ? ` × ${cs.count}` : ''}</div>
                    {leader && <div className="text-xs text-obsidian-400">One for each {leader.name.toLowerCase()}</div>}
                  </div>
                  <div className="flex items-center gap-3">
                    {line?.included && <span className="text-sm tabular-nums text-obsidian-300">{inr(line.value)}{line.weight ? <span className="text-xs text-obsidian-500"> · {line.weight} g</span> : null}</span>}
                    {c.optional && (
                      <label className="inline-flex items-center gap-2 text-sm text-obsidian-200 cursor-pointer">
                        <input type="checkbox" className="w-4 h-4 accent-[#d4af37]" checked={!!cs.on} onChange={(e) => setComp(c.id, { on: e.target.checked })} />
                        Include
                      </label>
                    )}
                  </div>
                </div>
                {cs.on && canCount && (
                  <div className="flex items-center gap-3 mt-3">
                    <span className="text-xs text-obsidian-400">How many</span>
                    <div className="inline-flex items-center rounded-full border border-white/15">
                      <button type="button" aria-label={`Fewer ${c.name}`} className="w-11 h-11 inline-flex items-center justify-center disabled:opacity-30" disabled={cs.count <= c.qty.min} onClick={() => setComp(c.id, { count: cs.count - 1 })}><Minus size={14} /></button>
                      <span className="w-8 text-center tabular-nums font-semibold text-obsidian-50" aria-live="polite">{cs.count}</span>
                      <button type="button" aria-label={`More ${c.name}`} className="w-11 h-11 inline-flex items-center justify-center disabled:opacity-30" disabled={cs.count >= c.qty.max} onClick={() => setComp(c.id, { count: cs.count + 1 })}><Plus size={14} /></button>
                    </div>
                    <span className="text-xs text-obsidian-500">{c.qty.min}–{c.qty.max}</span>
                  </div>
                )}
                {cs.on && c.sizes.length > 0 && cs.count > 0 && (
                  <div className="mt-3 space-y-2">
                    {(c.perUnitSize ? Array.from({ length: cs.count }, (_, i) => i) : [0]).map((i) => (
                      <div key={i} className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-obsidian-400 w-24">{c.sizeLabel}{c.perUnitSize && cs.count > 1 ? ` ${i + 1}` : ''}</span>
                        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${c.name} ${c.sizeLabel}${c.perUnitSize && cs.count > 1 ? ` ${i + 1}` : ''}`}>
                          {c.sizes.map((sz) => {
                            const cur = String(cs.sizes?.[i] ?? c.baseSize);
                            const pick = () => {
                              const sizes = Array.from({ length: cs.count }, (_, j) => cs.sizes?.[j] ?? c.baseSize);
                              if (c.perUnitSize) sizes[i] = sz; else sizes.fill(sz);
                              setComp(c.id, { sizes });
                            };
                            return (
                              <button key={sz} type="button" role="radio" aria-checked={cur === String(sz)} onClick={pick}
                                className={`min-w-[44px] h-9 px-2.5 rounded-lg border text-xs font-medium transition ${cur === String(sz) ? 'border-gold-400 bg-gold-400/15 text-gold-600' : 'border-obsidian-700/40 text-obsidian-200 hover:border-gold-400/60'}`}>{sz}</button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    {c.sizeGuide && <p className="text-xs text-obsidian-500">{c.sizeGuide}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
