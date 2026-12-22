// Setting styles: names only (4-prong, Bezel, Pavé…). Each stone on a product picks one and the
// product page shows it. They add nothing to the price: the jeweller prices the work in Making charges.
import { useState } from 'react';
import toast from 'react-hot-toast';
import { NameIn, TextIn, tag, FIELD, AddBox } from './ui';

const SMALL = 'btn-glass !px-2.5 !py-1 !min-h-0 text-xs';

export default function SettingStyles({ M, set }) {
  const L = M.stones.settings, write = (list) => set(['stones', 'settings'], list);
  const [open, setOpen] = useState(null);
  const cur = open === null ? null : L[open];
  const add = (t) => {
    const fresh = t.split(',').map((x) => x.trim()).filter((x, i, a) => x && a.indexOf(x) === i && !L.some((y) => y.name.toLowerCase() === x.toLowerCase()));
    if (!fresh.length) { toast.error('Already in the list'); return false; }
    write([...L, ...fresh.map((name) => ({ name, desc: '' }))]);
  };
  return (
    <>
      <div className={FIELD} role="group" aria-label="Setting styles">
        {L.map((s, i) => (
          <button key={`${i}-${s.name}`} type="button" aria-pressed={open === i} title={s.desc || undefined} onClick={() => setOpen(open === i ? null : i)} className={tag(open === i)}>{s.name}</button>
        ))}
        <AddBox placeholder="+ e.g. Prong halo" onAdd={add} />
      </div>
      {cur && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 px-3 py-2 rounded-md border border-gold-400/40">
          <NameIn M={M} set={set} kind="settings" index={open} className="!min-h-[30px] !py-1 !w-44 text-sm" />
          <TextIn className="!min-h-[30px] !py-1 flex-1 min-w-[14rem] text-sm" aria-label="What it is" placeholder="What it is, in one line (optional)" value={cur.desc || ''} onChange={(v) => set(['stones', 'settings', open, 'desc'], v)} />
          <span className="ml-auto flex gap-2">
            <button type="button" className={SMALL} onClick={() => { write(L.filter((_, i) => i !== open)); setOpen(null); }}>Delete</button>
            <button type="button" className={SMALL} onClick={() => setOpen(null)}>Done</button>
          </span>
        </div>
      )}
    </>
  );
}
