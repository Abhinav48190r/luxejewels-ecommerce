// Catalogue lists: the occasions and "for whom" choices on the product and set forms, with how many products use each.
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import productService from '../../../services/productService';
import { Card, Field } from './ui';

const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs';
const TEXT_BTN = 'text-xs font-semibold underline underline-offset-4 min-h-[36px] px-1';
const LISTS = [
  { key: 'occasions', title: 'Occasions', hint: 'e.g. Wedding, Raksha Bandhan' },
  { key: 'genders', title: 'For whom', hint: 'e.g. Couples' },
];

function ValueList({ title, hint, items, counts, onChange }) {
  const [text, setText] = useState('');
  const [many, setMany] = useState(false);
  const [pick, setPick] = useState([]);
  const used = (v) => counts?.[v] || 0;
  const typed = [...new Map(text.split(',').map((x) => x.trim()).filter(Boolean).map((x) => [x.toLowerCase(), x])).values()];
  const fresh = typed.filter((x) => !items.some((y) => y.toLowerCase() === x.toLowerCase()));
  const add = (e) => {
    e.preventDefault();
    if (!typed.length) return;
    if (!fresh.length) { toast.error('Already in the list'); return; }
    onChange([...items, ...fresh]); setText('');
  };
  const remove = () => {
    const busy = pick.filter(used);
    const note = busy.length ? `\n\nProducts already using ${busy.join(', ')} keep it, and the shop filter shows it until you change those products.` : '';
    if (!window.confirm(`Delete ${pick.length === 1 ? pick[0] : `${pick.length} values`}?${note}`)) return;
    onChange(items.filter((x) => !pick.includes(x))); setPick([]);
  };
  const at = !many && pick.length === 1 ? items.indexOf(pick[0]) : -1;
  const move = (by) => { const next = items.slice(); [next[at], next[at + by]] = [next[at + by], next[at]]; onChange(next); };
  const click = (v) => setPick(many ? (pick.includes(v) ? pick.filter((x) => x !== v) : [...pick, v]) : pick[0] === v ? [] : [v]);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-4">
        <h2 className="text-lg font-semibold text-obsidian-50">{title}</h2>
        <span className="ml-auto flex gap-3">
          {many && <button type="button" className={TEXT_BTN} onClick={() => setPick(pick.length === items.length ? [] : items.slice())}>{pick.length === items.length ? 'Clear' : 'Select all'}</button>}
          {(many || items.length > 1) && <button type="button" className={TEXT_BTN} aria-pressed={many} onClick={() => { setMany(!many); setPick([]); }}>{many ? 'Stop selecting' : 'Select several'}</button>}
        </span>
      </div>
      <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label={title}>
        {items.map((v) => (
          <button key={v} type="button" aria-pressed={pick.includes(v)} aria-label={`${v}${counts ? `, ${used(v)} live products` : ''}`} onClick={() => click(v)}
            className={`min-h-[40px] px-3.5 rounded-full border text-sm transition ${pick.includes(v) ? 'border-gold-400 bg-gold-400/15 text-obsidian-50' : 'border-white/10 text-obsidian-100 hover:border-white/25'}`}>
            {v}{counts && <span className="ml-2 text-xs tabular-nums text-obsidian-400">{used(v)}</span>}
          </button>
        ))}
        {!items.length && <span className="text-sm text-obsidian-400">Nothing here yet</span>}
      </div>
      {(pick.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {at >= 0 && (
            <>
              <button type="button" className={SMALL_BTN} disabled={at === 0} onClick={() => move(-1)}><ArrowLeft size={13} /> Move earlier</button>
              <button type="button" className={SMALL_BTN} disabled={at === items.length - 1} onClick={() => move(1)}>Move later <ArrowRight size={13} /></button>
            </>
          )}
          <button type="button" className={SMALL_BTN} onClick={remove}><Trash2 size={13} /> Delete {pick.length === 1 ? pick[0] : `${pick.length} values`}</button>
        </div>
      )}
      <form onSubmit={add} className="mt-5 flex items-end gap-2">
        <div className="flex-1 min-w-0"><Field label="Add new"><input className="input-glass" value={text} placeholder={hint} onChange={(e) => setText(e.target.value)} /></Field></div>
        <button type="submit" className={`${SMALL_BTN} !min-h-[46px]`} disabled={!typed.length}>Add{fresh.length > 1 ? ` ${fresh.length}` : ''}</button>
      </form>
    </Card>
  );
}

export default function CatalogueLists({ M, set }) {
  const [facets, setFacets] = useState(null); // stays null when the counts can't be loaded: the lists still work
  useEffect(() => {
    let live = true;
    productService.getFacets().then((r) => live && setFacets(r.data)).catch(() => {});
    return () => { live = false; };
  }, []);
  return (
    <>
      <p className="text-sm text-obsidian-400 mb-4 max-w-3xl">Choices on the product and set forms, and filters in the shop, in this order. The number is how many live products use it. Click a value to move or delete it; add several at once with commas.</p>
      <div className="grid lg:grid-cols-2 gap-x-5 items-start">
        {LISTS.map(({ key, title, hint }) => (
          <ValueList key={key} title={title} hint={hint} items={M.lists[key] || []} onChange={(v) => set(['lists', key], v)}
            counts={facets && Array.isArray(facets[key]) ? Object.fromEntries(facets[key].map((x) => [x.value, x.count])) : null} />
        ))}
      </div>
    </>
  );
}
