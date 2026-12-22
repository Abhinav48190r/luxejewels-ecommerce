// Product form, step 4: stones. One line per spot; one spot is open at a time.
import { useState } from 'react';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { Card, Fold, Grid, Field, TextIn, NumIn, Sel, Check, Chips, withPicked, usual, Advanced, Tag, Note, DelBtn, AddBtn, num, uid } from '../ui';
import { ROLE_L, catOf, chartOf, ctForMm, groupFromPos } from './ProductSteps';
import { CLAR, COLR } from '@luxe/shared/pricing/defaults';

const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs';
const MODES = [['choice', 'Customer picks the stone'], ['same', "Same stone as the customer's pick"], ['fixed', 'One fixed stone']];
const EMPTY = { on: false, clarity: [], colour: [], parcel: [], grades: [] };
const gradesOf = (t) => (t.family === 'gemstone' ? [['grades', 'Grade']] : [['clarity', 'Clarity'], ['colour', 'Colour'], ['parcel', 'Small-stone (parcel) grade']]);

/** The grades of one offered stone, with everything at once in one click. */
function OfferedStone({ t, o, open, onToggle, change }) {
  const rows = gradesOf(t).filter(([f]) => (t[f] || []).length);
  const left = rows.filter(([f]) => !(o[f] || []).length).map(([, l]) => l.toLowerCase());
  return (
    <Fold title={t.name} open={open} onToggle={onToggle} summary={left.length ? <span className="text-amber-400">Pick a {left.join(' and a ')}</span> : rows.map(([f]) => o[f].join(', ')).join(' · ')}>
      {rows.map(([f, label]) => {
        const all = withPicked(t[f], o[f]), full = all.length === (o[f] || []).length;
        return (
          <div key={f} className="mt-2" role="group" aria-label={`${t.name} ${label}`}>
            <span className="text-xs text-obsidian-400">{label}</span>
            {all.length > 1 && <button type="button" className="ml-3 text-xs font-semibold underline underline-offset-4" onClick={() => change({ [f]: full ? [] : all })}>{full ? 'Clear' : 'Select all'}</button>}
            <Chips all={all} on={o[f]} onChange={(v) => change({ [f]: v })} />
          </div>
        );
      })}
    </Fold>
  );
}

/** Which stones and grades the customer can choose from; used for products and for whole sets. */
export function StonePicker({ s, setSpec, types, choices, label = 'Stones the customer can pick here' }) {
  const [open, setOpen] = useState(null);
  const offer = (id) => s.offer?.[id] || EMPTY;
  const on = types.filter((t) => offer(t.id).on);
  const pick = (ids) => {
    const next = { ...(s.offer || {}) };
    for (const t of types) {
      const o = next[t.id] || EMPTY, want = ids.includes(t.id);
      if (want && !o.on) next[t.id] = { ...o, on: true, clarity: o.clarity.length ? o.clarity : [t.clarity.includes('VS1') ? 'VS1' : t.clarity[0]].filter(Boolean), colour: o.colour.length ? o.colour : [t.colour.includes('G') ? 'G' : t.colour[0]].filter(Boolean), parcel: o.parcel.length ? o.parcel : t.parcel.slice(0, 1), grades: o.grades.length ? o.grades : t.grades.slice(0, 1) };
      else if (!want && o.on) next[t.id] = { ...o, on: false };
    }
    setSpec(['stones', 'offer'], next);
  };
  return (
    <div className="mt-3">
      <div className="text-xs text-obsidian-400">{label} *</div>
      <Chips all={types.map((t) => [t.id, t.name])} on={on.map((t) => t.id)} onChange={pick} />
      {on.map((t) => <OfferedStone key={t.id} t={t} o={offer(t.id)} open={open === t.id} onToggle={() => setOpen(open === t.id ? null : t.id)} change={(patch) => setSpec(['stones', 'offer', t.id], { ...offer(t.id), ...patch })} />)}
      <p className="text-xs text-obsidian-400 mt-2">{choices} choices for the customer. Prices come live from Master Panel › Stone prices.</p>
    </div>
  );
}

function SpotEditor({ M, s, setSpec, g, i, mainI, setG, types, pair, sized, choices, onRemove, onDone }) {
  const [more, setMore] = useState(false);
  const mm = M.stones.mm.filter((r) => r.shape === g.shape).sort((a, b) => a.mm - b.mm);
  return (
    <div className="mb-2 p-4 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <Grid cols="md:grid-cols-3">
        <Field label="Shape"><Sel value={g.shape} onChange={(v) => setG(i, 'shape', v)} options={withPicked(M.stones.shapes.map((x) => x.name), [g.shape])} /></Field>
        <Field label="Stone size"><Sel value={String(g.mm)} onChange={(v) => setG(i, 'mm', v === '' ? '' : Number(v))} options={[['', 'Custom (type ct)'], ...(g.mm !== '' && !mm.some((r) => num(r.mm) === num(g.mm)) ? [[String(g.mm), `${g.mm} mm`]] : []), ...mm.map((r) => [String(r.mm), `${r.mm} mm ≈ ${r.ct} ct`])]} /></Field>
        <Field label="Carat per stone"><NumIn value={g.ctEach} onChange={(v) => setG(i, 'ctEach', v)} /></Field>
        <Field label={pair ? 'Pieces (one earring)' : 'Pieces'}><NumIn value={g.pcs} onChange={(v) => setG(i, 'pcs', v)} /></Field>
        <Field label="Setting"><Sel value={g.setting} onChange={(v) => setG(i, 'setting', v)} options={withPicked(M.stones.settings.map((x) => x.name), [g.setting].filter(Boolean))} /></Field>
      </Grid>
      <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Stone at this spot">
        {MODES.filter(([v]) => v !== 'same' || (mainI >= 0 && mainI !== i) || g.price === 'same').map(([v, l]) => (
          <button key={v} type="button" aria-pressed={g.price === v} onClick={() => setG(i, 'price', v)} className={`min-h-[36px] px-3 rounded-full border text-xs ${g.price === v ? 'bg-gold-400/15 border-gold-400/60 text-gold-300' : 'border-white/10 text-obsidian-300'}`}>{l}</button>
        ))}
      </div>
      {g.price === 'choice' && i === mainI && <StonePicker s={s} setSpec={setSpec} types={types} choices={choices} />}
      {g.price === 'choice' && i !== mainI && <p className="text-xs text-obsidian-400 mt-2">Priced by the customer&apos;s pick from the main spot, at this stone&apos;s size.</p>}
      {g.price === 'same' && <p className="text-xs text-obsidian-400 mt-2">Follows the customer&apos;s stone at a small-stone grade (lab-grown if they pick lab-grown; for a natural pick, the price typed under Natural diamonds).</p>}
      {g.price === 'fixed' && (
        <Grid>
          <Field label="Stone"><Sel value={g.st} onChange={(v) => setG(i, 'st', v)} options={types.map((t) => [t.id, t.name])} /></Field>
          <Field label="Grade" hint="Blank = best available"><TextIn value={g.q} placeholder="e.g. VS1-G or AAA" onChange={(v) => setG(i, 'q', v)} /></Field>
        </Grid>
      )}
      <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="mt-3 inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-obsidian-200"><ChevronDown size={14} className={`transition-transform ${more ? 'rotate-180' : ''}`} /> More options</button>
      {more && (
        <>
          <Grid>
            <Field label="Spot name"><TextIn value={g.pos} onChange={(v) => setG(i, 'pos', v)} /></Field>
            <Field label="Role"><Sel value={g.role} onChange={(v) => setG(i, 'role', v)} options={Object.entries(ROLE_L)} /></Field>
            {sized && <Field label="Extra stones per size step"><NumIn value={g.pcsStep} onChange={(v) => setG(i, 'pcsStep', v)} /></Field>}
          </Grid>
          {sized && <Check checked={g.scale} onChange={(v) => setG(i, 'scale', v)} label="More stones on bigger sizes" />}
        </>
      )}
      <div className="mt-3 flex items-center justify-between gap-3">
        <button type="button" className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400" onClick={() => window.confirm(`Delete the ${g.pos} spot?`) && onRemove()}><Trash2 size={14} /> Delete spot</button>
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

// Natural diamonds are one of a kind, so nothing about them lives in the Master Panel: the jeweller
// types each stone's details and price here. Small natural diamonds in the same piece are one line.
function NaturalDiamonds({ M, s, setSpec, x2 }) {
  const G = M.stones, list = s.natural?.list || [];
  const small = (s.groups || []).filter((g) => g.price === 'same');
  const smallCt = Math.round(small.reduce((a, g) => a + num(g.ctEach) * num(g.pcs) * x2, 0) * 1000) / 1000;
  const put = (path, v) => setSpec(['stones', 'natural', 'list', ...path], v);
  return (
    <Advanced title="Natural diamonds" filled={s.natural?.on} hint="Each natural diamond is one of a kind: type its details and price here. The customer can pick it instead of the stones ticked above.">
      <Check checked={s.natural?.on} onChange={(v) => setSpec(['stones', 'natural', 'on'], v)} label="Offer natural diamonds on this product" />
      {s.natural?.on && (
        <>
          {list.map((n, i) => (
            <div key={n.id} className="mt-3 p-4 rounded-xl border border-white/10">
              <div className="flex justify-between"><b className="text-obsidian-100">Natural option {i + 1}</b><span className="flex gap-2 items-center">{n.sold ? <Tag>Sold</Tag> : <Tag tone="ok">Available</Tag>}<DelBtn onClick={() => setSpec(['stones', 'natural', 'list'], list.filter((_, j) => j !== i))} /></span></div>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-obsidian-400">Main stone</p>
              <Grid cols="md:grid-cols-4">
                <Field label="Carat"><NumIn value={n.ct} onChange={(v) => put([i, 'ct'], v)} /></Field>
                <Field label="Clarity"><Sel value={n.clarity} onChange={(v) => put([i, 'clarity'], v)} options={withPicked(CLAR, [n.clarity].filter(Boolean))} /></Field>
                <Field label="Colour"><Sel value={n.colour} onChange={(v) => put([i, 'colour'], v)} options={withPicked(COLR, [n.colour].filter(Boolean))} /></Field>
                <Field label="Cut (optional)"><TextIn value={n.cut || ''} placeholder="e.g. Excellent" onChange={(v) => put([i, 'cut'], v)} /></Field>
                <Field label="Certificate no. (optional)"><TextIn value={n.cert} onChange={(v) => put([i, 'cert'], v)} /></Field>
                <Field label="Lab"><Sel value={n.lab} onChange={(v) => put([i, 'lab'], v)} options={withPicked(G.labs.map((l) => l.name), [n.lab].filter(Boolean))} /></Field>
                <Field label="Selling price ₹" error={!num(n.price) ? 'Type the price' : ''}><NumIn value={n.price} onChange={(v) => put([i, 'price'], v)} /></Field>
                <Field label="Your cost ₹"><NumIn value={n.cost} onChange={(v) => put([i, 'cost'], v)} /></Field>
              </Grid>
              {small.length > 0 && (
                <>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-obsidian-400">Small natural diamonds ({small.map((g) => g.pos).join(', ')})</p>
                  <Grid cols="md:grid-cols-4">
                    <Field label="Total carat"><NumIn value={n.small?.ct} placeholder={smallCt ? String(smallCt) : ''} onChange={(v) => put([i, 'small', 'ct'], v)} /></Field>
                    <Field label="Quality"><TextIn value={n.small?.q || ''} placeholder="e.g. VS-GH" onChange={(v) => put([i, 'small', 'q'], v)} /></Field>
                    <Field label="Selling price ₹ (all of them)" error={!num(n.small?.price) ? 'Type the price' : ''}><NumIn value={n.small?.price} onChange={(v) => put([i, 'small', 'price'], v)} /></Field>
                    <Field label="Your cost ₹"><NumIn value={n.small?.cost} onChange={(v) => put([i, 'small', 'cost'], v)} /></Field>
                  </Grid>
                </>
              )}
            </div>
          ))}
          <p className="mt-3 text-xs text-obsidian-400">Prices are for the base size; on sizes with more stones they grow with the carat.</p>
          <AddBtn onClick={() => setSpec(['stones', 'natural', 'list'], [...list, { id: uid('n'), cert: '', lab: usual(G.labs, 'GIA'), ct: '', clarity: 'VS1', colour: 'G', cut: '', price: '', cost: '', small: { ct: '', q: '', price: '', cost: '' }, sold: false }])}>Add natural option</AddBtn>
        </>
      )}
    </Advanced>
  );
}

export function StepStones({ M, spec, setSpec, preview, errors }) {
  const c = catOf(M, spec.cat), s = spec.stones || { has: false, groups: [], offer: {}, natural: { on: false, list: [] } };
  const gs = s.groups || [], mainI = gs.findIndex((g) => g.price === 'choice');
  const [at, setAt] = useState(gs.length === 1 ? 0 : null);
  const pair = c.sold === 'pair', x2 = pair ? 2 : 1;
  const types = M.stones.types.filter((t) => t.on && (t.family !== 'gemstone' || M.settings.gemstones));
  if (!s.has) {
    return (
      <Card title="Gemstones">
        <Check checked={false} onChange={() => {
          const tmpl = c.positions.find((x) => x.choose);
          setAt(0);
          setSpec(['stones'], { ...s, has: true, groups: gs.length ? gs : tmpl ? [groupFromPos(M, tmpl, 'choice')] : [], offer: Object.keys(s.offer || {}).length ? s.offer : { lgd: { on: true, clarity: ['VS1'], colour: ['G'], parcel: ['VS-GH'], grades: [] } }, natural: s.natural || { on: false, list: [] } });
        }} label="This product has stones" />
        <p className="text-sm text-obsidian-400 mt-2">Plain metal: the price is metal + making + GST. Tick the box to lay out stones by position.</p>
      </Card>
    );
  }
  const write = (groups) => setSpec(['stones', 'groups'], groups);
  const setG = (i, k, v) => {
    const g = { ...gs[i], [k]: v };
    if (k === 'mm' || k === 'shape') g.ctEach = ctForMm(M, g.shape, g.mm);
    write(gs.map((x, j) => (j === i ? g : x)));
  };
  const add = (g) => { write([...gs, g]); setAt(gs.length); };
  const free = c.positions.filter((x) => !gs.some((g) => g.pos === x.name));
  const stoneOf = (g, i) => {
    if (g.price === 'fixed') return `${types.find((t) => t.id === g.st)?.name || 'Pick a stone'}${g.q ? ` ${g.q}` : ''}`;
    if (g.price === 'same' || i !== mainI) return "Follows the customer's stone";
    const n = types.filter((t) => s.offer?.[t.id]?.on).length;
    return n ? `Customer picks from ${n} ${n === 1 ? 'stone' : 'stones'}` : <span className="text-amber-400">No stones offered yet</span>;
  };
  return (
    <>
      <Card title="Stone layout" right={<Check checked onChange={() => setSpec(['stones', 'has'], false)} label="This product has stones" />}
        hint={pair ? `${c.name} are sold as a pair: enter pieces for one earring; totals are doubled.` : 'One line for each spot on the piece that holds stones.'}>
        {errors.filter((e) => /stone/i.test(e)).map((e) => <Note key={e} tone="bad">{e}</Note>)}
        <ul className="mt-3 rounded-xl border border-white/10 text-sm">
          {gs.map((g, i) => (
            <li key={i} className="border-t border-white/5 first:border-t-0 px-3">
              <button type="button" aria-expanded={at === i} aria-label={`${at === i ? 'Close' : 'Edit'} ${g.pos}`} onClick={() => setAt(at === i ? null : i)} className="w-full min-h-[48px] py-2 flex flex-wrap lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1.3fr)_110px_20px] items-center gap-x-4 gap-y-1 text-left">
                <b className="text-obsidian-100">{g.pos}</b>
                <span className="w-full lg:w-auto text-obsidian-300 tabular-nums">{num(g.pcs) * x2} × {g.shape} {g.mm === '' ? `${num(g.ctEach)} ct` : `${g.mm} mm`} · {g.setting}</span>
                <span className="w-full lg:w-auto text-obsidian-300">{stoneOf(g, i)}</span>
                <span className="flex-1 lg:flex-none lg:text-right text-obsidian-400 tabular-nums">{(num(g.pcs) * num(g.ctEach) * x2).toFixed(3)} ct</span>
                <Pencil size={13} className="ml-auto text-obsidian-400" aria-hidden="true" />
              </button>
              {at === i && <SpotEditor M={M} s={s} setSpec={setSpec} g={g} i={i} mainI={mainI} setG={setG} types={types} pair={pair} sized={!!chartOf(M, c)} choices={(preview?.options?.stones || []).length} onDone={() => setAt(null)} onRemove={() => { write(gs.filter((_, j) => j !== i)); setAt(null); }} />}
            </li>
          ))}
          {!gs.length && <li className="px-3 py-4 text-obsidian-400">No stone spots yet. Add one below.</li>}
        </ul>
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <span className="text-xs text-obsidian-400 mr-1">Add a spot</span>
          {free.map((x) => <button key={x.name} type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => add(groupFromPos(M, x, mainI < 0 && x.choose ? 'choice' : 'same'))}>+ {x.name}</button>)}
          <button type="button" className="btn-glass !py-1.5 !px-3 text-xs" onClick={() => add({ pos: 'Custom position', role: 'accent', slot: '', where: '', shape: 'Round', setting: usual(M.stones.settings, 'Pavé'), mm: 1.3, ctEach: ctForMm(M, 'Round', 1.3), pcs: 4, scale: false, pcsStep: 0, price: mainI < 0 ? 'choice' : 'same', st: 'lgd', q: '' })}>+ Custom spot</button>
        </div>
      </Card>
      <NaturalDiamonds M={M} s={s} setSpec={setSpec} x2={x2} />
    </>
  );
}
