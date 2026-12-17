import { inr } from '../../../../services/pricingEngineService';
import ImageUpload from '../../../common/ImageUpload';
import SetConfigurator from '../../../kit/SetConfigurator';
import { Card, Grid, Field, TextIn, NumIn, Sel, Check, Chips, Table, Tag, Note, DelBtn, num, uid } from '../ui';
import { catOf, chartOf, ctForMm, groupFromPos, metalName } from '../product/ProductSteps';

export const KIT_TYPES = [
  ['HATH_PHOOL', 'Hathphool'], ['BRIDAL_SET', 'Bridal set'], ['NECKLACE_SET', 'Necklace set'], ['NECKLACE_EARRING_SET', 'Necklace + earrings'],
  ['COUPLE_BANDS', 'Couple bands'], ['RING_BRACELET_SET', 'Ring + bracelet'], ['BANGLE_SET', 'Bangle set'], ['ANKLET_SET', 'Anklet pair'], ['CUSTOM_BUNDLE', 'Custom set'],
];

export function newComp(M, catId, patch = {}) {
  const c = catOf(M, catId), ch = chartOf(M, c);
  return {
    id: uid('c'), name: c.name.replace(/s$/, ''), cat: c.id,
    qty: { min: 1, max: 1, def: 1 }, optional: false, defaultOn: true, follows: '', perUnitSize: true,
    wt: {}, sizes: ch ? ch.sizes.map((s) => String(s.l)) : [], baseSize: ch ? ch.base : '', overrides: {},
    stones: { has: false, groups: [] }, makingRule: '', makingMode: '', makingOv: '', wastOv: '', complexity: '', extras: [],
    ...patch,
  };
}

// ready-made layouts; weights are filled by the admin
export function template(M, kind) {
  const C = (cat, p) => newComp(M, cat, p);
  if (kind === 'HATH_PHOOL') {
    const ring = C('ring', { name: 'Ring', qty: { min: 1, max: 5, def: 1 } });
    return [C('medallion', { name: 'Medallion', optional: true, defaultOn: true }), ring, C('fingerchain', { name: 'Finger chain', follows: ring.id }), C('bracelet', { name: 'Bracelet' })];
  }
  if (kind === 'BRIDAL_SET') return [C('necklace', { name: 'Necklace' }), C('earrings', { name: 'Earrings' }), C('maangtikka', { name: 'Maang tikka', optional: true }), C('ring', { name: 'Ring', optional: true, defaultOn: false })];
  if (kind === 'NECKLACE_SET' || kind === 'NECKLACE_EARRING_SET') return [C('necklace', { name: 'Necklace' }), C('earrings', { name: 'Earrings' })];
  if (kind === 'COUPLE_BANDS') return [C('ring', { name: 'Band', qty: { min: 2, max: 2, def: 2 } })];
  if (kind === 'RING_BRACELET_SET') return [C('ring', { name: 'Ring' }), C('bracelet', { name: 'Bracelet' })];
  if (kind === 'BANGLE_SET') return [C('bangle', { name: 'Bangle', qty: { min: 2, max: 8, def: 2 }, perUnitSize: false })];
  if (kind === 'ANKLET_SET') return [C('anklet', { name: 'Anklet', qty: { min: 2, max: 2, def: 2 }, perUnitSize: false })];
  return [];
}

// ============================================================ 1. Basics
export function SetBasics({ show, M, form, setForm, spec, setSpec, categories, collections, applyTemplate }) {
  const lists = M.lists || {};
  return (
    <Card title="Basics">
      <Grid cols="md:grid-cols-2">
        <Field label="Set name *" error={show && !form.name.trim() ? 'Required' : ''}><TextIn value={form.name} placeholder="e.g. Kundan Hathphool" onChange={(v) => setForm({ ...form, name: v })} /></Field>
        <Field label="Set type"><Sel value={form.kitType} onChange={(v) => setForm({ ...form, kitType: v })} options={KIT_TYPES} /></Field>
        <Field label="Store category" hint="Optional"><Sel value={form.categoryId} onChange={(v) => setForm({ ...form, categoryId: v })} options={[['', 'None'], ...categories.map((x) => [x.id, x.name])]} /></Field>
        <Field label="Design complexity" hint="Components can override"><Sel value={spec.complexity || 'Standard'} onChange={(v) => setSpec(['complexity'], v)} options={M.making.complexity.map((x) => [x.name, `${x.name}${Number(x.pct) ? ` (+${x.pct}% making)` : ''}`])} /></Field>
      </Grid>
      {!spec.components.length && form.kitType !== 'CUSTOM_BUNDLE' && (
        <Note>Start from the {KIT_TYPES.find((k) => k[0] === form.kitType)?.[1]} layout? <button type="button" className="underline font-semibold ml-1" onClick={() => applyTemplate(form.kitType)}>Add its components</button></Note>
      )}
      <h3 className="text-sm text-obsidian-200 mt-5">Show in store sections</h3><Chips all={lists.sections || []} on={spec.sections || []} onChange={(v) => setSpec(['sections'], v)} />
      <h3 className="text-sm text-obsidian-200 mt-4">Collections</h3><Chips all={collections.map((x) => [x.id, x.name])} on={form.collectionIds} onChange={(v) => setForm({ ...form, collectionIds: v })} />
      <h3 className="text-sm text-obsidian-200 mt-4">Occasion</h3><Chips all={lists.occasions || []} on={spec.occasions || []} onChange={(v) => setSpec(['occasions'], v)} />
      <div className="mt-5"><Field label="Description"><textarea className="input-glass min-h-[100px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
    </Card>
  );
}

// ============================================================ 3. Components
function ComponentCard({ show, M, spec, setSpec, i, onMove }) {
  const comp = spec.components[i], b = ['components', i];
  const c = catOf(M, comp.cat), ch = chartOf(M, c), all = ch ? ch.sizes.map((s) => String(s.l)) : [];
  const metals = M.metals.filter((m) => spec.metals?.[m.id]?.on && (spec.metals[m.id].purities || []).length);
  const others = spec.components.filter((x) => x.id !== comp.id && !x.follows);
  const set = (k, v) => setSpec([...b, k], v);
  const gs = comp.stones?.groups || [];
  const setG = (j, k, v) => {
    const g = { ...gs[j], [k]: v };
    if (k === 'mm' || k === 'shape') g.ctEach = ctForMm(M, g.shape, g.mm);
    setSpec([...b, 'stones', 'groups'], gs.map((x, n) => (n === j ? g : x)));
  };
  return (
    <div className="glass-panel p-5 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2"><b className="font-serif text-lg text-obsidian-50">{i + 1}. {comp.name}</b><Tag>{c.name}</Tag>{comp.optional && <Tag tone="gold">Optional</Tag>}{comp.follows && <Tag>Follows {spec.components.find((x) => x.id === comp.follows)?.name}</Tag>}</span>
        <span className="flex items-center gap-1">
          <button type="button" className="btn-glass !py-1 !px-2 text-xs" disabled={i === 0} onClick={() => onMove(i, -1)} aria-label={`Move ${comp.name || "part"} up`}>↑</button>
          <button type="button" className="btn-glass !py-1 !px-2 text-xs" disabled={i === spec.components.length - 1} onClick={() => onMove(i, 1)} aria-label={`Move ${comp.name || "part"} down`}>↓</button>
          <DelBtn onClick={() => setSpec(['components'], spec.components.filter((_, n) => n !== i).map((x) => (x.follows === comp.id ? { ...x, follows: '' } : x)))} />
        </span>
      </div>
      <Grid cols="md:grid-cols-4">
        <Field label="Component name"><TextIn value={comp.name} onChange={(v) => set('name', v)} /></Field>
        <Field label="Jewellery type" hint="Size chart, making rule, stone template"><Sel value={comp.cat} onChange={(v) => {
          const nc = catOf(M, v), nch = chartOf(M, nc);
          setSpec(b, { ...comp, cat: v, sizes: nch ? nch.sizes.map((s) => String(s.l)) : [], baseSize: nch ? nch.base : '', overrides: {} });
        }} options={M.cats.map((x) => [x.id, x.name])} /></Field>
        <Field label="Count follows" hint="e.g. one chain per ring"><Sel value={comp.follows || ''} onChange={(v) => set('follows', v)} options={[['', 'Its own count'], ...others.map((x) => [x.id, `Same as ${x.name}`])]} /></Field>
        <Field label="Customer can leave it out"><Check checked={comp.optional} onChange={(v) => set('optional', v)} label="Optional part" /></Field>
        {!comp.follows && (
          <>
            <Field label="Least pieces"><NumIn value={comp.qty.min} allowBlank={false} onChange={(v) => { const min = Math.max(1, Math.round(v)); const max = Math.max(min, comp.qty.max); set('qty', { min, max, def: Math.min(max, Math.max(min, comp.qty.def)) }); }} /></Field>
            <Field label="Most pieces"><NumIn value={comp.qty.max} allowBlank={false} onChange={(v) => { const max = Math.max(1, Math.round(v)); const min = Math.min(comp.qty.min, max); set('qty', { min, max, def: Math.min(max, Math.max(min, comp.qty.def)) }); }} /></Field>
            <Field label="Pieces shown first"><NumIn value={comp.qty.def} allowBlank={false} onChange={(v) => set('qty', { ...comp.qty, def: Math.min(comp.qty.max, Math.max(comp.qty.min, Math.round(v))) })} /></Field>
          </>
        )}
        {comp.optional && <Field label="Shown to customer as"><Sel value={comp.defaultOn !== false ? 'on' : 'off'} onChange={(v) => set('defaultOn', v === 'on')} options={[['on', 'Included (can remove)'], ['off', 'Not included (can add)']]} /></Field>}
      </Grid>
      {num(comp.qty.min) > num(comp.qty.max) && <Note tone="bad">Least pieces is more than most pieces.</Note>}

      {all.length > 0 && (
        <>
          <div className="text-xs text-obsidian-400 mt-4">{c.sizeLabel || 'Sizes'} offered</div>
          <Chips all={all} on={comp.sizes || []} onChange={(v) => { set('sizes', all.filter((s) => v.includes(s))); if (!v.includes(String(comp.baseSize))) set('baseSize', all.find((s) => v.includes(s)) || ''); }} />
          <Grid cols="md:grid-cols-3">
            <Field label="Base size (weights are for this size)"><Sel value={comp.baseSize || ''} onChange={(v) => set('baseSize', v)} options={(comp.sizes || []).map((s) => s)} /></Field>
            {num(comp.qty.max) > 1 && !comp.follows && <Field label="Sizes"><Check checked={comp.perUnitSize !== false} onChange={(v) => set('perUnitSize', v)} label="Each piece can have its own size" /></Field>}
          </Grid>
        </>
      )}

      <div className="text-xs text-obsidian-400 mt-4">Weight of ONE piece{c.sold === 'pair' ? ' (both earrings together)' : ''}</div>
      {!metals.length && <Note tone="warn">Pick the set's metals in Step 2 first.</Note>}
      <Grid cols="md:grid-cols-3">
        {metals.map((m) => {
          const W = comp.wt?.[m.id] || {}, mp = spec.metals[m.id].purities;
          return (
            <div key={m.id} className="p-3 rounded-xl border border-white/10">
              <b className="text-sm text-obsidian-100">{m.name}</b>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <Field label={`Net g${all.length ? ` @ ${comp.baseSize}` : ''}`} error={show && !(num(W.w) > 0) ? 'Required' : ''}><NumIn value={W.w} onChange={(v) => setSpec([...b, 'wt', m.id], { ...W, w: v, pur: W.pur || mp[0] })} /></Field>
                <Field label="Weighed in"><Sel value={mp.includes(W.pur) ? W.pur : mp[0]} onChange={(v) => setSpec([...b, 'wt', m.id], { ...W, pur: v })} options={mp} /></Field>
                {all.length > 0 && <Field label="g per size step" hint="Blank = chart"><NumIn value={W.step} onChange={(v) => setSpec([...b, 'wt', m.id], { ...W, step: v, pur: W.pur || mp[0] })} /></Field>}
              </div>
            </div>
          );
        })}
      </Grid>

      <details className="mt-4">
        <summary className="text-sm text-gold-400 cursor-pointer">Stones on this component {gs.length ? `(${gs.length} spot${gs.length > 1 ? 's' : ''})` : ''}</summary>
        <Check checked={comp.stones?.has} onChange={(v) => setSpec([...b, 'stones'], { has: v, groups: v && !gs.length ? c.positions.filter((x) => x.choose).slice(0, 1).map((x) => groupFromPos(M, x, 'choice')) : gs })} label="This component has stones" />
        {comp.stones?.has && (
          <>
            {gs.map((g, j) => {
              const mm = M.stones.mm.filter((r) => r.shape === g.shape).sort((x, y) => x.mm - y.mm);
              return (
                <div key={j} className="mt-3 p-3 rounded-xl border border-white/10">
                  <div className="flex justify-between"><b className="text-sm text-obsidian-100">{g.pos}</b><DelBtn onClick={() => setSpec([...b, 'stones', 'groups'], gs.filter((_, n) => n !== j))} /></div>
                  <Grid cols="md:grid-cols-5">
                    <Field label="Stone size"><Sel value={String(g.mm)} onChange={(v) => setG(j, 'mm', v === '' ? '' : Number(v))} options={[['', 'Custom'], ...mm.map((r) => [String(r.mm), `${r.mm} mm ≈ ${r.ct} ct`])]} /></Field>
                    <Field label="Carat each"><NumIn value={g.ctEach} onChange={(v) => setG(j, 'ctEach', v)} /></Field>
                    <Field label="Pieces"><NumIn value={g.pcs} onChange={(v) => setG(j, 'pcs', v)} /></Field>
                    <Field label="Setting"><Sel value={g.setting} onChange={(v) => setG(j, 'setting', v)} options={M.stones.settings.map((x) => x.name)} /></Field>
                    <Field label="Stone here"><Sel value={g.price} onChange={(v) => setG(j, 'price', v)} options={[['choice', "Customer's pick"], ['same', 'Same stone, small grade'], ['fixed', 'Fixed stone']]} /></Field>
                    {g.price === 'fixed' && <Field label="Fixed stone"><Sel value={g.st} onChange={(v) => setG(j, 'st', v)} options={M.stones.types.filter((t) => t.on).map((t) => [t.id, t.name])} /></Field>}
                    {g.price === 'fixed' && <Field label="Grade"><TextIn value={g.q} placeholder="e.g. VS1-G / AAA" onChange={(v) => setG(j, 'q', v)} /></Field>}
                  </Grid>
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2 mt-3">
              {c.positions.filter((x) => !gs.some((g) => g.pos === x.name)).map((x) => <button key={x.name} type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec([...b, 'stones', 'groups'], [...gs, groupFromPos(M, x)])}>+ {x.name}</button>)}
              <button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec([...b, 'stones', 'groups'], [...gs, { pos: 'Custom spot', role: 'accent', slot: '', where: '', shape: 'Round', setting: 'Pavé', mm: 1.3, ctEach: ctForMm(M, 'Round', 1.3), pcs: 4, scale: false, pcsStep: 0, price: 'same', st: 'lgd', q: '' }])}>+ Custom spot</button>
            </div>
          </>
        )}
      </details>

      <details className="mt-3">
        <summary className="text-sm text-gold-400 cursor-pointer">Making for this component</summary>
        <Grid cols="md:grid-cols-4">
          <Field label="Making rule"><Sel value={comp.makingRule || ''} onChange={(v) => set('makingRule', v)} options={[['', 'Automatic (best match)'], ...M.making.rules.filter((r) => r.on !== false).map((r) => [r.id, r.name])]} /></Field>
          <Field label="Making override"><Sel value={comp.makingMode || ''} onChange={(v) => set('makingMode', v)} options={[['', 'None'], ['perG', '₹ per gram'], ['pct', '% of metal value'], ['flat', 'Flat ₹ per piece']]} /></Field>
          {comp.makingMode && <Field label="Value"><NumIn value={comp.makingOv} onChange={(v) => set('makingOv', v)} /></Field>}
          <Field label="Wastage % override"><NumIn value={comp.wastOv} placeholder="Rule / default" onChange={(v) => set('wastOv', v)} /></Field>
          <Field label="Complexity"><Sel value={comp.complexity || ''} onChange={(v) => set('complexity', v)} options={[['', 'Same as the set'], ...M.making.complexity.map((x) => [x.name, x.name])]} /></Field>
        </Grid>
      </details>
    </div>
  );
}

export function SetComponents({ show, M, spec, setSpec, errors, applyTemplate, kitType }) {
  const move = (i, d) => { const L = [...spec.components]; [L[i], L[i + d]] = [L[i + d], L[i]]; setSpec(['components'], L); };
  return (
    <>
      <Card title="Components" hint="Each part of the set: what it is, how many the customer can pick, which sizes, and its weight. Prices are worked out per piece and added up.">
        <div className="flex flex-wrap gap-2">
          {KIT_TYPES.filter(([k]) => k !== 'CUSTOM_BUNDLE').map(([k, l]) => <button key={k} type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => (!spec.components.length || window.confirm(`Replace the components with the ${l} layout?`)) && applyTemplate(k)}>{l} layout</button>)}
        </div>
        {errors.filter((e) => !/metal and purity/.test(e)).map((e) => <Note key={e} tone="bad">{e}</Note>)}
      </Card>
      {spec.components.map((_, i) => <ComponentCard key={spec.components[i].id} show={show} M={M} spec={spec} setSpec={setSpec} i={i} onMove={move} />)}
      <Card>
        <div className="text-xs text-obsidian-400">Add a component</div>
        <div className="flex flex-wrap gap-2 mt-2">
          {M.cats.filter((c) => c.id !== 'coins').map((c) => <button key={c.id} type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => setSpec(['components'], [...spec.components, newComp(M, c.id)])}>+ {c.name}</button>)}
        </div>
      </Card>
      {kitType === 'CUSTOM_BUNDLE' && !spec.components.length && <Note>Tip: pick a layout above to start quickly.</Note>}
    </>
  );
}

// ============================================================ 4. Customer stone choice
export function SetStones({ M, spec, setSpec, preview }) {
  const any = spec.components.some((c) => c.stones?.has && (c.stones.groups || []).some((g) => g.price !== 'fixed'));
  const types = M.stones.types.filter((t) => t.on && (t.family !== 'gemstone' || M.settings.gemstones));
  const offer = spec.stones?.offer || {};
  if (!any) return <Card title="Customer stone choice"><Note>No component has a “customer's pick” stone, so there is nothing to choose. Add stones on a component in Step 3.</Note></Card>;
  return (
    <Card title="Customer stone choice" hint="One choice for the whole set: the same stone type and grade is used on every component.">
      <Chips all={types.map((t) => [t.id, t.name])} on={types.filter((t) => offer[t.id]?.on).map((t) => t.id)} onChange={(ids) => {
        const next = { ...offer };
        for (const t of types) {
          const o = next[t.id] || { on: false, clarity: [], colour: [], parcel: [], grades: [] };
          const want = ids.includes(t.id);
          if (want && !o.on) next[t.id] = { ...o, on: true, clarity: o.clarity.length ? o.clarity : [t.clarity.includes('VS1') ? 'VS1' : t.clarity[0]].filter(Boolean), colour: o.colour.length ? o.colour : [t.colour.includes('G') ? 'G' : t.colour[0]].filter(Boolean), parcel: o.parcel.length ? o.parcel : t.parcel.slice(0, 1), grades: o.grades.length ? o.grades : t.grades.slice(0, 1) };
          else if (!want && o.on) next[t.id] = { ...o, on: false };
        }
        setSpec(['stones', 'offer'], next);
      }} />
      {types.filter((t) => offer[t.id]?.on).map((t) => {
        const o = offer[t.id], k = ['stones', 'offer', t.id];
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
      <p className="text-xs text-obsidian-500 mt-3">{(preview?.options?.stones || []).length} stone choices for the customer.</p>
    </Card>
  );
}

// ============================================================ 5. Try it & price
export function SetTry({ M, spec, setSpec, preview, sel, setSel }) {
  const p = preview?.price;
  const tax = (id) => M.tax.find((t) => t.id === id) || M.tax[0];
  return (
    <div className="grid xl:grid-cols-2 gap-5 items-start">
      <Card title="Try it as a customer" hint="Exactly what shoppers will see. Every number comes from the server.">
        {preview?.options ? <SetConfigurator options={preview.options} sel={sel} onChange={setSel} result={p} /> : <Note tone="warn">Add metals and components first.</Note>}
      </Card>
      <div>
        <Card title="Price">
          {!p || p.error ? <Note tone="warn">{p?.error || 'Waiting for a complete set…'}</Note> : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="glass-card p-4"><div className="text-xs text-obsidian-400">Customer pays</div><div className="font-serif text-2xl text-gold-300 tabular-nums">{inr(p.total)}</div></div>
                <div className="glass-card p-4"><div className="text-xs text-obsidian-400">Margin</div><div className={`font-serif text-2xl tabular-nums ${p.belowFloor ? 'text-ruby-400' : 'text-jade-400'}`}>{p.marginPct}%</div></div>
                <div className="glass-card p-4"><div className="text-xs text-obsidian-400">Total weight</div><div className="font-serif text-2xl text-obsidian-50 tabular-nums">{p.weight} g</div></div>
              </div>
              {(p.warnings || []).map((w) => <Note key={w} tone="warn">{w}</Note>)}
              <Table head={['Component', 'Pieces', { t: 'Weight', r: 1 }, { t: 'Value (before GST)', r: 1 }]}>
                {p.components.map((c) => (
                  <tr key={c.id} className={c.included ? '' : 'opacity-40'}>
                    <td className="font-semibold">{c.name}</td>
                    <td className="text-xs">{c.included ? (c.units || []).map((u) => u.size || '—').join(', ') : 'not included'}</td>
                    <td className="text-right tabular-nums">{c.weight ? `${c.weight} g` : ''}</td>
                    <td className="text-right tabular-nums">{c.included ? inr(c.value) : ''}</td>
                  </tr>
                ))}
              </Table>
              <Table head={['Line', { t: 'Amount', r: 1 }]}>
                {p.lines.map((l, i) => <tr key={i}><td>{l.label}{l.how && <div className="text-xs text-obsidian-500">{l.how}</div>}</td><td className="text-right tabular-nums">{inr(l.value)}</td></tr>)}
                <tr><td>GST {p.gstPct}% (once, on the whole set)</td><td className="text-right tabular-nums">{inr(p.gst)}</td></tr>
                <tr><td className="font-semibold">Customer pays</td><td className="text-right font-semibold text-gold-300 tabular-nums">{inr(p.total)}</td></tr>
              </Table>
              <p className="text-xs text-obsidian-500 mt-2">Starting price shown on the store: <b>{preview.from ? inr(preview.from.total) : '—'}</b> (required parts, fewest pieces, cheapest metal and stone).</p>
            </>
          )}
        </Card>
        <Card title="Set-level charges">
          <Grid cols="md:grid-cols-2">
            <Field label="GST"><Sel value={spec.gstOv || ''} onChange={(v) => setSpec(['gstOv'], v)} options={[['', `${tax('gst3').name} ${tax('gst3').rate}%`], ...M.tax.map((t) => [t.id, `${t.name} ${t.rate}%`])]} /></Field>
            <Field label="Certificate (once per set)"><Sel value={spec.lab || ''} onChange={(v) => setSpec(['lab'], v)} options={[['', 'None'], ...M.stones.labs.map((l) => [l.name, `${l.name} (+${inr(l.charge)})`])]} /></Field>
          </Grid>
          <div className="text-xs text-obsidian-400 mt-4">Extra work on every component</div>
          <Chips all={M.making.extras.map((x) => [x.name, x.name])} on={spec.extras || []} onChange={(v) => setSpec(['extras'], v)} />
        </Card>
      </div>
    </div>
  );
}

// ============================================================ 6. Media
export function SetMedia({ show, form, setForm }) {
  return (
    <>
      <Card title="Images" hint="Up to 8 images; the primary one is the thumbnail.">
        <ImageUpload folder="kits" multiple maxFiles={8} label="" currentImages={form.images}
          onUploadMultiple={(imgs) => setForm((f) => ({ ...f, images: [...f.images, ...(imgs || []).map((img, i) => ({ url: img.url, publicId: img.publicId || null, altText: '', isPrimary: f.images.length === 0 && i === 0 }))] }))}
          onRemove={(idx) => setForm((f) => { const next = f.images.filter((_, i) => i !== idx); if (next.length && !next.some((x) => x.isPrimary)) next[0] = { ...next[0], isPrimary: true }; return { ...f, images: next }; })}
          onSetPrimary={(idx) => setForm((f) => ({ ...f, images: f.images.map((x, i) => ({ ...x, isPrimary: i === idx })) }))}
          onAltChange={(idx, text) => setForm((f) => ({ ...f, images: f.images.map((x, i) => (i === idx ? { ...x, altText: text } : x)) }))} showAltErrors={show} />
      </Card>
      <Card title="Status">
        <Grid>
          <Field label="Status"><Sel value={form.isActive ? 'active' : 'draft'} onChange={(v) => setForm({ ...form, isActive: v === 'active' })} options={[['draft', 'Draft (hidden)'], ['active', 'Active (live)']]} /></Field>
          <Field label="Homepage"><Check checked={form.isFeatured} onChange={(v) => setForm({ ...form, isFeatured: v })} label="Featured set" /></Field>
        </Grid>
      </Card>
    </>
  );
}

export { metalName };
