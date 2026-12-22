// The six steps of the product editor. All prices shown come from the server preview.
import { useMemo, useState } from 'react';
import { createEngine } from '@luxe/shared/pricing/engine';
import { inr } from '../../../../services/pricingEngineService';
import VariantList from './VariantList';
import ImageUpload from '../../../common/ImageUpload';
import { summaryOf } from '@luxe/shared/summary';
import { Card, Fold, Grid, Field, TextIn, NumIn, Sel, Check, Chips, MultiSelect, withPicked, Advanced, Table, Tag, Note, num } from '../ui';

export const ROLE_L = { centre: 'Centre', side: 'Side', accent: 'Accent' };


export const catOf = (M, id) => M.cats.find((c) => c.id === id) || M.cats[0];
export const chartOf = (M, c) => M.sizes.find((s) => s.id === c.chart);
export const ctForMm = (M, shape, mm) => {
  const hit = M.stones.mm.find((r) => r.shape === shape && Number(r.mm) === Number(mm))
    || M.stones.mm.filter((r) => r.shape === 'Round').reduce((b, r) => (!b || Math.abs(r.mm - mm) < Math.abs(b.mm - mm) ? r : b), null);
  return hit ? Number(hit.ct) : 0;
};
export const selPurities = (M, spec) => Object.entries(spec.metals || {}).filter(([mid, s]) => s?.on && M.metals.some((m) => m.id === mid)).flatMap(([mid, s]) => (s.purities || []).map((k) => `${mid}:${k}`));
export const metalName = (M, mid) => (M.metals.find((m) => m.id === mid) || {}).name || mid;
const hex = (M, c) => M.colourHex?.[c] || '#bbb';
export const Swatch = ({ M, c }) => <span className="inline-block w-3.5 h-3.5 rounded-full border border-black/20 align-middle" style={{ background: hex(M, c) }} />;

// group template from a jewellery-type position
export const groupFromPos = (M, x, price) => ({
  pos: x.name, role: x.role, slot: x.slot || '', where: x.where || '', shape: x.shape, setting: x.setting, mm: x.mm,
  ctEach: ctForMm(M, x.shape, x.mm), pcs: x.pcs, scale: !!x.follows, pcsStep: x.pcsStep || 0, price: price || (x.choose ? 'choice' : 'same'), st: 'lgd', q: '',
});

// ============================================================ 1. Basics
const SELL = [
  ['mto', 'Made to order', 'Made after the customer orders. Never sells out.'],
  ['ready', 'Ready to ship', 'Only the pieces you have. Shows "Sold out" when they are gone.'],
  ['both', 'Both', 'Ready pieces go first. When they run out, it is made to order.'],
];
function SellCard({ spec, setSpec, readyTotal, setStep }) {
  const mode = spec.sell?.mode || 'mto';
  return (
    <Card title="How is this sold?">
      <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label="How is this sold?">
        {SELL.map(([id, label, text]) => (
          <label key={id} className={`p-4 rounded-xl border cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold-400 ${mode === id ? 'border-gold-400 bg-gold-400/10' : 'border-white/10 hover:border-white/25'}`}>
            <span className="flex items-center gap-2 text-sm font-semibold text-obsidian-50">
              <input type="radio" name="sell-mode" className="w-4 h-4 accent-gold-600" checked={mode === id} onChange={() => setSpec(['sell', 'mode'], id)} /> {label}
            </span>
            <span className="block text-xs text-obsidian-400 mt-1.5">{text}</span>
          </label>
        ))}
      </div>
      {mode !== 'ready' && (
        <div className="max-w-xs mt-4"><Field label="Days to make" hint="Added to the delivery date the customer sees"><NumIn value={spec.sell?.makeDays ?? ''} placeholder="0" onChange={(v) => setSpec(['sell', 'makeDays'], v)} /></Field></div>
      )}
      {mode !== 'mto' && (
        <p className="text-sm text-obsidian-300 mt-4">Ready pieces: <b>{readyTotal}</b> · <button type="button" className="underline" onClick={() => setStep(5)}>set how many for each size in step 5</button></p>
      )}
      {mode === 'mto' && readyTotal > 0 && <Note tone="warn">You have {readyTotal} ready {readyTotal === 1 ? 'piece' : 'pieces'} counted. Saving as made to order clears that count. Choose &ldquo;Both&rdquo; to keep it.</Note>}
    </Card>
  );
}

export function StepBasics({ show, M, form, setForm, spec, setSpec, categories, collections, readyTotal, setStep }) {
  const c = catOf(M, spec.cat);
  const lists = M.lists || {};
  const places = [['isFeatured', 'Featured'], ['isBestSeller', 'Best sellers'], ['isNewArrival', 'New arrivals']];
  return (
    <>
      <Card title="Basics">
        <Grid cols="md:grid-cols-2">
          <Field label="Product name *" error={show && !form.name.trim() ? 'Required' : ''}><TextIn value={form.name} placeholder="e.g. Solitaire Halo Ring" onChange={(v) => setForm({ ...form, name: v })} /></Field>
          <Field label="Store category *" hint="Where it appears on the website" error={show && !form.categoryId ? 'Required' : ''}>
            <Sel value={form.categoryId} onChange={(v) => setForm({ ...form, categoryId: v })} options={[['', 'Choose'], ...categories.map((x) => [x.id, x.name])]} />
          </Field>
          <Field label="Jewellery type *" hint="Fills size chart, making rule, GST and stone positions"><Sel value={spec.cat} onChange={(v) => setSpec(['cat'], v)} options={M.cats.map((x) => [x.id, x.name])} /></Field>
          <Field label="Design complexity"><Sel value={spec.complexity || 'Standard'} onChange={(v) => setSpec(['complexity'], v)} options={M.making.complexity.map((x) => [x.name, `${x.name}${Number(x.pct) ? ` (+${x.pct}% making)` : ''}`])} /></Field>
        </Grid>
        <div className="mt-4"><Field label="Description" hint={`The first sentence also shows under the name, in search results and in link previews${summaryOf(form.description) ? `: “${summaryOf(form.description)}”` : ''}`}><textarea className="input-glass min-h-[110px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. 18K gold halo ring with a round lab-grown diamond. Tell what makes the piece special, how it is made and how to wear it." /></Field></div>
      </Card>
      <Card title="Where customers find it">
        <Grid cols="md:grid-cols-2">
          <Field label="Highlight"><MultiSelect label="Highlight" all={places} on={places.map(([k]) => k).filter((k) => form[k])} placeholder="Not highlighted" onChange={(on) => setForm({ ...form, ...Object.fromEntries(places.map(([k]) => [k, on.includes(k)])) })} /></Field>
          <Field label="Collections"><MultiSelect label="Collections" all={collections.map((x) => [x.id, x.name])} on={form.collectionIds} placeholder="No collection" onChange={(v) => setForm({ ...form, collectionIds: v })} /></Field>
          <Field label="Occasion"><MultiSelect label="Occasion" all={withPicked(lists.occasions, spec.occasions)} on={spec.occasions || []} placeholder="Any occasion" onChange={(v) => setSpec(['occasions'], v)} /></Field>
          <Field label="For"><MultiSelect label="For" all={withPicked(lists.genders, spec.gender)} on={spec.gender || []} placeholder="Everyone" onChange={(v) => setSpec(['gender'], v)} /></Field>
        </Grid>
      </Card>
      <SellCard spec={spec} setSpec={setSpec} readyTotal={readyTotal} setStep={setStep} />
      <Advanced title="Product code" hint={spec.code ? `Used in every variant SKU: ${spec.code}` : 'Made from the name. Open to type your own.'}>
        <div className="max-w-sm"><Field label="Product code" hint="Used in every variant SKU"><TextIn value={spec.code || ''} placeholder={`${c.prefix}-${(form.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'NEW'} (auto)`} onChange={(v) => setSpec(['code'], v.toUpperCase())} /></Field></div>
      </Advanced>
    </>
  );
}

// ============================================================ 2. Metal & colour

/** Optional metal rate typed on one product: hidden behind a small link; the base purity's rate
 *  (e.g. 24K) carries to every picked purity by fineness and those rates are shown, not typed. */
function ProductRate({ E, m, picked, spec, setSpec }) {
  const ov = spec.rateOv || {}, mine = Object.keys(ov).filter((k) => k.startsWith(`${m.id}:`) && String(ov[k] ?? '').trim() !== '');
  const [open, setOpen] = useState(mine.length > 0);
  const baseKey = `${m.id}:${m.base}`, today = E.pRate(m.id, m.base);
  const clear = () => { const next = { ...ov }; for (const k of Object.keys(next)) if (k.startsWith(`${m.id}:`)) delete next[k]; setSpec(['rateOv'], next); setOpen(false); };
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} className="mt-3 text-xs text-obsidian-400 underline underline-offset-2 hover:text-amber-400">
      Use a manual {m.name.toLowerCase()} rate for this product
    </button>
  );
  const others = picked.filter((k) => k !== m.base && m.purities.some((x) => x.k === k));
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-obsidian-300">
      <label className="inline-flex items-center gap-2">
        <span className="font-semibold text-obsidian-200">{m.base} rate</span>
        <NumIn className="!w-32 !py-1 !text-sm" aria-label={`${m.name} ${m.base} rate for this product, rupees per gram`} value={ov[baseKey] ?? ''} placeholder={today ? `${inr(today.sell)}/g` : '₹ per gram'} onChange={(v) => setSpec(['rateOv', baseKey], v)} />
        <span className="text-obsidian-500">/g</span>
      </label>
      {others.map((k) => { const r = E.rateFor(spec, m.id, k); return <span key={k} data-rate={k}><span className="font-semibold text-obsidian-200">{k}</span> {r ? `${inr(r.sell)}/g` : '-'}</span>; })}
      <button type="button" onClick={clear} className="text-obsidian-500 underline underline-offset-2 hover:text-amber-400">Use today&apos;s rate</button>
    </div>
  );
}

export function StepMetals({ M, spec, setSpec, errors }) {
  const isCoin = spec.cat === 'coins';
  const E = useMemo(() => createEngine(M), [M]);
  return (
    <>
      {errors.some((e) => /metal and purity/.test(e)) && <Note tone="bad">Turn on at least one metal below.</Note>}
      {M.metals.map((m) => {
        const s = (spec.metals || {})[m.id] || {}, on = !!s.on;
        const purs = m.purities.filter((x) => (x.use === 'coins') === isCoin || (s.purities || []).includes(x.k));
        return (
          <Card key={m.id} title={m.name} right={<Check checked={on} onChange={(v) => {
            const next = { ...s, on: v };
            if (v && !(s.colours || []).length) next.colours = m.colours.slice();
            if (v && !(s.purities || []).length) next.purities = purs.slice(0, 1).map((x) => x.k);
            setSpec(['metals', m.id], next);
            if (v && !(spec.wt || {})[m.id]) setSpec(['wt', m.id], { w: '', pur: next.purities[0] || '', step: '' });
          }} label={on ? 'Offered' : 'Offer this metal'} />}>
            {on && (
              <>
                <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3 gap-y-1">
                  <div className="text-xs text-obsidian-400">Purity</div>
                  <div className="[&>div]:mt-0"><Chips all={purs.map((x) => x.k)} on={s.purities || []} onChange={(v) => setSpec(['metals', m.id, 'purities'], v)} /></div>
                  <div className="text-xs text-obsidian-400">Colours</div>
                  <div className="[&>div]:mt-0 mt-2"><Chips all={m.colours} on={s.colours || []} onChange={(v) => setSpec(['metals', m.id, 'colours'], v)} render={(v) => <span className="inline-flex items-center gap-2"><Swatch M={M} c={v} />{v}</span>} /></div>
                </div>
                <p className="text-[11px] text-obsidian-500 mt-2">{(s.purities || []).length} × {(s.colours || []).length} = {(s.purities || []).length * (s.colours || []).length} combinations</p>
                {(s.purities || []).length > 0 && <ProductRate E={E} m={m} picked={s.purities} spec={spec} setSpec={setSpec} />}
                {errors.filter((e) => e.includes(m.name)).map((e) => <Note key={e} tone="bad">{e}</Note>)}
              </>
            )}
          </Card>
        );
      })}
    </>
  );
}

// ============================================================ 3. Size & weight
export function StepSizeWeight({ show, M, spec, setSpec, preview, errors }) {
  const c = catOf(M, spec.cat), ch = chartOf(M, c), all = ch ? ch.sizes.map((s) => String(s.l)) : [];
  const pair = c.sold === 'pair';
  const onMetals = M.metals.filter((m) => spec.metals?.[m.id]?.on && (spec.metals[m.id].purities || []).length);
  const purs = selPurities(M, spec);
  const sizes = all.length ? all.filter((s) => (spec.sizes || []).includes(s)) : ['—'];
  const variants = preview?.variants || [];
  const firstCol = (mid) => (spec.metals?.[mid]?.colours || [])[0];
  const vOf = (pk, sz) => { const [mid, k] = pk.split(':'); return variants.find((v) => v.mid === mid && v.k === k && v.sz === sz && v.col === firstCol(mid)); };
  return (
    <>
      <Card title={all.length ? 'Sizes offered' : 'Size'}>
        {all.length ? (
          <>
            <Chips all={all} on={spec.sizes || []} onChange={(v) => { setSpec(['sizes'], all.filter((s) => v.includes(s))); if (!v.includes(String(spec.baseSize))) setSpec(['baseSize'], all.find((s) => v.includes(s)) || ''); }} />
            <div className="flex gap-2 mt-3"><button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec(['sizes'], all)}>All sizes</button><button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec(['sizes'], [])}>Clear</button></div>
            <div className="max-w-xs"><Grid cols="md:grid-cols-1"><Field label="Base size (weights below are for this size) *"><Sel value={spec.baseSize || ''} onChange={(v) => setSpec(['baseSize'], v)} options={[['', 'Choose'], ...all.filter((s) => (spec.sizes || []).includes(s))]} /></Field></Grid></div>
            <p className="text-xs text-obsidian-500 mt-3">{ch.name}: {ch.mode === 'grams' ? `+${ch.step} g per size for 18K gold, adjusted for heavier or lighter metals` : ch.mode === 'pct' ? `${ch.step}% per size` : 'weight follows the length'}. Change it in Master Panel › Sizes, or type a step for one metal below.</p>
          </>
        ) : <p className="text-sm text-obsidian-400">{c.name} have no size, so each metal needs one weight.{pair ? ' Enter the weight of both pieces together.' : ''}</p>}
      </Card>
      <Card title="Weight for each metal" hint="Each metal is weighed separately: a silver or platinum version is not the same weight as gold.">
        {!onMetals.length && <Note tone="warn">Pick metals and purities in Step 2 first.</Note>}
        {onMetals.map((m) => {
          const W = spec.wt?.[m.id] || {}, mp = spec.metals[m.id].purities;
          return (
            <div key={m.id} className="mt-3 p-4 rounded-xl border border-white/10">
              <b className="text-obsidian-100">{m.name}</b> <span className="text-xs text-obsidian-500">{mp.join(', ')}</span>
              <Grid>
                <Field label={`Net weight${all.length ? ` at size ${spec.baseSize || '…'}` : ''} (g)${pair ? ', both pieces' : ''} *`} error={show && !(num(W.w) > 0) ? 'Required' : ''}><NumIn value={W.w} placeholder={m.id === 'silver' ? '4.2' : '3.0'} onChange={(v) => setSpec(['wt', m.id, 'w'], v)} /></Field>
                <Field label="Weighed in"><Sel value={mp.includes(W.pur) ? W.pur : mp[0]} onChange={(v) => setSpec(['wt', m.id, 'pur'], v)} options={mp.map((k) => [k, `${m.name} ${k}`])} /></Field>
                {all.length > 0 && <Field label="Change per size step (g)" hint="Blank = use the size chart"><NumIn value={W.step} onChange={(v) => setSpec(['wt', m.id, 'step'], v)} /></Field>}
              </Grid>
              {mp.length > 1 && <p className="text-xs text-obsidian-500 mt-2">Other purities are worked out from this weight by alloy density.</p>}
            </div>
          );
        })}
      </Card>
      {purs.length > 0 && (
        <Advanced title="Weight of every variant" filled={Object.values(spec.overrides || {}).some((x) => x !== '' && x != null)} hint="Calculated by the server. Type a weight only for a size you have actually weighed and found different.">
          <Table head={[c.sizeLabel || 'Size', ...purs.map((pk) => ({ t: `${metalName(M, pk.split(':')[0])} ${pk.split(':')[1]}`, r: 1 }))]}>
            {sizes.map((sz) => (
              <tr key={sz} className={sz === String(spec.baseSize) ? 'bg-white/[0.03]' : ''}>
                <td className="font-semibold">{sz}{sz === String(spec.baseSize) && <span className="ml-2"><Tag>base</Tag></span>}</td>
                {purs.map((pk) => {
                  const v = vOf(pk, sz), key = `${pk}|${sz}`, ov = spec.overrides?.[key];
                  return (
                    <td key={pk} className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <NumIn className="!w-24 text-right" value={ov ?? ''} placeholder={v ? String(v.weight) : '—'} onChange={(x) => setSpec(['overrides', key], x)} aria-label={`${key} weight`} />
                        <span className="text-xs text-obsidian-500 w-20 text-left">{ov !== undefined && ov !== '' ? 'weighed' : v ? inr(v.total) : ''}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </Table>
          <p className="text-xs text-obsidian-500 mt-2">Placeholder = calculated weight. Prices shown are for the first colour and the default stone, before discounts.</p>
        </Advanced>
      )}
      {errors.filter((e) => /size|weight/i.test(e)).map((e) => <Note key={e} tone="bad">{e}</Note>)}
    </>
  );
}

// ============================================================ 5. Variants & pricing
export function StepPricing({ M, spec, setSpec, preview, calc, setCalc, readyOf, setReady }) {
  const counted = (spec.sell?.mode || 'mto') !== 'mto';
  const c = catOf(M, spec.cat);
  const tax = (id) => M.tax.find((t) => t.id === id) || M.tax[0];
  // the tick follows the click at once; prices follow when the server answers
  const variants = (preview?.variants || []).map((v) => ({ ...v, off: !!(spec.variants?.[v.key]?.off ?? v.off) }));
  const opts = preview?.options || { metals: [], sizes: [], stones: [] };
  const p = preview?.price;
  const [lines, setLines] = useState(false);
  const setOff = (keys, off) => setSpec(['variants'], { ...(spec.variants || {}), ...Object.fromEntries(keys.map((k) => [k, { ...(spec.variants?.[k] || {}), off }])) });
  const setVar = (key, patch) => setSpec(['variants', key], { ...(spec.variants?.[key] || {}), ...patch });
  const curMetal = opts.metals.find((x) => x.value === calc.v) || opts.metals[0];
  return (
    <>
      <Card title="Price calculator" hint="Pick any combination to see its price, unsaved changes included.">
        <Grid cols="md:grid-cols-3">
          <Field label="Metal & purity"><Sel value={calc.v || curMetal?.value || ''} onChange={(v) => setCalc({ ...calc, v, col: '' })} options={opts.metals.map((m) => [m.value, `${m.metal} ${m.purity}`])} /></Field>
          <Field label="Colour"><Sel value={calc.col || curMetal?.colours?.[0]?.name || ''} onChange={(v) => setCalc({ ...calc, col: v })} options={(curMetal?.colours || []).map((x) => x.name)} /></Field>
          {opts.sizes.length > 0 && <Field label={opts.sizeLabel}><Sel value={calc.sz || opts.baseSize} onChange={(v) => setCalc({ ...calc, sz: v })} options={opts.sizes} /></Field>}
          {opts.stones.length > 0 && <Field label="Stone"><Sel value={calc.opt || opts.stones[0].key} onChange={(v) => setCalc({ ...calc, opt: v })} options={opts.stones.map((x) => [x.key, x.label])} /></Field>}
          <Field label="Test discount (% of making)"><NumIn value={calc.disc || ''} onChange={(v) => setCalc({ ...calc, disc: v })} /></Field>
        </Grid>
        {p && !p.error && (
          <>
            {(p.warnings || []).map((w) => <Note key={w} tone="warn">{w}</Note>)}
            <Fold title={`Customer pays ${inr(p.total)}`} summary={<>your cost {inr(p.cost)} · <span className={p.belowFloor ? 'text-ruby-400' : 'text-jade-400'}>margin {inr(p.margin)} ({p.marginPct}%, lowest allowed {p.floorPct}%)</span></>} open={lines} onToggle={() => setLines(!lines)}>
            <Table head={['Line (admin view)', { t: 'Price', r: 1 }]}>
              <tr><td colSpan={2} className="text-xs text-obsidian-500">{p.weightHow}</td></tr>
              {p.lines.map((l, i) => (<tr key={i}><td className="whitespace-normal"><b className="text-obsidian-100">{l.label}</b>{l.how && <div className="text-xs text-obsidian-500">{l.how}</div>}</td><td className="text-right tabular-nums">{inr(l.value)}</td></tr>))}
              <tr><td className="font-semibold">Price before discount</td><td className="text-right font-semibold tabular-nums">{inr(p.pre)}</td></tr>
              {p.discount > 0 && <tr><td>Discount on making{p.discountNote && <div className="text-xs text-amber-400">{p.discountNote}</div>}</td><td className="text-right tabular-nums">− {inr(p.discount)}</td></tr>}
              <tr><td>GST {p.gstPct}% on {inr(p.taxable)}</td><td className="text-right tabular-nums">{inr(p.gst)}</td></tr>
              {p.rounding !== 0 && <tr><td>Rounding</td><td className="text-right tabular-nums">{inr(p.rounding, 2)}</td></tr>}
              <tr><td className="font-semibold">Customer pays</td><td className="text-right font-semibold text-gold-300 tabular-nums">{inr(p.total)}</td></tr>
            </Table>
            </Fold>
          </>
        )}
      </Card>
      <Card title="Extra work on this design" hint="Adds to the making charge.">
        <Chips all={M.making.extras.map((x) => [x.name, `${x.name} (${x.type === 'pct' ? x.value + '% of making' : inr(x.value)})`])} on={spec.extras || []} onChange={(v) => setSpec(['extras'], v)} />
      </Card>
      <Card title="Variants" hint="Every metal, colour and size you can sell. Untick what you don't. Prices are for the stone picked in the calculator."
        right={variants.some((v) => v.off) && <button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setOff(variants.map((v) => v.key), false)}>Sell all</button>}>
        {variants.length ? <VariantList M={M} variants={variants} sizeLabel={c.sizeLabel || 'Size'} floorPct={p?.floorPct || 0} counted={counted} readyOf={readyOf} setReady={setReady} setOff={setOff} />
          : <Note tone="warn">Finish Steps 2 and 3 to generate variants.</Note>}
      </Card>
      {counted && variants.some((v) => !v.off && Number(readyOf(v.key)) > 0) && (
        <Card title="HUID numbers (optional)" hint="For your own record. Separate several with a comma.">
          {variants.filter((v) => !v.off && Number(readyOf(v.key)) > 0).map((v) => (
            <div key={v.key} className="mt-3"><Field label={`${metalName(M, v.mid)} ${v.k} · ${v.col}${v.sz !== '—' ? ` · ${v.sz}` : ''}`}>
              <TextIn value={spec.variants?.[v.key]?.huid || ''} placeholder="e.g. AB12CD, EF34GH" onChange={(x) => setVar(v.key, { huid: x.toUpperCase() })} />
            </Field></div>
          ))}
        </Card>
      )}
      <Advanced title="Special pricing for this product" filled={['makingRule', 'makingMode', 'wastOv', 'gstOv', 'lab'].some((k) => spec[k])} hint="Making, wastage, GST and certificate come from the Master Panel. Open only if this design is different.">
        <Grid cols="md:grid-cols-3">
          <Field label="Making rule"><Sel value={spec.makingRule || ''} onChange={(v) => setSpec(['makingRule'], v)} options={[['', 'Automatic (best match)'], ...M.making.rules.filter((r) => r.on !== false).map((r) => [r.id, r.name])]} /></Field>
          <Field label="Making override"><Sel value={spec.makingMode || ''} onChange={(v) => setSpec(['makingMode'], v)} options={[['', 'None: use the rule'], ['perG', '₹ per gram'], ['pct', '% of metal value'], ['flat', 'Flat ₹ per piece']]} /></Field>
          {spec.makingMode && <Field label={spec.makingMode === 'pct' ? 'Making % of metal' : spec.makingMode === 'flat' ? 'Making ₹ per piece' : 'Making ₹ per gram'}><NumIn value={spec.makingOv} onChange={(v) => setSpec(['makingOv'], v)} /></Field>}
          <Field label="Wastage % (override)"><NumIn value={spec.wastOv} placeholder={`Rule or ${M.settings.wastage}% default`} onChange={(v) => setSpec(['wastOv'], v)} /></Field>
          <Field label="GST"><Sel value={spec.gstOv || ''} onChange={(v) => setSpec(['gstOv'], v)} options={[['', `Jewellery type: ${tax(c.gst).name} ${tax(c.gst).rate}%`], ...M.tax.map((t) => [t.id, `${t.name} ${t.rate}%`])]} /></Field>
          {spec.stones?.has && <Field label="Certificate"><Sel value={spec.lab || ''} onChange={(v) => setSpec(['lab'], v)} options={[['', 'None'], ...M.stones.labs.map((l) => [l.name, `${l.name} (+${inr(l.charge)})`])]} /></Field>}
        </Grid>
      </Advanced>
    </>
  );
}

// ============================================================ 6. Media & publish
export function StepMedia({ show, form, setForm }) {
  return (
    <>
      <Card title="Images" hint="Up to 8 images. The first (or the one marked primary) is the thumbnail.">
        <ImageUpload folder="products" multiple maxFiles={8} label="" currentImages={form.images}
          onUploadMultiple={(imgs) => setForm((f) => ({ ...f, images: [...f.images, ...(imgs || []).map((img, i) => ({ url: img.url, publicId: img.publicId || null, altText: '', isPrimary: f.images.length === 0 && i === 0 }))] }))}
          onRemove={(idx) => setForm((f) => { const next = f.images.filter((_, i) => i !== idx); if (next.length && !next.some((x) => x.isPrimary)) next[0] = { ...next[0], isPrimary: true }; return { ...f, images: next }; })}
          onSetPrimary={(idx) => setForm((f) => ({ ...f, images: f.images.map((x, i) => ({ ...x, isPrimary: i === idx })) }))}
          onAltChange={(idx, text) => setForm((f) => ({ ...f, images: f.images.map((x, i) => (i === idx ? { ...x, altText: text } : x)) }))} showAltErrors={show} />
      </Card>
      <Card title="Status">
        <div className="max-w-sm">
          <Field label="Status"><Sel value={form.isActive ? 'active' : 'draft'} onChange={(v) => setForm({ ...form, isActive: v === 'active' })} options={[['draft', 'Draft (hidden)'], ['active', 'Active (live)']]} /></Field>
        </div>
        <p className="text-xs text-obsidian-500 mt-3">A product with missing information is saved as a draft automatically, so customers never see a wrong price.</p>
      </Card>
    </>
  );
}
