// The six steps of the product editor. All prices shown come from the server preview.
import { inr } from '../../../../services/pricingEngineService';
import ImageUpload from '../../../common/ImageUpload';
import { Card, Grid, Field, TextIn, NumIn, Sel, Check, Chips, withPicked, Advanced, Table, Tag, Note, DelBtn, AddBtn, num, uid } from '../ui';

export const ROLE_L = { centre: 'Centre', side: 'Side', accent: 'Accent' };
const MODES = [['choice', 'Customer picks the stone'], ['same', "Same stone as the customer's pick"], ['fixed', 'One fixed stone']];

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
const SHORT_MAX = 160;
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
        <div className="mt-4"><Field label="Short description" hint={`One line under the name, also used by Google and link previews · ${(form.shortDescription || '').length}/${SHORT_MAX}`}><TextIn value={form.shortDescription} maxLength={SHORT_MAX} placeholder="e.g. 18K gold halo ring with a round lab-grown diamond" onChange={(v) => setForm({ ...form, shortDescription: v })} /></Field></div>
        <div className="mt-4"><Field label="Full description"><textarea className="input-glass min-h-[100px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What makes this piece special" /></Field></div>
      </Card>
      <SellCard spec={spec} setSpec={setSpec} readyTotal={readyTotal} setStep={setStep} />
      <Card title="Where customers find it">
        <h3 className="text-sm text-obsidian-200">Highlight on the homepage and in the shop</h3>
        <Chips all={places} on={places.map(([k]) => k).filter((k) => form[k])} onChange={(on) => setForm({ ...form, ...Object.fromEntries(places.map(([k]) => [k, on.includes(k)])) })} />
        <h3 className="text-sm text-obsidian-200 mt-4">Collections</h3><Chips all={collections.map((x) => [x.id, x.name])} on={form.collectionIds} onChange={(v) => setForm({ ...form, collectionIds: v })} />
        <h3 className="text-sm text-obsidian-200 mt-4">Occasion</h3><Chips all={withPicked(lists.occasions, spec.occasions)} on={spec.occasions || []} onChange={(v) => setSpec(['occasions'], v)} />
        <h3 className="text-sm text-obsidian-200 mt-4">For</h3><Chips all={withPicked(lists.genders, spec.gender)} on={spec.gender || []} onChange={(v) => setSpec(['gender'], v)} />
      </Card>
      <Advanced title="Product code" hint={spec.code ? `Used in every variant SKU: ${spec.code}` : 'Made from the name. Open to type your own.'}>
        <div className="max-w-sm"><Field label="Product code" hint="Used in every variant SKU"><TextIn value={spec.code || ''} placeholder={`${c.prefix}-${(form.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'NEW'} (auto)`} onChange={(v) => setSpec(['code'], v.toUpperCase())} /></Field></div>
      </Advanced>
    </>
  );
}

// ============================================================ 2. Metal & colour
export function StepMetals({ M, spec, setSpec, errors }) {
  const isCoin = spec.cat === 'coins';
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
                <div className="text-xs text-obsidian-400">Purity</div>
                <Chips all={purs.map((x) => x.k)} on={s.purities || []} onChange={(v) => setSpec(['metals', m.id, 'purities'], v)} />
                <div className="text-xs text-obsidian-400 mt-4">Colours</div>
                <Chips all={m.colours} on={s.colours || []} onChange={(v) => setSpec(['metals', m.id, 'colours'], v)} render={(v) => <span className="inline-flex items-center gap-2"><Swatch M={M} c={v} />{v}</span>} />
                <p className="text-xs text-obsidian-500 mt-3">{(s.purities || []).length} purity × {(s.colours || []).length} colour = {(s.purities || []).length * (s.colours || []).length} combinations</p>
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

// ============================================================ 4. Stones
export function StepStones({ M, spec, setSpec, preview, errors }) {
  const c = catOf(M, spec.cat), G = M.stones, s = spec.stones || { has: false, groups: [], offer: {}, natural: { on: false, list: [] } };
  const pair = c.sold === 'pair';
  const types = G.types.filter((t) => t.on && (t.family !== 'gemstone' || M.settings.gemstones));
  if (!s.has) {
    return (
      <Card title="Gemstones">
        <Check checked={false} onChange={() => {
          const tmpl = c.positions.find((x) => x.choose);
          setSpec(['stones'], { ...s, has: true, groups: s.groups?.length ? s.groups : tmpl ? [groupFromPos(M, tmpl, 'choice')] : [], offer: Object.keys(s.offer || {}).length ? s.offer : { lgd: { on: true, clarity: ['VS1'], colour: ['G'], parcel: ['VS-GH'], grades: [] } }, natural: s.natural || { on: false, list: [] } });
        }} label="This product has stones" />
        <p className="text-sm text-obsidian-400 mt-2">Plain metal: the price is metal + making + GST. Tick the box to lay out stones by position.</p>
      </Card>
    );
  }
  const gs = s.groups || [];
  const setG = (i, k, v) => {
    const g = { ...gs[i], [k]: v };
    if (k === 'mm' || k === 'shape') g.ctEach = ctForMm(M, g.shape, g.mm);
    setSpec(['stones', 'groups'], gs.map((x, j) => (j === i ? g : x)));
  };
  const used = gs.map((g) => g.pos);
  const offer = (id) => s.offer?.[id] || { on: false, clarity: [], colour: [], parcel: [], grades: [] };
  const mainI = gs.findIndex((g) => g.price === 'choice');
  return (
    <>
      <Card title="Stone layout" right={<Check checked onChange={() => setSpec(['stones', 'has'], false)} label="This product has stones" />}
        hint={`For each spot: pick the size and count, then say which stone goes there.${pair ? ` ${c.name} are sold as a pair: enter pieces for one earring; totals are doubled.` : ''}`}>
        {errors.filter((e) => /stone/i.test(e)).map((e) => <Note key={e} tone="bad">{e}</Note>)}
        {gs.map((g, i) => {
          const mm = G.mm.filter((r) => r.shape === g.shape).sort((a, b) => a.mm - b.mm);
          return (
            <div key={i} className="mt-4 p-4 rounded-xl border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2"><b className="text-obsidian-100">{i + 1}. {g.pos}</b><Tag>{ROLE_L[g.role] || g.role}</Tag></span>
                <span className="flex items-center gap-2"><Tag tone="gold">{num(g.pcs) * (pair ? 2 : 1)} pcs · {(num(g.pcs) * num(g.ctEach) * (pair ? 2 : 1)).toFixed(3)} ct</Tag><DelBtn onClick={() => setSpec(['stones', 'groups'], gs.filter((_, j) => j !== i))} /></span>
              </div>
              <Grid cols="md:grid-cols-5">
                <Field label="Stone size"><Sel value={String(g.mm)} onChange={(v) => setG(i, 'mm', v === '' ? '' : Number(v))} options={[['', 'Custom (type ct)'], ...mm.map((r) => [String(r.mm), `${r.mm} mm ≈ ${r.ct} ct`])]} /></Field>
                <Field label="Carat per stone"><NumIn value={g.ctEach} onChange={(v) => setG(i, 'ctEach', v)} /></Field>
                <Field label={pair ? 'Pieces (one earring)' : 'Pieces'}><NumIn value={g.pcs} onChange={(v) => setG(i, 'pcs', v)} /></Field>
                <Field label="Shape"><Sel value={g.shape} onChange={(v) => setG(i, 'shape', v)} options={G.shapes.map((x) => x.name)} /></Field>
                <Field label="Setting"><Sel value={g.setting} onChange={(v) => setG(i, 'setting', v)} options={G.settings.map((x) => x.name)} /></Field>
              </Grid>
              <div className="text-xs text-obsidian-400 mt-3">Stone at this spot</div>
              <div className="flex flex-wrap gap-2 mt-2">
                {MODES.filter(([v]) => v !== 'same' || (mainI >= 0 && mainI !== i) || g.price === 'same').map(([v, l]) => (
                  <button key={v} type="button" onClick={() => setG(i, 'price', v)} className={`min-h-[34px] px-3 rounded-full border text-xs ${g.price === v ? 'bg-gold-400/15 border-gold-400/60 text-gold-300' : 'border-white/10 text-obsidian-300'}`}>{l}</button>
                ))}
              </div>
              {g.price === 'choice' && i === mainI && (
                <div className="mt-3">
                  <div className="text-xs text-obsidian-400">Stones the customer can pick here *</div>
                  <Chips all={types.map((t) => [t.id, t.name])} on={types.filter((t) => offer(t.id).on).map((t) => t.id)} onChange={(ids) => {
                    const next = { ...(s.offer || {}) };
                    for (const t of types) {
                      const o = next[t.id] || { on: false, clarity: [], colour: [], parcel: [], grades: [] };
                      const want = ids.includes(t.id);
                      if (want && !o.on) next[t.id] = { ...o, on: true, clarity: o.clarity.length ? o.clarity : [t.clarity.includes('VS1') ? 'VS1' : t.clarity[0]].filter(Boolean), colour: o.colour.length ? o.colour : [t.colour.includes('G') ? 'G' : t.colour[0]].filter(Boolean), parcel: o.parcel.length ? o.parcel : t.parcel.slice(0, 1), grades: o.grades.length ? o.grades : t.grades.slice(0, 1) };
                      else if (!want && o.on) next[t.id] = { ...o, on: false };
                    }
                    setSpec(['stones', 'offer'], next);
                  }} />
                  {types.filter((t) => offer(t.id).on).map((t) => {
                    const o = offer(t.id), k = ['stones', 'offer', t.id];
                    return (
                      <div key={t.id} className="mt-3 p-3 rounded-lg bg-white/[0.02] border border-white/5">
                        <b className="text-sm text-obsidian-100">{t.name}</b>
                        {t.family === 'gemstone' ? (<><div className="text-xs text-obsidian-400 mt-2">Grade</div><Chips all={t.grades} on={o.grades} onChange={(v) => setSpec([...k, 'grades'], v)} /></>) : (
                          <>
                            <div className="text-xs text-obsidian-400 mt-2">Clarity</div><Chips all={t.clarity} on={o.clarity} onChange={(v) => setSpec([...k, 'clarity'], v)} />
                            <div className="text-xs text-obsidian-400 mt-2">Colour</div><Chips all={t.colour} on={o.colour} onChange={(v) => setSpec([...k, 'colour'], v)} />
                            <div className="text-xs text-obsidian-400 mt-2">Small-stone (parcel) grade</div><Chips all={t.parcel} on={o.parcel} onChange={(v) => setSpec([...k, 'parcel'], v)} />
                          </>
                        )}
                      </div>
                    );
                  })}
                  <p className="text-xs text-obsidian-500 mt-2">{(preview?.options?.stones || []).length} choices for the customer. Prices come live from Master Panel › Stone prices.</p>
                </div>
              )}
              {g.price === 'choice' && i !== mainI && <p className="text-xs text-obsidian-500 mt-2">Priced by the customer's pick from <b>{gs[mainI]?.pos}</b>, at this stone's size.</p>}
              {g.price === 'same' && <p className="text-xs text-obsidian-500 mt-2">Follows the customer's stone at a small-stone grade (lab-grown if they pick lab-grown, natural if natural).</p>}
              {g.price === 'fixed' && (
                <Grid>
                  <Field label="Stone"><Sel value={g.st} onChange={(v) => setG(i, 'st', v)} options={types.map((t) => [t.id, t.name])} /></Field>
                  <Field label="Grade" hint="Blank = best available"><TextIn value={g.q} placeholder="e.g. VS1-G or AAA" onChange={(v) => setG(i, 'q', v)} /></Field>
                </Grid>
              )}
              <details className="mt-3"><summary className="text-xs text-gold-400 cursor-pointer">More options</summary>
                <Grid>
                  <Field label="Position name"><TextIn value={g.pos} onChange={(v) => setG(i, 'pos', v)} /></Field>
                  <Field label="Role"><Sel value={g.role} onChange={(v) => setG(i, 'role', v)} options={Object.entries(ROLE_L)} /></Field>
                  {chartOf(M, c) && <Field label="Extra stones per size step"><NumIn value={g.pcsStep} onChange={(v) => setG(i, 'pcsStep', v)} /></Field>}
                </Grid>
                {chartOf(M, c) && <Check checked={g.scale} onChange={(v) => setG(i, 'scale', v)} label="More stones on bigger sizes" />}
              </details>
            </div>
          );
        })}
        <div className="text-xs text-obsidian-400 mt-5">Add a spot</div>
        <div className="flex flex-wrap gap-2 mt-2">
          {c.positions.filter((x) => !used.includes(x.name)).map((x) => (
            <button key={x.name} type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec(['stones', 'groups'], [...gs, groupFromPos(M, x, mainI < 0 && x.choose ? 'choice' : x.choose && mainI < 0 ? 'choice' : 'same')])}>+ {x.name}</button>
          ))}
          <button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec(['stones', 'groups'], [...gs, { pos: 'Custom position', role: 'accent', slot: '', where: '', shape: 'Round', setting: 'Pavé', mm: 1.3, ctEach: ctForMm(M, 'Round', 1.3), pcs: 4, scale: false, pcsStep: 0, price: mainI < 0 ? 'choice' : 'same', st: 'lgd', q: '' }])}>+ Custom spot</button>
        </div>
      </Card>
      <Advanced title="Certified natural stones" filled={s.natural?.on} hint="One-of-a-kind stones with a certificate, offered as an extra choice for the main spot.">
        <Check checked={s.natural?.on} onChange={(v) => setSpec(['stones', 'natural', 'on'], v)} label="Offer certified natural stones" />
        {s.natural?.on && (
          <>
            {(s.natural.list || []).map((n, i) => {
              const k = ['stones', 'natural', 'list', i];
              return (
                <div key={n.id} className="mt-3 p-4 rounded-xl border border-white/10">
                  <div className="flex justify-between"><b className="text-obsidian-100">Certified stone {i + 1}</b><span className="flex gap-2 items-center">{n.sold ? <Tag>Sold</Tag> : <Tag tone="ok">Available</Tag>}<DelBtn onClick={() => setSpec(['stones', 'natural', 'list'], s.natural.list.filter((_, j) => j !== i))} /></span></div>
                  <Grid cols="md:grid-cols-4">
                    <Field label="Certificate no."><TextIn value={n.cert} onChange={(v) => setSpec([...k, 'cert'], v)} /></Field>
                    <Field label="Lab"><Sel value={n.lab} onChange={(v) => setSpec([...k, 'lab'], v)} options={G.labs.map((l) => l.name)} /></Field>
                    <Field label="Carat"><NumIn value={n.ct} onChange={(v) => setSpec([...k, 'ct'], v)} /></Field>
                    <Field label="Clarity"><Sel value={n.clarity} onChange={(v) => setSpec([...k, 'clarity'], v)} options={(G.types.find((t) => t.id === 'nd') || { clarity: [] }).clarity} /></Field>
                    <Field label="Colour"><Sel value={n.colour} onChange={(v) => setSpec([...k, 'colour'], v)} options={(G.types.find((t) => t.id === 'nd') || { colour: [] }).colour} /></Field>
                    <Field label="Selling price"><Sel value={n.manual ? '1' : ''} onChange={(v) => setSpec([...k, 'manual'], v === '1')} options={[['', 'Auto from Stone prices'], ['1', 'Manual price']]} /></Field>
                    {n.manual && <Field label="Manual price ₹"><NumIn value={n.price} onChange={(v) => setSpec([...k, 'price'], v)} /></Field>}
                    <Field label="Purchase cost ₹"><NumIn value={n.cost} placeholder="From Stone prices" onChange={(v) => setSpec([...k, 'cost'], v)} /></Field>
                  </Grid>
                </div>
              );
            })}
            <AddBtn onClick={() => setSpec(['stones', 'natural', 'list'], [...(s.natural.list || []), { id: uid('n'), cert: '', lab: 'GIA', ct: 0.5, clarity: 'VS1', colour: 'G', cut: 'Excellent', manual: false, price: '', cost: '', sold: false }])}>Add certified stone</AddBtn>
          </>
        )}
      </Advanced>
    </>
  );
}

// ============================================================ 5. Variants & pricing
export function StepPricing({ M, spec, setSpec, preview, calc, setCalc, readyOf, setReady }) {
  const counted = (spec.sell?.mode || 'mto') !== 'mto';
  const c = catOf(M, spec.cat);
  const tax = (id) => M.tax.find((t) => t.id === id) || M.tax[0];
  const variants = preview?.variants || [];
  const opts = preview?.options || { metals: [], sizes: [], stones: [] };
  const p = preview?.price;
  const setVar = (key, patch) => setSpec(['variants', key], { ...(spec.variants?.[key] || {}), ...patch });
  const curMetal = opts.metals.find((x) => x.value === calc.v) || opts.metals[0];
  return (
    <>
      <Card title="Price calculator" hint="Pick any combination to see exactly how its price is built. Uses your unsaved changes.">
        <Grid cols="md:grid-cols-5">
          <Field label="Metal & purity"><Sel value={calc.v || curMetal?.value || ''} onChange={(v) => setCalc({ ...calc, v, col: '' })} options={opts.metals.map((m) => [m.value, `${m.metal} ${m.purity}`])} /></Field>
          <Field label="Colour"><Sel value={calc.col || curMetal?.colours?.[0]?.name || ''} onChange={(v) => setCalc({ ...calc, col: v })} options={(curMetal?.colours || []).map((x) => x.name)} /></Field>
          {opts.sizes.length > 0 && <Field label={opts.sizeLabel}><Sel value={calc.sz || opts.baseSize} onChange={(v) => setCalc({ ...calc, sz: v })} options={opts.sizes} /></Field>}
          {opts.stones.length > 0 && <Field label="Stone"><Sel value={calc.opt || opts.stones[0].key} onChange={(v) => setCalc({ ...calc, opt: v })} options={opts.stones.map((x) => [x.key, x.label])} /></Field>}
          <Field label="Test discount (% off making)"><NumIn value={calc.disc || ''} onChange={(v) => setCalc({ ...calc, disc: v })} /></Field>
        </Grid>
        {p && !p.error && (
          <>
            {(p.warnings || []).map((w) => <Note key={w} tone="warn">{w}</Note>)}
            <Table head={['Line (admin view)', { t: 'Price', r: 1 }]}>
              <tr><td colSpan={2} className="text-xs text-obsidian-500">{p.weightHow}</td></tr>
              {p.lines.map((l, i) => (<tr key={i}><td className="whitespace-normal"><b className="text-obsidian-100">{l.label}</b>{l.how && <div className="text-xs text-obsidian-500">{l.how}</div>}</td><td className="text-right tabular-nums">{inr(l.value)}</td></tr>))}
              <tr><td className="font-semibold">Price before discount</td><td className="text-right font-semibold tabular-nums">{inr(p.pre)}</td></tr>
              {p.discount > 0 && <tr><td>Discount on making{p.discountNote && <div className="text-xs text-amber-400">{p.discountNote}</div>}</td><td className="text-right tabular-nums">− {inr(p.discount)}</td></tr>}
              <tr><td>GST {p.gstPct}% on {inr(p.taxable)}</td><td className="text-right tabular-nums">{inr(p.gst)}</td></tr>
              {p.rounding !== 0 && <tr><td>Rounding</td><td className="text-right tabular-nums">{inr(p.rounding, 2)}</td></tr>}
              <tr><td className="font-semibold">Customer pays</td><td className="text-right font-semibold text-gold-300 tabular-nums">{inr(p.total)}</td></tr>
              <tr><td className="text-xs text-obsidian-400">Your cost · margin</td><td className={`text-right text-xs tabular-nums ${p.belowFloor ? 'text-ruby-400' : 'text-jade-400'}`}>{inr(p.cost)} · {inr(p.margin)} = {p.marginPct}% (floor {p.floorPct}%)</td></tr>
            </Table>
          </>
        )}
      </Card>
      <Card title="Extra work on this design" hint="Adds to the making charge.">
        <Chips all={M.making.extras.map((x) => [x.name, `${x.name} (${x.type === 'pct' ? x.value + '% of making' : inr(x.value)})`])} on={spec.extras || []} onChange={(v) => setSpec(['extras'], v)} />
      </Card>
      <Card title="Physical variants" hint="Metal × colour × size. Untick a row to stop selling it. Prices are for the stone picked in the calculator."
        right={<><button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => { const next = { ...(spec.variants || {}) }; for (const v of variants) next[v.key] = { ...(next[v.key] || {}), off: false }; setSpec(['variants'], next); }}>Offer all</button></>}>
        {variants.length ? (
          <Table head={['On', 'Metal', 'Colour', c.sizeLabel || 'Size', { t: 'Weight', r: 1 }, { t: 'Price incl. GST', r: 1 }, { t: 'Margin', r: 1 }, ...(counted ? ['Ready pieces'] : [])]}>
            {variants.map((v) => (
              <tr key={v.key} className={v.off ? 'opacity-50' : ''}>
                <td><input type="checkbox" className="w-4 h-4 accent-gold-600" checked={!v.off} onChange={(e) => setVar(v.key, { off: !e.target.checked })} aria-label={`Offer ${v.key}`} /></td>
                <td>{metalName(M, v.mid)} {v.k}</td>
                <td><span className="inline-flex items-center gap-2"><Swatch M={M} c={v.col} />{v.col}</span></td>
                <td>{v.sz}</td>
                <td className="text-right tabular-nums">{v.weight} g</td>
                <td className="text-right tabular-nums font-semibold">{v.missing ? <Tag tone="bad">Incomplete</Tag> : inr(v.total)}</td>
                <td className={`text-right tabular-nums ${v.marginPct < (p?.floorPct || 0) ? 'text-ruby-400' : 'text-obsidian-300'}`}>{v.marginPct}%</td>
                {counted && <td className="w-28"><input type="number" min="0" step="1" inputMode="numeric" className="input-glass !py-1.5 !px-2 w-20 tabular-nums" value={readyOf(v.key)} disabled={v.off} onChange={(e) => setReady(v.key, e.target.value)} aria-label={`Ready pieces, ${metalName(M, v.mid)} ${v.k} ${v.col} ${v.sz}`} /></td>}
              </tr>
            ))}
          </Table>
        ) : <Note tone="warn">Finish Steps 2 and 3 to generate variants.</Note>}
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
