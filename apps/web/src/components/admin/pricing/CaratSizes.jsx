// mm to carat: the sizes of one shape as small tiles. Click a tile to change or delete it.
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Field, NumIn, Sel, num } from './ui';

const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs !min-h-[44px]';

export default function CaratSizes({ M, set }) {
  const L = M.stones.mm;
  const [shape, setShape] = useState('Round');
  const [at, setAt] = useState(null); // index in the full list
  const [mm, setMm] = useState('');
  const [ct, setCt] = useState('');
  const mine = L.map((r, i) => ({ r, i })).filter((x) => x.r.shape === shape).sort((a, b) => num(a.r.mm) - num(b.r.mm));
  const countOf = (name) => L.filter((r) => r.shape === name).length;
  const add = (e) => {
    e.preventDefault();
    if (mine.some((x) => num(x.r.mm) === num(mm))) { toast.error(`${num(mm)} mm is already there`); return; }
    set(['stones', 'mm'], [...L, { shape, mm: num(mm), ct: num(ct) }]); setMm(''); setCt('');
  };
  const cur = at === null ? null : L[at];
  return (
    <>
      <div className="max-w-xs"><Field label="Shape"><Sel value={shape} onChange={(s) => { setShape(s); setAt(null); }} options={M.stones.shapes.map((s) => [s.name, `${s.name} (${countOf(s.name) || 'uses Round'})`])} /></Field></div>
      <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-2" role="group" aria-label={`${shape} sizes`}>
        {mine.map(({ r, i }) => (
          <button key={i} type="button" aria-pressed={at === i} aria-label={`${r.mm} mm, ${r.ct} carat`} onClick={() => setAt(at === i ? null : i)}
            className={`min-h-[52px] px-2 py-1.5 rounded-lg border text-center tabular-nums transition ${at === i ? 'border-gold-400 bg-gold-400/15' : 'border-white/10 hover:border-white/25'}`}>
            <b className="block text-sm text-obsidian-50">{r.mm} mm</b>
            <span className={`text-xs ${num(r.ct) ? 'text-obsidian-400' : 'text-amber-400'}`}>{num(r.ct) ? `${r.ct} ct` : 'no carat'}</span>
          </button>
        ))}
        {!mine.length && <p className="col-span-full text-sm text-obsidian-400">{shape} has no sizes of its own; the Round sizes are used.</p>}
      </div>
      {cur && (
        <div className="mt-3 p-4 rounded-xl border border-gold-400/40 bg-white/[0.02] flex flex-wrap items-end gap-3">
          <Field label="Size (mm)"><NumIn key={`m${at}`} className="!w-28" value={cur.mm} onChange={(v) => set(['stones', 'mm', at, 'mm'], v)} /></Field>
          <Field label="Carat per stone"><NumIn key={`c${at}`} className="!w-28" value={cur.ct} onChange={(v) => set(['stones', 'mm', at, 'ct'], v)} /></Field>
          <button type="button" className={SMALL_BTN} onClick={() => { set(['stones', 'mm'], L.filter((_, i) => i !== at)); setAt(null); }}><Trash2 size={13} /> Delete</button>
          <button type="button" className={SMALL_BTN} onClick={() => setAt(null)}>Done</button>
        </div>
      )}
      <form onSubmit={add} className="mt-5 flex flex-wrap items-end gap-3">
        <Field label="New size (mm)"><input className="input-glass !w-36" inputMode="decimal" value={mm} onChange={(e) => setMm(e.target.value)} /></Field>
        <Field label="Carat per stone"><input className="input-glass !w-36" inputMode="decimal" value={ct} onChange={(e) => setCt(e.target.value)} /></Field>
        <button type="submit" className={SMALL_BTN} disabled={!(num(mm) > 0 && num(ct) > 0)}>Add size</button>
      </form>
    </>
  );
}
