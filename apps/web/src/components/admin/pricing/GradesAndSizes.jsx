// Gemstone Master › Grades & sizes: quality grades, carat size groups and mm-to-carat sizes on one short page.
// Each list is one slim field of small tags, like a multi-select: click a tag to change it, type at the end to add.
import { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { NumIn, Sel, uid, num } from './ui';

const BOX = 'input-glass !min-h-[34px] !py-1 !px-3 text-sm';
const tag = (on) => `inline-flex items-center gap-1 h-6 px-1.5 rounded border text-[13px] leading-none tabular-nums whitespace-nowrap transition ${on ? 'border-gold-400 bg-gold-400/15 text-obsidian-50' : 'border-transparent bg-white/8 text-obsidian-100 hover:bg-white/10'}`;
/** The slim box a list lives in; its add box sits inside, with no border of its own. */
const FIELD = 'flex flex-wrap items-center gap-1 w-full min-w-0 min-h-[34px] px-1.5 py-1 rounded-md border border-white/10 focus-within:border-gold-400/60';
const INNER = 'h-6 px-1 bg-transparent border-0 outline-none focus:ring-0 text-sm text-obsidian-100 placeholder:text-obsidian-500';
const MARK = 'text-[10px] font-semibold uppercase tracking-wide text-gold-500';
const famKey = (f) => (f === 'gemstone' ? 'gemstone' : 'diamond');
const sorted = (L) => L.slice().sort((a, b) => num(a.from) - num(b.from));
/** "0.03–0.07 ct" for a group, from where the next one starts. */
export function groupLabel(M, fam, g) {
  const L = sorted(M.stones.groups[famKey(fam)] || []), i = L.findIndex((x) => x.id === g.id), nx = L[i + 1];
  if (!nx) return `${num(g.from).toFixed(2)} ct and above`;
  const hi = (num(nx.from) - 0.01).toFixed(2);
  return num(g.from) <= 0 ? `up to ${hi} ct` : `${num(g.from).toFixed(2)}–${hi} ct`;
}

function Block({ title, hint, right, children }) {
  return (
    <section className="py-3 first:pt-0 border-t border-white/10 first:border-t-0">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-obsidian-50">{title}</h2>
        <p className="text-xs text-obsidian-400 flex-1 min-w-[12rem]">{hint}</p>
        {right}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="mt-2 flex flex-col sm:flex-row sm:items-start gap-x-3 gap-y-1">
      <span className="sm:w-36 shrink-0 sm:pt-2 text-xs text-obsidian-300">{label}</span>
      <div className={FIELD}>{children}</div>
    </div>
  );
}

/** A box at the end of a row: type and press Enter to add. */
function AddBox({ placeholder, onAdd, className = 'flex-1 min-w-[7rem]', inputMode }) {
  const [v, setV] = useState('');
  const [refused, setRefused] = useState(''); // said once already: leaving the box does not say it again
  const add = () => { const t = v.trim(); if (!t || t === refused) return; if (onAdd(t) === false) setRefused(t); else setV(''); };
  return (
    <input className={`${INNER} ${className}`} value={v} placeholder={placeholder} aria-label={placeholder} inputMode={inputMode}
      onChange={(e) => { setV(e.target.value); setRefused(''); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
      onBlur={add} />
  );
}

function GradeRow({ label, items, onChange, placeholder }) {
  const add = (t) => {
    const fresh = t.split(',').map((x) => x.trim()).filter((x) => x && !items.some((y) => y.toLowerCase() === x.toLowerCase()));
    if (!fresh.length) { toast.error('Already in the list'); return false; }
    onChange([...items, ...fresh]);
  };
  return (
    <Row label={label}>
      {items.map((x) => (
        <span key={x} className={`${tag(false)} !pr-0.5`}>{x}
          <button type="button" aria-label={`Remove ${x}`} onClick={() => onChange(items.filter((y) => y !== x))} className="p-0.5 rounded text-obsidian-500 hover:text-ruby-400"><X size={11} /></button>
        </span>
      ))}
      <AddBox placeholder={placeholder} onAdd={add} />
    </Row>
  );
}

function GroupRow({ M, set, fam, label, small }) {
  const key = famKey(fam), all = M.stones.groups[key] || [], L = sorted(all);
  const [open, setOpen] = useState(null);
  const write = (list) => set(['stones', 'groups', key], list);
  const g = L.find((x) => x.id === open), i = g ? all.indexOf(g) : -1;
  const add = (t) => {
    const from = num(t);
    if (!(from >= 0) || all.some((x) => num(x.from) === from)) { toast.error('Type a new carat, like 0.25'); return false; }
    write([...all, { id: uid(key === 'gemstone' ? 'g' : 'd'), from, melee: false }]);
  };
  return (
    <>
      <Row label={label}>
        {L.map((x) => (
          <button key={x.id} type="button" aria-pressed={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)} className={tag(open === x.id)}>
            {groupLabel(M, fam, x)}{x.melee && <span className={MARK}>{small}</span>}
          </button>
        ))}
        <AddBox placeholder="+ starts at ct" onAdd={add} inputMode="decimal" />
      </Row>
      {g && (
        <div className="mt-1.5 sm:ml-[9.75rem] flex flex-wrap items-center gap-3 px-3 py-2 rounded-md border border-gold-400/40">
          <label className="inline-flex items-center gap-2 text-sm text-obsidian-200">Starts at
            <NumIn key={g.id} className={`${BOX} !w-20 !min-h-[28px]`} value={g.from} onChange={(v) => set(['stones', 'groups', key, i, 'from'], v)} /> ct</label>
          <label className="inline-flex items-center gap-2 min-h-[34px] text-sm text-obsidian-200 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={!!g.melee} onChange={(e) => set(['stones', 'groups', key, i, 'melee'], e.target.checked)} />
            {key === 'gemstone' ? 'Priced by grade only' : 'Priced by parcel grade'}
          </label>
          <span className="ml-auto flex gap-2">
            <button type="button" className="btn-glass !px-2.5 !py-1 !min-h-0 text-xs" onClick={() => { write(all.filter((x) => x.id !== g.id)); setOpen(null); }}>Delete</button>
            <button type="button" className="btn-glass !px-2.5 !py-1 !min-h-0 text-xs" onClick={() => setOpen(null)}>Done</button>
          </span>
        </div>
      )}
    </>
  );
}

function CaratRow({ M, set }) {
  const L = M.stones.mm;
  const [shape, setShape] = useState('Round');
  const [at, setAt] = useState(null);
  const [mm, setMm] = useState('');
  const [ct, setCt] = useState('');
  const mine = L.map((r, i) => ({ r, i })).filter((x) => x.r.shape === shape).sort((a, b) => num(a.r.mm) - num(b.r.mm));
  const countOf = (name) => L.filter((r) => r.shape === name).length;
  const add = (e) => {
    e.preventDefault();
    if (!(num(mm) > 0 && num(ct) > 0)) { toast.error('Type the size in mm and its carat'); return; }
    if (mine.some((x) => num(x.r.mm) === num(mm))) { toast.error(`${num(mm)} mm is already there`); return; }
    set(['stones', 'mm'], [...L, { shape, mm: num(mm), ct: num(ct) }]); setMm(''); setCt('');
  };
  const cur = at === null ? null : L[at];
  return (
    <Block title="mm to carat" hint="Pick a stone size in mm on a product and its carat fills itself."
      right={<Sel className={`${BOX} !min-h-[30px] !w-44`} aria-label="Shape" value={shape} onChange={(s) => { setShape(s); setAt(null); }} options={M.stones.shapes.map((s) => [s.name, `${s.name} (${countOf(s.name) || 'uses Round'})`])} />}>
      <div className={`mt-2 ${FIELD}`} role="group" aria-label={`${shape} sizes`}>
        {mine.map(({ r, i }) => (
          <button key={i} type="button" aria-pressed={at === i} aria-label={`${r.mm} mm, ${r.ct} carat`} onClick={() => setAt(at === i ? null : i)} className={tag(at === i)}>
            {r.mm}<span className="text-obsidian-500">mm</span><span className={`ml-1 ${num(r.ct) ? 'text-obsidian-400' : 'text-amber-400'}`}>{num(r.ct) ? `${r.ct} ct` : 'no ct'}</span>
          </button>
        ))}
        {!mine.length && <span className="px-1 text-xs text-obsidian-400">{shape} has no sizes of its own; the Round sizes are used.</span>}
        <form onSubmit={add} className="inline-flex items-center gap-1 flex-1 min-w-[12rem]">
          <input className={`${INNER} w-16`} inputMode="decimal" placeholder="+ mm" aria-label="New size in mm" value={mm} onChange={(e) => setMm(e.target.value)} />
          <input className={`${INNER} w-14`} inputMode="decimal" placeholder="ct" aria-label="Its carat" value={ct} onChange={(e) => setCt(e.target.value)} />
          <button type="submit" className="h-6 px-2 rounded text-xs font-medium text-gold-500 hover:bg-white/8 disabled:opacity-40" disabled={!(num(mm) > 0 && num(ct) > 0)}>Add</button>
        </form>
      </div>
      {cur && (
        <div className="mt-2 flex flex-wrap items-center gap-3 px-3 py-2 rounded-md border border-gold-400/40">
          <label className="inline-flex items-center gap-2 text-sm text-obsidian-200"><NumIn key={`m${at}`} className={`${BOX} !w-20 !min-h-[28px]`} aria-label="Size in mm" value={cur.mm} onChange={(v) => set(['stones', 'mm', at, 'mm'], v)} /> mm</label>
          <label className="inline-flex items-center gap-2 text-sm text-obsidian-200"><NumIn key={`c${at}`} className={`${BOX} !w-20 !min-h-[28px]`} aria-label="Carat per stone" value={cur.ct} onChange={(v) => set(['stones', 'mm', at, 'ct'], v)} /> ct each</label>
          <span className="ml-auto flex gap-2">
            <button type="button" className="btn-glass !px-2.5 !py-1 !min-h-0 text-xs" onClick={() => { set(['stones', 'mm'], L.filter((_, i) => i !== at)); setAt(null); }}>Delete</button>
            <button type="button" className="btn-glass !px-2.5 !py-1 !min-h-0 text-xs" onClick={() => setAt(null)}>Done</button>
          </span>
        </div>
      )}
    </Block>
  );
}

export default function GradesAndSizes({ M, set }) {
  const G = M.stones;
  return (
    <>
      <Block title="Quality grades" hint="Clarity (FL to I3) and colour (D to M) are fixed. These two lists are yours.">
        <GradeRow label="Small diamonds (parcel)" items={G.parcel} onChange={(v) => set(['stones', 'parcel'], v)} placeholder="+ e.g. VVS-FG" />
        <GradeRow label="Gemstones" items={G.grades} onChange={(v) => set(['stones', 'grades'], v)} placeholder="+ e.g. Commercial" />
      </Block>
      <Block title="Size groups" hint="Stone prices jump between these carat bands; match your supplier list. Click one to change it or mark it as bought by grade alone.">
        <GroupRow M={M} set={set} fam="diamond" label="Diamonds and simulants" small="parcel" />
        <GroupRow M={M} set={set} fam="gemstone" label="Gemstones" small="grade only" />
      </Block>
      <CaratRow M={M} set={set} />
    </>
  );
}
