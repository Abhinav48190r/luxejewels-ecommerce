// Jewellery types: one line per type. Inside a type, price rules and stone positions stay folded until needed.
import { useEffect, useState } from 'react';
import { ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { Card, Fold, Grid, Field, TextIn, NumIn, Sel, Check, Chips, AddBtn, Tag, uid, num, usual } from './ui';
import { FAM_L, ROLE_L } from './CatalogSections';
import { storeCategoryFor, isRuleCategory } from '@luxe/shared/storeCategory';
import { adminService } from '../../../services/adminService';

const COLS = 'lg:grid-cols-[24px_minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1.4fr)_92px]';
const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs';
const DEL_BTN = 'inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400';
const SOLD = [['single', 'Single piece'], ['pair', 'Pair (stones and weight × 2)']];
const DISPLAY = [['price', 'Show price'], ['request', 'Price on request']];
const WASTAGE = [['default', 'Use default'], ['show', 'Show as its own line'], ['hide', 'Hide inside making']];
const ruleOptions = (M) => [['', 'Automatic (best match)'], ...M.making.rules.map((r) => [r.id, r.name])];
const taxOptions = (M) => M.tax.map((t) => [t.id, `${t.name} ${t.rate}%`]);
const sizesOf = (G, shape) => G.mm.filter((r) => r.shape === shape).sort((a, b) => num(a.mm) - num(b.mm));

/** Price rules that differ from the usual ones, in words. Empty = everything is standard. */
function specials(M, c) {
  const out = [], rule = c.rule && M.making.rules.find((r) => r.id === c.rule), tax = M.tax.find((t) => t.id === c.gst);
  if (rule) out.push(`Making: ${rule.name}`);
  if (tax && tax.id !== M.tax[0]?.id) out.push(`GST ${tax.rate}%`);
  if (String(c.floor ?? '') !== '') out.push(`Lowest margin ${num(c.floor)}%`);
  if (c.display === 'request') out.push('Price on request');
  if (c.wastageWeb === 'show') out.push('Wastage shown');
  if (c.wastageWeb === 'hide') out.push('Wastage hidden');
  if (!c.discountable) out.push('No discounts');
  return out;
}

function PositionEditor({ G, p, change, onRemove, onDone }) {
  const [more, setMore] = useState(false);
  const list = sizesOf(G, p.shape), known = list.some((r) => num(r.mm) === num(p.mm));
  const pickShape = (shape) => { // keep a size this shape really has: the one closest to the old size
    const next = sizesOf(G, shape);
    const mm = next.length ? num(next.reduce((a, r) => (Math.abs(num(r.mm) - num(p.mm)) < Math.abs(num(a.mm) - num(p.mm)) ? r : a)).mm) : p.mm;
    change({ shape, mm });
  };
  return (
    <div className="mb-2 p-4 rounded-xl border border-gold-400/60 bg-gold-400/5">
      <Grid cols="md:grid-cols-5">
        <Field label="Name"><TextIn value={p.name} onChange={(name) => change({ name })} /></Field>
        <Field label="Shape"><Sel value={p.shape} onChange={pickShape} options={G.shapes.map((s) => s.name)} /></Field>
        <Field label="Size"><Sel value={String(p.mm)} onChange={(v) => change({ mm: Number(v) })} options={[...(known ? [] : [[String(p.mm), `${p.mm} mm (no carat set)`]]), ...list.map((r) => [String(r.mm), `${r.mm} mm ≈ ${r.ct} ct`])]} /></Field>
        <Field label="Pieces"><NumIn value={p.pcs} onChange={(pcs) => change({ pcs })} /></Field>
        <Field label="Setting"><Sel value={p.setting} onChange={(setting) => change({ setting })} options={G.settings.map((s) => s.name)} /></Field>
      </Grid>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2 mt-4">
        <div role="group" aria-label="Stones allowed"><span className="text-sm font-semibold text-obsidian-100">Stones allowed</span><Chips all={Object.entries(FAM_L)} on={p.fams} onChange={(fams) => change({ fams })} /></div>
        <Check checked={p.choose} onChange={(choose) => change({ choose })} label="Customer chooses the stone" />
      </div>
      <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="mt-3 inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-obsidian-200"><ChevronDown size={14} className={`transition-transform ${more ? 'rotate-180' : ''}`} /> More options</button>
      {more && (
        <>
          <Grid cols="md:grid-cols-4">
            <Field label="Role"><Sel value={p.role} onChange={(role) => change({ role })} options={Object.entries(ROLE_L)} /></Field>
            <Field label="Most stones"><NumIn value={p.max} onChange={(max) => change({ max })} /></Field>
            <Field label="Where it sits"><TextIn value={p.where} onChange={(where) => change({ where })} /></Field>
            {p.follows && <Field label="Extra stones per size"><NumIn value={p.pcsStep} onChange={(pcsStep) => change({ pcsStep })} /></Field>}
          </Grid>
          <Check checked={p.follows} onChange={(follows) => change({ follows })} label="More stones on bigger sizes" />
        </>
      )}
      <div className="mt-3 flex items-center justify-between gap-3">
        <button type="button" className={DEL_BTN} onClick={() => window.confirm(`Delete the ${p.name} position? It is only removed for good when you save.`) && onRemove()}><Trash2 size={14} /> Delete position</button>
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

function Positions({ G, c, change }) {
  const [at, setAt] = useState(null);
  const L = c.positions, write = (positions) => change({ positions });
  const add = () => {
    write([...L, { name: 'New position', role: 'accent', fams: ['diamond'], setting: usual(G.settings, 'Pavé'), shape: 'Round', mm: 1.3, pcs: 4, choose: false, required: false, max: 50, follows: false, pcsStep: 0, slot: '', where: '' }]);
    setAt(L.length);
  };
  return (
    <>
      <p className="text-xs text-obsidian-400">Filled in for you when a new product of this type has stones.</p>
      <ul className="text-sm mt-2">
        {L.map((p, j) => (
          <li key={j} className="border-t border-white/5">
            <button type="button" aria-expanded={at === j} aria-label={`${at === j ? 'Close' : 'Edit'} ${p.name}`} onClick={() => setAt(at === j ? null : j)} className="w-full min-h-[44px] py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-left hover:bg-white/[0.03]">
              <b className="text-obsidian-100 sm:w-48">{p.name}</b>
              <span className="text-obsidian-300 tabular-nums">{num(p.pcs)} × {p.shape} {p.mm} mm · {p.setting}</span>
              {p.choose && <Tag tone="gold">Customer chooses</Tag>}
              {!p.fams.length && <Tag tone="warn">No stones allowed</Tag>}
              <Pencil size={13} className="ml-auto text-obsidian-400" aria-hidden="true" />
            </button>
            {at === j && <PositionEditor G={G} p={p} change={(patch) => write(L.map((x, k) => (k === j ? { ...x, ...patch } : x)))} onDone={() => setAt(null)} onRemove={() => { write(L.filter((_, k) => k !== j)); setAt(null); }} />}
          </li>
        ))}
      </ul>
      <button type="button" className={`${SMALL_BTN} mt-2`} onClick={add}><Plus size={13} /> Add stone position</button>
    </>
  );
}

function TypeEditor({ M, c, change, onRemove, onDone, stores }) {
  const [fold, setFold] = useState(null);
  const toggle = (k) => setFold(fold === k ? null : k);
  const n = c.positions.length;
  return (
    <div className="mt-2 p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <Grid cols={c.chart ? 'md:grid-cols-3 xl:grid-cols-6' : 'md:grid-cols-3 xl:grid-cols-5'}>
        <Field label="Type name"><TextIn value={c.name} onChange={(name) => change({ name })} /></Field>
        <Field label="SKU prefix"><TextIn value={c.prefix} onChange={(prefix) => change({ prefix })} /></Field>
        <Field label="Shown in the store under" hint="Its products appear in this website category">
          <Sel value={c.store || ''} onChange={(store) => change({ store })}
            options={[['', `Usual: ${storeCategoryFor({ ...c, store: '' }, stores)?.name || 'none'}`], ...stores.filter((s) => s.isActive !== false && !isRuleCategory(s)).map((s) => [s.slug, s.name])]} />
        </Field>
        <Field label="Sold as"><Sel value={c.sold} onChange={(sold) => change({ sold })} options={SOLD} /></Field>
        <Field label="Size chart"><Sel value={c.chart} onChange={(chart) => change({ chart })} options={[['', 'No sizes'], ...M.sizes.map((s) => [s.id, s.name])]} /></Field>
        {c.chart && <Field label="Customers see"><TextIn value={c.sizeLabel} placeholder="e.g. Ring size" onChange={(sizeLabel) => change({ sizeLabel })} /></Field>}
      </Grid>
      <Fold title="Stone positions" summary={n ? c.positions.map((p) => p.name).join(', ') : 'None'} open={fold === 'stones'} onToggle={() => toggle('stones')}>
        <Positions G={M.stones} c={c} change={change} />
      </Fold>
      <Fold title="Price rules" summary={specials(M, c).join(' · ') || 'All standard'} open={fold === 'rules'} onToggle={() => toggle('rules')}>
        <Grid>
          <Field label="Making charge"><Sel value={c.rule} onChange={(rule) => change({ rule })} options={ruleOptions(M)} /></Field>
          <Field label="GST"><Sel value={c.gst} onChange={(gst) => change({ gst })} options={taxOptions(M)} /></Field>
          <Field label="Lowest margin %"><NumIn value={c.floor} placeholder={`Default ${M.settings.marginFloor}%`} onChange={(floor) => change({ floor })} /></Field>
          <Field label="Price on the website"><Sel value={c.display} onChange={(display) => change({ display })} options={DISPLAY} /></Field>
          <Field label="Wastage on the website"><Sel value={c.wastageWeb} onChange={(wastageWeb) => change({ wastageWeb })} options={WASTAGE} /></Field>
        </Grid>
        <div className="mt-2"><Check checked={c.discountable} onChange={(discountable) => change({ discountable })} label="Offers and coupons allowed" /></div>
      </Fold>
      <div className="mt-4 flex items-center justify-between gap-3">
        {M.cats.length > 1 ? <button type="button" className={DEL_BTN} onClick={() => window.confirm(`Delete the ${c.name} type? Products using it fall back to the first type. It is only removed for good when you save.`) && onRemove()}><Trash2 size={14} /> Delete type</button> : <span />}
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

const KEEP = '__keep';
/** Sets the same price rules on every ticked type. Anything left on "No change" stays as it is. */
function BulkEditor({ M, picked, onApply, onDone }) {
  const blank = { rule: KEEP, gst: KEEP, display: KEEP, wastageWeb: KEEP, discountable: KEEP, floor: '' };
  const [v, setV] = useState(blank);
  const [open, setOpen] = useState(false);
  const sel = (k, label, options) => <Field label={label}><Sel value={v[k]} onChange={(x) => setV({ ...v, [k]: x })} options={[[KEEP, 'No change'], ...options]} /></Field>;
  const floorOk = v.floor.trim() !== '' && Number(v.floor) >= 0;
  const patch = Object.fromEntries(Object.entries(v).filter(([k, x]) => (k === 'floor' ? floorOk : x !== KEEP)).map(([k, x]) => [k, k === 'floor' ? num(x) : k === 'discountable' ? x === 'yes' : x]));
  return (
    <section aria-label="Change selected types" className="glass-panel sticky top-16 lg:top-2 z-20 max-h-[75vh] overflow-y-auto mt-3 p-4 !border-gold-400/60 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <b className="text-obsidian-50" aria-live="polite">{picked.length} types selected</b>
        <span className="flex flex-wrap gap-2">
          <button type="button" aria-expanded={open} className={SMALL_BTN} onClick={() => setOpen(!open)}>Change price rules <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
          <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
        </span>
      </div>
      {open && <><Grid>
        {sel('rule', 'Making charge', ruleOptions(M))}
        {sel('gst', 'GST', taxOptions(M))}
        <Field label="Lowest margin %"><input className="input-glass" inputMode="decimal" placeholder="No change" value={v.floor} onChange={(e) => setV({ ...v, floor: e.target.value })} /></Field>
        {sel('display', 'Price on the website', DISPLAY)}
        {sel('wastageWeb', 'Wastage on the website', WASTAGE)}
        {sel('discountable', 'Offers and coupons', [['yes', 'Allowed'], ['no', 'Not allowed']])}
      </Grid>
      <button type="button" className={`${SMALL_BTN} mt-4`} disabled={!Object.keys(patch).length} onClick={() => { onApply(patch); setV(blank); setOpen(false); }}>Apply to {picked.length} types</button></>}
    </section>
  );
}

export default function JewelleryTypes({ M, set }) {
  const [openId, setOpenId] = useState(null);
  const [ticked, setTicked] = useState([]);
  const [stores, setStores] = useState([]);
  useEffect(() => { adminService.getCategories().then((r) => setStores(r.data?.categories || r.data || [])).catch(() => {}); }, []);
  const cats = M.cats, picked = cats.filter((c) => ticked.includes(c.id)), allTicked = cats.length > 0 && picked.length === cats.length;
  const tick = (ids) => { setTicked(ids); if (ids.length > 1) setOpenId(null); };
  const add = () => {
    const id = uid('c');
    set(['cats'], [...cats, { id, name: 'New type', parent: '', prefix: 'NW', chart: '', sizeLabel: '', sold: 'single', rule: '', gst: M.tax[0]?.id || 'gst3', floor: '', display: 'price', wastageWeb: 'default', discountable: true, extraLabel: '', extraOptions: [], subs: [], positions: [] }]);
    setTicked([]); setOpenId(id);
  };
  return (
    <Card className="!overflow-clip">
      <p className="text-sm text-obsidian-400">Pick a type on a product and its sizes, stones and price rules are filled in.</p>
      <div className="flex flex-wrap items-center justify-between gap-x-3 mt-2">
        <label className="inline-flex items-center gap-2 min-h-[40px] text-sm text-obsidian-200 cursor-pointer">
          <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={allTicked} ref={(el) => { if (el) el.indeterminate = picked.length > 0 && !allTicked; }} onChange={() => tick(allTicked ? [] : cats.map((c) => c.id))} /> Select all types
        </label>
        <span className="text-xs text-obsidian-400">Tick two or more to change their price rules together</span>
      </div>
      {picked.length > 1 && <BulkEditor M={M} picked={picked} onDone={() => setTicked([])} onApply={(patch) => set(['cats'], cats.map((c) => (ticked.includes(c.id) ? { ...c, ...patch } : c)))} />}
      <div className="mt-2 rounded-xl border border-white/10">
        <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true"><span /><span>Type</span><span>Sizes</span><span>Stones</span><span>Price rules</span><span /></div>
        <ul className="text-sm">
          {cats.map((c) => {
            const open = openId === c.id, chart = c.chart && M.sizes.find((s) => s.id === c.chart), special = specials(M, c), names = c.positions.map((p) => p.name);
            return (
              <li key={c.id} className={`border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-1.5 ${ticked.includes(c.id) ? 'bg-gold-400/5' : ''}`}>
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS}`}>
                  <input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`Select ${c.name}`} checked={ticked.includes(c.id)} onChange={(e) => tick(e.target.checked ? [...ticked, c.id] : ticked.filter((x) => x !== c.id))} />
                  <span className="flex-1 lg:flex-none"><b className="text-obsidian-100">{c.name || 'Unnamed type'}</b>{c.sold === 'pair' && <span className="text-obsidian-400"> · pair</span>}
                    {stores.length > 0 && (storeCategoryFor(c, stores) ? <span className="block text-xs text-obsidian-500">in {storeCategoryFor(c, stores).name}</span> : <span className="block text-xs text-amber-400">no store category</span>)}</span>
                  <span className="w-full lg:w-auto text-obsidian-300">{chart ? chart.name : c.chart ? <span className="text-amber-400">Chart was deleted</span> : 'No sizes'}</span>
                  <span className="w-full lg:w-auto text-obsidian-300">{names.length ? `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}` : 'No stones'}</span>
                  <span className={`flex-1 lg:flex-none ${special.length ? 'text-obsidian-100' : 'text-obsidian-400'}`}>{special.join(' · ') || 'Standard'}</span>
                  <button type="button" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} ${c.name}`} onClick={() => { setOpenId(open ? null : c.id); if (picked.length > 1) setTicked([]); }} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open ? 'Close' : 'Edit'}</button>
                </div>
                {open && <TypeEditor M={M} c={c} stores={stores} change={(patch) => set(['cats'], cats.map((x) => (x.id === c.id ? { ...x, ...patch } : x)))} onDone={() => setOpenId(null)} onRemove={() => { set(['cats'], cats.filter((x) => x.id !== c.id)); setTicked(ticked.filter((x) => x !== c.id)); setOpenId(null); }} />}
              </li>
            );
          })}
        </ul>
      </div>
      <AddBtn onClick={add}>Add jewellery type</AddBtn>
    </Card>
  );
}
