// Sizes: one line per size chart. The opened chart shows its sizes as small tiles, and only the picked one is edited.
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, Grid, Field, TextIn, NumIn, Sel, AddBtn, Note, uid, num } from './ui';

const COLS = 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1.3fr)_92px]';
const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs';
const TEXT_BTN = 'text-xs font-semibold underline underline-offset-4 min-h-[36px] px-1 disabled:opacity-40 disabled:no-underline';
const MODES = [['grams', 'Fixed grams per size step'], ['pct', '% per size step'], ['length', 'Follows length (chains, bracelets)']];
const MAX_RANGE = 60;

const stepText = (c) => (c.mode === 'grams' ? `+${num(c.step)} g per size` : c.mode === 'pct' ? `+${num(c.step)}% per size` : 'Follows length');
const isNumber = (l) => /^\d+(\.\d+)?$/.test(String(l).trim());
// Sizes like 4, 4.5, 5 grow with their mm. Bangle sizes do not (2.10 is bigger than 2.8), so nothing is guessed for those.
const growsEvenly = (sizes) => sizes.length > 1 && sizes.every((s, i) => isNumber(s.l) && num(s.mm) > 0 && (!i || (num(s.l) > num(sizes[i - 1].l) && num(s.mm) > num(sizes[i - 1].mm))));
function mmFor(sizes, l) {
  const hi = sizes.findIndex((s) => num(s.l) > l), i = hi < 0 ? sizes.length - 1 : Math.max(1, hi);
  const a = sizes[i - 1], b = sizes[i];
  return Math.round((num(a.mm) + ((l - num(a.l)) * (num(b.mm) - num(a.mm))) / (num(b.l) - num(a.l))) * 10) / 10;
}

// Weight of a design that weighs w0 at the base size
function weightAt(ch, w0, size) {
  const L = ch.sizes.map((s) => String(s.l)), b = L.indexOf(String(ch.base)), i = L.indexOf(String(size)), d = b < 0 || i < 0 ? 0 : i - b;
  if (ch.mode === 'grams') return w0 + d * Number(ch.step || 0);
  if (ch.mode === 'pct') return w0 * (1 + (d * Number(ch.step || 0)) / 100);
  return Number(ch.base) ? (w0 * Number(size)) / Number(ch.base) : w0;
}

/** What is wrong with a chart, shown on its line. */
function problemsOf(c) {
  const labels = c.sizes.map((s) => String(s.l).trim()), out = [];
  if (!labels.length) return ['No sizes yet'];
  if (labels.some((l) => !l)) out.push('A size has no name');
  if (new Set(labels).size < labels.length) out.push('Same size twice');
  if (!labels.includes(String(c.base).trim())) out.push('Choose a base size');
  const blank = c.sizes.filter((s) => !num(s.mm)).length;
  if (blank) out.push(`${blank} without mm`);
  return out;
}

function AddSizes({ sizes, onAdd }) {
  const [v, setV] = useState({ from: '', to: '', step: '0.5' });
  const from = Number(v.from), to = v.to.trim() === '' ? from : Number(v.to), step = Number(v.step);
  const ready = v.from.trim() !== '' && from >= 0 && to >= from && (to === from || step > 0);
  const n = ready ? (to === from ? 1 : Math.floor((to - from) / step + 1e-6) + 1) : 0;
  const box = (k, label, hint) => <Field label={label}><input className="input-glass !w-28" inputMode="decimal" placeholder={hint} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>;
  const add = () => {
    const even = growsEvenly(sizes), have = new Set(sizes.map((s) => String(s.l)));
    const list = Array.from({ length: n }, (_, i) => Math.round((from + i * step) * 100) / 100).filter((l) => !have.has(String(l)))
      .map((l) => ({ l: String(l), mm: even ? Math.max(0, mmFor(sizes, l)) : 0, alt: '' }));
    if (!list.length) return toast.error('Those sizes are already in the chart');
    const next = [...sizes, ...list];
    onAdd(even ? next.sort((a, b) => num(a.l) - num(b.l)) : next);
    toast.success(`${list.length} ${list.length === 1 ? 'size' : 'sizes'} added. ${even ? 'Check the mm, then save' : 'Fill in the mm, then save'}`);
    setV({ from: '', to: '', step: v.step });
  };
  return (
    <div className="mt-3 p-4 rounded-xl border border-white/10">
      <div className="flex flex-wrap items-end gap-3">
        {box('from', 'From size', '4')}{box('to', 'To size', 'Only one')}{box('step', 'Step', '0.5')}
        <button type="button" className={`${SMALL_BTN} !min-h-[46px]`} disabled={!n || n > MAX_RANGE} onClick={add}>{n > MAX_RANGE ? `Up to ${MAX_RANGE} at a time` : `Add ${n || ''} ${n === 1 ? 'size' : 'sizes'}`}</button>
      </div>
    </div>
  );
}

function ChartEditor({ c, used, change, onRemove, onDone }) {
  const sizes = c.sizes;
  const [pick, setPick] = useState([]); // positions in the list
  const [many, setMany] = useState(false);
  const [adding, setAdding] = useState(!sizes.length);
  const [weights, setWeights] = useState(false);
  const isBase = (s) => String(s.l) === String(c.base);
  const one = !many && pick.length === 1 ? sizes[pick[0]] : null;
  const edit = (patch) => change({ sizes: sizes.map((s, j) => (j === pick[0] ? { ...s, ...patch } : s)), ...(patch.l !== undefined && isBase(one) ? { base: patch.l } : {}) });
  const removable = pick.filter((j) => sizes[j] && !isBase(sizes[j]));
  const remove = () => {
    if (!window.confirm(`Delete ${removable.length === 1 ? `size ${sizes[removable[0]].l}` : `${removable.length} sizes`}? Products will stop offering ${removable.length === 1 ? 'it' : 'them'} once you save.`)) return;
    change({ sizes: sizes.filter((_, j) => !removable.includes(j)) }); setPick([]);
  };
  const click = (j) => setPick(many ? (pick.includes(j) ? pick.filter((x) => x !== j) : [...pick, j]) : pick[0] === j ? [] : [j]);
  return (
    <div className="mt-2 p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <Grid cols="md:grid-cols-4">
        <Field label="Chart name"><TextIn value={c.name} onChange={(name) => change({ name })} /></Field>
        <Field label="Base size" hint="Product weight is typed for this size"><Sel value={c.base} onChange={(base) => change({ base })} options={[...(sizes.some(isBase) ? [] : [[c.base, 'Choose']]), ...sizes.map((s) => s.l)]} /></Field>
        <Field label="Weight by size"><Sel value={c.mode} onChange={(mode) => change({ mode })} options={MODES} /></Field>
        {c.mode !== 'length' && <Field label={c.mode === 'grams' ? 'Grams per size' : '% per size'} hint={c.mode === 'grams' ? 'In 18K gold' : undefined}><NumIn value={c.step} onChange={(step) => change({ step })} /></Field>}
      </Grid>
      <div className="flex flex-wrap items-center gap-x-4 mt-5">
        <b className="text-sm text-obsidian-100">{sizes.length} sizes</b>
        {sizes.length > 1 && <button type="button" className={TEXT_BTN} aria-pressed={many} onClick={() => { setMany(!many); setPick([]); }}>{many ? 'Stop selecting' : 'Select several'}</button>}
        {many && <button type="button" className={TEXT_BTN} onClick={() => setPick(pick.length === sizes.length ? [] : sizes.map((_, j) => j))}>{pick.length === sizes.length ? 'Clear' : 'Select all'}</button>}
        <label className="ml-auto inline-flex items-center gap-2 min-h-[36px] text-xs text-obsidian-300 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-gold-600" checked={weights} onChange={(e) => setWeights(e.target.checked)} /> Show weight of a 3 g design</label>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2 mt-2" role="group" aria-label="Sizes">
        {sizes.map((s, j) => (
          <button key={j} type="button" aria-pressed={pick.includes(j)} aria-label={`Size ${s.l || 'without a name'}, ${num(s.mm)} mm${isBase(s) ? ', base size' : ''}`} onClick={() => click(j)}
            className={`min-h-[52px] px-2 py-1.5 rounded-lg border text-center transition ${pick.includes(j) ? 'border-gold-400 bg-gold-400/15 ring-1 ring-gold-400' : isBase(s) ? 'border-gold-400/60 bg-gold-400/5' : 'border-white/10 hover:border-white/25'}`}>
            <span className="block text-sm font-semibold text-obsidian-50">{s.l || '?'}{isBase(s) && <span className="ml-1 text-xs font-medium text-gold-400">base</span>}</span>
            <span className={`block text-xs tabular-nums ${num(s.mm) ? 'text-obsidian-400' : 'text-amber-400'}`}>{num(s.mm) ? `${num(s.mm)} mm` : 'No mm'}</span>
            {s.alt && <span className="block text-xs text-obsidian-400 truncate">{s.alt}</span>}
            {weights && <span className="block text-xs tabular-nums text-obsidian-200">{weightAt(c, 3, s.l).toFixed(3)} g</span>}
          </button>
        ))}
      </div>
      {!many && !one && sizes.length > 0 && <p className="text-xs text-obsidian-400 mt-2">Click a size to change it.</p>}
      {one && (
        <div className="mt-3 p-4 rounded-xl border border-gold-400/60 bg-gold-400/5">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Size"><TextIn className="!w-28" value={one.l} onChange={(l) => edit({ l })} /></Field>
            <Field label="Measure (mm)"><NumIn key={pick[0]} className="!w-28" value={one.mm} onChange={(mm) => edit({ mm })} /></Field>
            <Field label="Other system"><TextIn className="!w-32" placeholder="e.g. UK M" value={one.alt} onChange={(alt) => edit({ alt })} /></Field>
            {isBase(one) ? <span className="text-xs text-obsidian-400 min-h-[46px] flex items-center">To delete it, choose another base size first</span>
              : <button type="button" className={`${SMALL_BTN} !min-h-[46px]`} onClick={remove}><Trash2 size={13} /> Delete size</button>}
          </div>
          {used.length > 0 && <p className="text-xs text-obsidian-400 mt-2">Products remember a size by its name. After a rename, tick the new name on those products.</p>}
        </div>
      )}
      {many && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className={SMALL_BTN} disabled={!removable.length} onClick={remove}><Trash2 size={13} /> Delete {removable.length || ''} {removable.length === 1 ? 'size' : 'sizes'}</button>
          {pick.length > removable.length && <span className="text-xs text-obsidian-400">The base size is kept.</span>}
        </div>
      )}
      {!many && (adding ? <AddSizes sizes={sizes} onAdd={(next) => { change({ sizes: next, ...(c.base === '' ? { base: next[0].l } : {}) }); setPick([]); }} /> : <AddBtn onClick={() => { setAdding(true); setPick([]); }}>Add sizes</AddBtn>)}
      <div className="mt-5"><Field label="Size guide shown to customers"><textarea className="input-glass min-h-[64px]" value={c.guide || ''} onChange={(e) => change({ guide: e.target.value })} /></Field></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {used.length ? <span className="text-xs text-obsidian-400">Used by {used.join(', ')}, so it can’t be deleted</span>
          : <button type="button" className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400" onClick={() => window.confirm(`Delete ${c.name}? It is only removed for good when you save.`) && onRemove()}><Trash2 size={14} /> Delete chart</button>}
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

export default function SizeCharts({ M, set }) {
  const [openId, setOpenId] = useState(null);
  const add = () => {
    const id = uid('sz');
    set(['sizes'], [...M.sizes, { id, name: 'New size chart', base: '', mode: 'grams', step: 0, sizes: [], guide: '' }]);
    setOpenId(id);
  };
  return (
    <Card>
      <div className="rounded-xl border border-white/10">
        <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true"><span>Chart</span><span>Sizes</span><span>Weight</span><span>Used by</span><span /></div>
        <ul className="text-sm">
          {M.sizes.map((c) => {
            const open = openId === c.id, used = M.cats.filter((x) => x.chart === c.id).map((x) => x.name), bad = problemsOf(c), n = c.sizes.length;
            return (
              <li key={c.id} className="border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-2">
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS}`}>
                  <b className="w-full lg:w-auto text-obsidian-100">{c.name || 'Unnamed chart'}</b>
                  <span className="w-full lg:w-auto text-obsidian-200">
                    {n > 0 && <>{c.sizes[0].l}{n > 1 && `–${c.sizes[n - 1].l}`} <span className="text-obsidian-400">({n}, base {c.base || 'not set'})</span></>}
                    {bad.length > 0 && <span className="block text-xs font-medium text-amber-400">{bad.join(' · ')}</span>}
                  </span>
                  <span className="w-full lg:w-auto text-obsidian-300">{stepText(c)}</span>
                  <span className="flex-1 lg:flex-none text-obsidian-300">{used.length ? `${used.slice(0, 2).join(', ')}${used.length > 2 ? ` +${used.length - 2}` : ''}` : 'Not used'}</span>
                  <button type="button" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} ${c.name}`} onClick={() => setOpenId(open ? null : c.id)} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open ? 'Close' : 'Edit'}</button>
                </div>
                {open && <ChartEditor c={c} used={used} change={(patch) => set(['sizes'], M.sizes.map((x) => (x.id === c.id ? { ...x, ...patch } : x)))} onDone={() => setOpenId(null)} onRemove={() => { set(['sizes'], M.sizes.filter((x) => x.id !== c.id)); setOpenId(null); }} />}
              </li>
            );
          })}
        </ul>
      </div>
      {!M.sizes.length && <Note tone="warn">No size charts yet.</Note>}
      <AddBtn onClick={add}>Add size chart</AddBtn>
    </Card>
  );
}
