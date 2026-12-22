// Gemstone Master → Stone types: one line per stone. Edit opens one stone; ticking several changes them together.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { createEngine } from '@luxe/shared/pricing/engine';
import { Grid, Field, TextIn, NumIn, Sel, AddBtn, DelBtn, Table, Tag, Note, uid, num } from './ui';
import { FAM_L } from './CatalogSections';

const CLARITIES = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1', 'I2', 'I3'];
const COLOURS = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
const NATURE = { natural: 'Natural', lab: 'Laboratory-grown / created', imitation: 'Imitation' };
const NATURE_SHORT = { natural: 'Natural', lab: 'Lab-grown', imitation: 'Imitation' };
const COLS = 'lg:grid-cols-[24px_minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.5fr)_70px_32px_92px]';

const isGem = (t) => t.family === 'gemstone';
// [field, label, every value it can have] for the grades a stone is offered in
const scalesOf = (M, gem) => (gem
  ? [['grades', 'Grades', M.stones.grades]]
  : [['clarity', 'Clarity', CLARITIES], ['colour', 'Colour', COLOURS], ['parcel', 'Small-stone grades', M.stones.parcel]]);

// "VVS1–SI1" when the picks are next to each other on the scale, else "VVS1, VS2, SI1"
function rangeText(all, on) {
  const at = all.map((v, i) => (on.includes(v) ? i : -1)).filter((i) => i >= 0);
  if (!at.length) return '';
  const run = at[at.length - 1] - at[0] === at.length - 1;
  return run && at.length > 2 ? `${all[at[0]]}–${all[at[at.length - 1]]}` : at.map((i) => all[i]).join(', ');
}
const gradeText = (M, t) => scalesOf(M, isGem(t)).filter(([k]) => k !== 'parcel').map(([k, , all]) => rangeText(all, t[k] || [])).filter(Boolean).join(' · ');

function nameIssues(M, t) {
  if (t.nature !== 'lab' || t.family !== 'diamond') return [];
  const n = String(t.pub || '').toLowerCase(), out = [];
  if (!/laboratory-(grown|created) diamond/.test(n)) out.push('must say "laboratory-grown diamond" or "laboratory-created diamond"');
  for (const w of String(M.settings.banned || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)) if (n.includes(w) && !/^laboratory/.test(w)) out.push(`contains "${w}"`);
  return out;
}

/** What stops a stone from being sold properly, shown on its line. */
function problemsOf(M, E, t) {
  const out = scalesOf(M, isGem(t)).filter(([k]) => !t[k]?.length).map(([, label]) => `No ${label.toLowerCase()} chosen`);
  if (nameIssues(M, t).length) out.push('Customer name needs a fix');
  const missing = E.groupsOf(t.family).reduce((a, g) => a + E.qualities(t, g).filter((q) => !E.stoneRate(t.id, 'Round', q, g.id)).length, 0);
  return { out, missing };
}

/** Grade chips for one stone or several: solid = all of them have it, dashed = only some do. */
function GradePicker({ label, all, lists, onChange }) {
  const every = (v) => lists.every((l) => l.includes(v)), some = (v) => lists.some((l) => l.includes(v));
  const full = all.every(every), none = !all.some(some);
  const text = 'text-xs font-semibold underline underline-offset-4 min-h-[32px] px-1 disabled:opacity-40 disabled:no-underline';
  const toggle = (v) => {
    const add = !every(v);
    onChange((l) => all.filter((x) => (x === v ? add : l.includes(x)))); // kept in scale order
  };
  return (
    <div className="mt-4" role="group" aria-label={label}>
      <div className="flex flex-wrap items-center gap-x-3">
        <span className="text-sm font-semibold text-obsidian-100">{label}</span>
        <button type="button" className={text} disabled={full} onClick={() => onChange(() => all.slice())} aria-label={`Select all: ${label}`}>Select all</button>
        <button type="button" className={text} disabled={none} onClick={() => onChange(() => [])} aria-label={`Clear: ${label}`}>Clear</button>
      </div>
      <div className="flex flex-wrap gap-2 mt-1.5">
        {all.map((v) => {
          const on = every(v), part = !on && some(v);
          return (
            <button key={v} type="button" aria-pressed={part ? 'mixed' : on} onClick={() => toggle(v)}
              className={`min-h-[36px] px-3 rounded-full border text-xs font-medium transition ${on ? 'bg-gold-400/15 border-gold-400/60 text-gold-300' : part ? 'border-dashed border-gold-400/60 text-gold-300' : 'border-white/10 text-obsidian-300 hover:border-white/25'}`}>
              {v}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PriceList({ title, addLabel, rows, onChange }) {
  const edit = (j, patch) => onChange(rows.map((r, x) => (x === j ? { ...r, ...patch } : r)));
  return (
    <div>
      <div className="text-sm font-semibold text-obsidian-100">{title}</div>
      {rows.length > 0 && (
        <Table head={['Name', 'Price %', '']}>
          {rows.map((r, j) => (
            <tr key={j}>
              <td><TextIn aria-label={`${title} name`} value={r.name} onChange={(name) => edit(j, { name })} /></td>
              <td><NumIn className="!w-24" aria-label={`${r.name} price %`} value={r.pct} onChange={(pct) => edit(j, { pct })} /></td>
              <td><DelBtn onClick={() => onChange(rows.filter((_, x) => x !== j))} /></td>
            </tr>
          ))}
        </Table>
      )}
      <AddBtn onClick={() => onChange([...rows, { name: 'New', pct: 100 }])}>{addLabel}</AddBtn>
    </div>
  );
}

function Editor({ M, t, change, onRemove, onDone, startOpen }) {
  const [more, setMore] = useState(startOpen);
  const issues = nameIssues(M, t);
  return (
    <div className="p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <Grid cols="md:grid-cols-4">
        <Field label="Name for your team"><TextIn value={t.name} onChange={(name) => change({ name })} /></Field>
        <Field label="Name customers see"><TextIn value={t.pub} onChange={(pub) => change({ pub })} /></Field>
        <Field label="Markup on cost %"><NumIn value={t.markup} onChange={(markup) => change({ markup })} /></Field>
        <Field label="Certificate from (ct)" hint="Stones this big need one"><NumIn value={t.certFrom} placeholder="Never" onChange={(certFrom) => change({ certFrom })} /></Field>
      </Grid>
      {issues.length > 0 && <Note tone="bad">Customer name {issues.join('; ')} (IS 19469:2025).</Note>}
      {scalesOf(M, isGem(t)).map(([k, label, all]) => <GradePicker key={k} label={label} all={all} lists={[t[k] || []]} onChange={(fn) => change({ [k]: fn(t[k] || []) })} />)}
      <div className="mt-5 pt-3 border-t border-white/10">
        <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-obsidian-200 hover:text-obsidian-50">
          <ChevronDown size={14} className={`transition-transform ${more ? 'rotate-180' : ''}`} /> Advanced: kind of stone{isGem(t) ? ', origins, treatments' : ''}
        </button>
        {more && (
          <>
            <Grid>
              <Field label="Family"><Sel value={t.family} onChange={(family) => change(family === 'diamond' && t.nature === 'natural' ? { family, nature: 'lab' } : { family })} options={Object.entries(FAM_L)} /></Field>
              <Field label="Nature" hint={t.family === 'diamond' ? 'Natural diamonds are typed on each product, not kept here' : undefined}><Sel value={t.nature} onChange={(nature) => change({ nature })} options={Object.entries(NATURE).filter(([k]) => !(t.family === 'diamond' && k === 'natural'))} /></Field>
              <Field label="Priced per"><Sel value={t.per} onChange={(per) => change({ per })} options={[['ct', 'Carat'], ['piece', 'Piece']]} /></Field>
            </Grid>
            {isGem(t) && (
              <div className="grid md:grid-cols-2 gap-6 mt-5">
                <PriceList title="Origins" addLabel="Add origin" rows={t.origins || []} onChange={(origins) => change({ origins })} />
                <PriceList title="Treatments" addLabel="Add treatment" rows={t.treat || []} onChange={(treat) => change({ treat })} />
              </div>
            )}
          </>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" onClick={() => { if (window.confirm(`Delete ${t.name} and its prices? It is only removed for good when you save.`)) onRemove(); }} className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400"><Trash2 size={14} /> Delete stone</button>
        <button type="button" className="btn-glass !px-5 !py-2 text-xs" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

/** Changes every ticked stone at once. Blank number = leave each stone's own value. */
function BulkEditor({ M, picked, changeAll, onDone }) {
  const [markup, setMarkup] = useState('');
  const [certFrom, setCertFrom] = useState('');
  // Read as they are typed (NumIn only reports on blur, which would swallow the first click on Apply)
  const valid = (v) => v.trim() !== '' && Number(v) >= 0;
  const numbers = { ...(valid(markup) && { markup: num(markup) }), ...(valid(certFrom) && { certFrom: num(certFrom) }) };
  const gem = picked.every(isGem), sameKind = gem || !picked.some(isGem);
  const btn = 'btn-glass !px-4 !py-2 text-xs';
  return (
    <section aria-label="Change selected stones" className="mt-3 p-4 lg:p-5 rounded-xl border border-gold-400/60 bg-gold-400/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <b className="text-obsidian-50" aria-live="polite">{picked.length} stones selected</b>
        <span className="flex flex-wrap gap-2">
          <button type="button" className={btn} disabled={picked.every((t) => t.on)} onClick={() => changeAll(() => ({ on: true }))}>Turn on</button>
          <button type="button" className={btn} disabled={!picked.some((t) => t.on)} onClick={() => changeAll(() => ({ on: false }))}>Turn off</button>
          <button type="button" className={btn} onClick={onDone}>Done</button>
        </span>
      </div>
      <div className="flex flex-wrap items-end gap-3 mt-3">
        <Field label="Markup on cost %"><input className="input-glass !w-32" inputMode="decimal" value={markup} placeholder="No change" onChange={(e) => setMarkup(e.target.value)} /></Field>
        <Field label="Certificate from (ct)"><input className="input-glass !w-32" inputMode="decimal" value={certFrom} placeholder="No change" onChange={(e) => setCertFrom(e.target.value)} /></Field>
        <button type="button" className={`${btn} !min-h-[46px]`} disabled={!Object.keys(numbers).length}
          onClick={() => { changeAll(() => numbers); setMarkup(''); setCertFrom(''); }}>
          Apply to {picked.length}
        </button>
      </div>
      {sameKind ? scalesOf(M, gem).map(([k, label, all]) => (
        <GradePicker key={k} label={label} all={all} lists={picked.map((t) => t[k] || [])} onChange={(fn) => changeAll((t) => ({ [k]: fn(t[k] || []) }))} />
      )) : <p className="text-xs text-obsidian-400 mt-4">To change grades together, select only gemstones or only diamonds and moissanite.</p>}
      {sameKind && <p className="text-xs text-obsidian-400 mt-3">A dashed grade is on for some of the selected stones. Click it to turn it on for all.</p>}
    </section>
  );
}

export default function StoneTypes({ M, set }) {
  const G = M.stones, types = G.types;
  const [openId, setOpenId] = useState(null);
  const [newId, setNewId] = useState(null);
  const [ticked, setTicked] = useState([]);
  const problems = useMemo(() => { const E = createEngine(M); return Object.fromEntries(M.stones.types.map((t) => [t.id, problemsOf(M, E, t)])); }, [M]);
  const picked = types.filter((t) => ticked.includes(t.id));
  const allTicked = types.length > 0 && picked.length === types.length;
  const write = (next) => set(['stones', 'types'], next);
  const change = (id, patch) => write(types.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const tick = (ids) => { setTicked(ids); if (ids.length > 1) setOpenId(null); };
  const remove = (t) => {
    set(['stones'], { ...G, types: types.filter((x) => x.id !== t.id), rows: G.rows.filter((r) => r.st !== t.id) });
    setTicked((x) => x.filter((id) => id !== t.id));
    setOpenId(null);
  };
  const add = () => {
    const id = uid('st');
    write([...types, { id, name: 'New stone', pub: '', family: 'gemstone', nature: 'natural', per: 'ct', markup: 40, certFrom: '', clarity: [], colour: [], parcel: [], grades: G.grades.slice(0, 3), origins: [], treat: [], steps: { cl: {}, co: {} }, on: true }]);
    setTicked([]); setNewId(id); setOpenId(id);
  };
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 min-h-[40px] text-sm text-obsidian-200 cursor-pointer">
          <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={allTicked} ref={(el) => { if (el) el.indeterminate = picked.length > 0 && !allTicked; }} onChange={() => tick(allTicked ? [] : types.map((t) => t.id))} />
          Select all stones
        </label>
        <span className="text-xs text-obsidian-400">Tick two or more to change them together</span>
      </div>
      {picked.length > 1 && <BulkEditor M={M} picked={picked} changeAll={(fn) => write(types.map((t) => (ticked.includes(t.id) ? { ...t, ...fn(t) } : t)))} onDone={() => setTicked([])} />}
      <div className="mt-3 rounded-xl border border-white/10">
        <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true">
          <span /><span>Stone</span><span>Kind</span><span>Offered in</span><span className="text-right">Markup</span><span>On</span><span />
        </div>
        <ul className="text-sm">
          {types.map((t) => {
            const open = openId === t.id, { out, missing } = problems[t.id];
            return (
              <li key={t.id} className={`border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-2 ${ticked.includes(t.id) ? 'bg-gold-400/5' : ''}`}>
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS}`}>
                  <input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`Select ${t.name}`} checked={ticked.includes(t.id)} onChange={(e) => tick(e.target.checked ? [...ticked, t.id] : ticked.filter((x) => x !== t.id))} />
                  <b className={`flex-1 lg:flex-none text-obsidian-100 ${t.on ? '' : 'opacity-60'}`}>{t.name || 'Unnamed stone'}</b>
                  <span className={`w-full lg:w-auto text-obsidian-300 ${t.on ? '' : 'opacity-60'}`}>{FAM_L[t.family]} · {NATURE_SHORT[t.nature]}</span>
                  <span className="w-full lg:w-auto text-obsidian-200">
                    <span className={t.on ? '' : 'opacity-60'}>{gradeText(M, t)}</span>
                    {out.map((x) => <span key={x} className="block mt-1"><Tag tone="warn">{x}</Tag></span>)}
                    {missing > 0 && <Link to={`/admin/pricing?tab=prices&stone=${t.id}`} className="block text-xs text-amber-400 underline underline-offset-2">{missing} {missing === 1 ? 'price' : 'prices'} not filled</Link>}
                  </span>
                  <span className="lg:text-right tabular-nums text-obsidian-200"><span className="lg:hidden text-obsidian-400">Markup </span>{num(t.markup)}%</span>
                  <label className="flex-1 lg:flex-none inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`${t.name} is on`} checked={!!t.on} onChange={(e) => change(t.id, { on: e.target.checked })} />
                    <span className="lg:hidden">On</span>
                  </label>
                  <button type="button" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} ${t.name}`} onClick={() => { setOpenId(open ? null : t.id); if (!open && picked.length > 1) setTicked([]); }} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open ? 'Close' : 'Edit'}</button>
                </div>
                {open && <div className="mt-2"><Editor M={M} t={t} startOpen={t.id === newId} change={(patch) => change(t.id, patch)} onDone={() => setOpenId(null)} onRemove={() => remove(t)} /></div>}
              </li>
            );
          })}
          {!types.length && <li className="px-3 py-3 text-obsidian-500">No stones yet</li>}
        </ul>
      </div>
      <AddBtn onClick={add}>Add stone type</AddBtn>
    </>
  );
}
