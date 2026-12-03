// Description / Details / Certification for sets (hathphool, bridal sets…), like the product page.
import { useState } from 'react';
import { Gem, Diamond, Layers, FileCheck, Sparkles, ShieldCheck } from 'lucide-react';

const Block = ({ icon: Icon, title, children }) => (
  <div className="glass-card p-6 md:p-8">
    <div className="flex items-center gap-3 mb-5">
      {Icon && <Icon size={18} className="text-gold-400" strokeWidth={1.75} />}
      <h3 className="font-serif text-xl text-obsidian-50">{title}</h3>
    </div>
    <div className="divide-y divide-obsidian-700/30">{children}</div>
  </div>
);
const Row = ({ label, value }) => (!value ? null : (
  <div className="flex justify-between gap-6 py-3.5 text-sm">
    <span className="text-obsidian-400">{label}</span>
    <span className="text-obsidian-100 font-medium text-right">{value}</span>
  </div>
));

const CARE = [
  'Put your set on last — after perfume, hairspray and lotion — and take it off first.',
  'Store each part in its own pouch so the chains don’t tangle and stones don’t scratch.',
  'Wipe with a soft dry cloth after wearing; avoid water, swimming and the gym.',
  'Bring it to us once a year for a free clean and a check of clasps and settings.',
];

export default function SetInfoTabs({ kit, quote }) {
  const [tab, setTab] = useState('description');
  const o = kit.pricing?.options;
  const sel = quote?.selection || {};
  const metal = o?.metals.find((m) => m.value === sel.v);
  const stoneLabel = o?.stones.find((s) => s.key === sel.opt)?.label;
  const included = (quote?.components || []).filter((c) => c.included);
  const optById = Object.fromEntries((o?.components || []).map((c) => [c.id, c]));
  const optionalOff = (quote?.components || []).filter((c) => !c.included);
  const pieces = included.reduce((a, c) => a + (c.count || 0), 0);

  const tabs = [['description', 'Description'], ['details', 'Details'], ['certification', 'Certification']];
  return (
    <section className="mt-16 lg:mt-24 pt-12 border-t border-obsidian-700/30 mb-16">
      <div className="flex overflow-x-auto no-scrollbar gap-1 mb-10" role="tablist" aria-label="Set information">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} aria-controls={`set-tab-${k}`} onClick={() => setTab(k)}
            className={`px-6 py-3 text-[11px] uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full transition-all duration-300 ${tab === k ? 'bg-gold-400/15 text-gold-600 border border-gold-400/50 shadow-gold-glow' : 'text-obsidian-400 hover:text-obsidian-100 border border-transparent hover:border-obsidian-700/40'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="max-w-4xl" id={`set-tab-${tab}`} role="tabpanel">
        {tab === 'description' && (
          <div className="space-y-8">
            <p className="text-obsidian-200 leading-[1.9] text-base">{kit.description || kit.shortDescription}</p>
            {o?.components?.length > 0 && (
              <div className="glass-card p-6 md:p-8">
                <h4 className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-500 mb-4">Make it yours</h4>
                <ul className="space-y-2.5 text-sm text-obsidian-300">
                  {o.components.map((c) => (
                    <li key={c.id} className="flex gap-3">
                      <Sparkles size={14} className="text-gold-400 mt-0.5 shrink-0" />
                      <span>
                        <b className="text-obsidian-100">{c.name}</b>
                        {c.follows ? ` — one for every ${optById[c.follows]?.name?.toLowerCase() || 'piece'}` : Number(c.qty.max) > Number(c.qty.min) ? ` — choose ${c.qty.min} to ${c.qty.max}` : c.qty.min > 1 ? ` — ${c.qty.min} pieces` : ''}
                        {c.optional ? ' (optional)' : ''}
                        {c.sizes.length > 1 ? `, ${c.perUnitSize && c.qty.max > 1 ? 'each in its own' : 'in your'} ${c.sizeLabel.toLowerCase()}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="glass-card p-6 md:p-8 border-l-2 !border-l-gold-400">
              <h4 className="text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-500 mb-3">Caring for your set</h4>
              <ul className="space-y-2 text-sm text-obsidian-300 leading-relaxed list-disc pl-5">{CARE.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </div>
        )}

        {tab === 'details' && (
          <div className="space-y-8">
            <Block icon={Gem} title="Your set, as selected">
              <Row label="Metal" value={metal ? `${metal.metal} ${metal.purity}` : null} />
              <Row label="Colour" value={sel.col} />
              <Row label="Stone" value={stoneLabel} />
              <Row label="Pieces in the set" value={pieces ? String(pieces) : null} />
              <Row label="Total metal weight" value={quote?.weight ? `${quote.weight} g` : null} />
              <Row label="Hallmark" value={o?.huid ? 'BIS hallmarked, HUID on every piece' : null} />
              <Row label="Made" value="Made to order for you" />
            </Block>

            <Block icon={Layers} title="What's in your set">
              {included.map((c) => {
                const meta = optById[c.id] || {};
                const sizes = (c.units || []).map((u) => u.size).filter(Boolean);
                return (
                  <div key={c.id} className="py-4">
                    <div className="flex flex-wrap justify-between gap-3">
                      <span className="text-obsidian-50 font-medium">{c.name}{c.count > 1 ? ` × ${c.count}` : ''}<span className="text-xs text-obsidian-400 font-normal ml-2">{meta.catName}</span></span>
                      <span className="text-sm text-obsidian-300 tabular-nums">{c.weight ? `${c.weight} g` : ''}</span>
                    </div>
                    {sizes.length > 0 && <p className="text-xs text-obsidian-400 mt-1">{meta.sizeLabel || 'Size'}: {sizes.join(', ')}</p>}
                    {(meta.stoneLayout || []).length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {meta.stoneLayout.map((g) => (
                          <li key={g.pos} className="text-xs text-obsidian-300 flex gap-2">
                            <Diamond size={12} className="text-gold-400 mt-0.5 shrink-0" />
                            {g.pos}: {g.pcs} × {g.ctEach} ct {g.shape}, {g.setting} · {g.mode === 'fixed' ? g.stone : stoneLabel || 'your chosen stone'}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {optionalOff.length > 0 && (
                <p className="py-3 text-xs text-obsidian-400">Not included (you can add): {optionalOff.map((c) => c.name).join(', ')}</p>
              )}
            </Block>

            <Block icon={ShieldCheck} title="Good to know">
              <Row label="Price" value="Live — follows today's metal rate" />
              <Row label="Change pieces or sizes" value="Use the set builder above" />
              <Row label="Occasion" value={kit.occasion} />
            </Block>
          </div>
        )}

        {tab === 'certification' && (
          <div className="glass-card p-8 md:p-10">
            <div className="flex items-start gap-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center shrink-0 shadow-gold-glow-strong">
                <FileCheck size={28} className="text-[#0A0A0A]" strokeWidth={1.5} />
              </div>
              <div className="space-y-4 text-obsidian-300 leading-relaxed">
                <p className="text-[10px] uppercase tracking-[0.28em] text-gold-500 font-semibold">Certified authentic</p>
                <h3 className="font-serif text-2xl md:text-3xl text-obsidian-50">Hallmarked, every piece</h3>
                <p>Every gold part of your set carries the BIS hallmark and its own 6-digit HUID, which you can verify on the BIS CARE app.</p>
                {(o?.stones || []).length > 0 && <p>Diamonds and gemstones are graded for colour, clarity and cut; laboratory-grown diamonds are always disclosed as such. A certificate from IGI or GIA is available on request.</p>}
                <p>An authenticity card listing the metal, purity and weight of each piece is included with your order.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
