// Setting styles: one line per style with its charge range. The size bands open one style at a time,
// and several styles can have their charges moved by a percentage together.
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { inr } from '../../../services/pricingEngineService';
import { Grid, Field, TextIn, NumIn, NameIn, Sel, AddBtn, DelBtn, Table, SelectAll, freshName, num } from './ui';

const COLS = 'lg:grid-cols-[24px_minmax(0,1fr)_minmax(0,1.6fr)_130px_minmax(0,1fr)_92px]';
const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs';
const PER = [['stone', 'Stone'], ['ct', 'Carat'], ['piece', 'Piece of jewellery']];
const PER_L = { stone: 'per stone', ct: 'per carat', piece: 'per piece' };
const range = (bands, k) => {
  const v = bands.map((b) => num(b[k])), lo = Math.min(...v), hi = Math.max(...v);
  return !v.length ? '—' : lo === hi ? inr(lo) : `${inr(lo)} – ${inr(hi)}`;
};
const moved = (v, pct) => (v === '' || v == null ? v : Math.round(num(v) * (1 + pct / 100) * 100) / 100); // to the paisa

function StyleEditor({ M, set, i, onRemove, onDone }) {
  const s = M.stones.settings[i], b = ['stones', 'settings', i];
  return (
    <div className="mt-2 p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <Grid>
        <Field label="Style name"><NameIn M={M} set={set} kind="settings" index={i} /></Field>
        <Field label="Charged per"><Sel value={s.per} onChange={(v) => set([...b, 'per'], v)} options={PER} /></Field>
        <Field label="What it is"><TextIn value={s.desc || ''} onChange={(v) => set([...b, 'desc'], v)} /></Field>
      </Grid>
      <Table head={['Stones up to (ct each)', 'Charge ₹', 'Your cost ₹', '']}>
        {s.bands.map((x, j) => (
          <tr key={j}>
            <td><NumIn className="!w-28" aria-label="Stones up to, carat each" value={x.to} onChange={(v) => set([...b, 'bands', j, 'to'], v)} /></td>
            <td><NumIn className="!w-28" aria-label="Charge" value={x.charge} onChange={(v) => set([...b, 'bands', j, 'charge'], v)} /></td>
            <td><NumIn className="!w-28" aria-label="Your cost" value={x.cost} onChange={(v) => set([...b, 'bands', j, 'cost'], v)} /></td>
            <td><DelBtn onClick={() => set([...b, 'bands'], s.bands.filter((_, y) => y !== j))} /></td>
          </tr>
        ))}
      </Table>
      <AddBtn onClick={() => set([...b, 'bands'], [...s.bands, { to: 99, charge: 0, cost: 0 }])}>Add size band</AddBtn>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400" onClick={() => window.confirm(`Delete the ${s.name} style? It is only removed for good when you save.`) && onRemove()}><Trash2 size={14} /> Delete style</button>
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

function BulkBar({ count, onApply, onDone }) {
  const [pct, setPct] = useState('');
  const [what, setWhat] = useState('charge');
  const n = Number(pct), good = pct.trim() !== '' && Number.isFinite(n) && n !== 0 && n >= -100;
  return (
    <section aria-label="Change selected styles" className="glass-panel sticky top-16 lg:top-2 z-20 mt-3 p-4 !border-gold-400/60 shadow-lg">
      <div className="flex flex-wrap items-end gap-3">
        <b className="text-obsidian-50 w-full lg:w-auto lg:self-center lg:mr-auto" aria-live="polite">{count} styles selected</b>
        <Field label="Change"><Sel value={what} onChange={setWhat} options={[['charge', 'Charge'], ['cost', 'Your cost'], ['both', 'Charge and cost']]} /></Field>
        <Field label="By %"><input className="input-glass !w-36" value={pct} placeholder="10 or -5" onChange={(e) => setPct(e.target.value)} /></Field>
        <button type="button" className={`${SMALL_BTN} !min-h-[44px]`} disabled={!good} onClick={() => { onApply(what === 'both' ? ['charge', 'cost'] : [what], n); setPct(''); }}>Apply</button>
        <button type="button" className={`${SMALL_BTN} !min-h-[44px]`} onClick={onDone}>Done</button>
      </div>
    </section>
  );
}

export default function SettingStyles({ M, set }) {
  const [open, setOpen] = useState(null);
  const [ticked, setTicked] = useState([]);
  const L = M.stones.settings, write = (list) => set(['stones', 'settings'], list);
  const tick = (list) => { setTicked(list); if (list.length > 1) setOpen(null); };
  const change = (keys, pct) => write(L.map((s, i) => (!ticked.includes(i) ? s : { ...s, bands: s.bands.map((b) => ({ ...b, ...Object.fromEntries(keys.map((k) => [k, moved(b[k], pct)])) })) })));
  const add = () => { write([...L, { name: freshName(L, 'New setting'), per: 'stone', desc: '', bands: [{ to: 99, charge: 0, cost: 0 }] }]); setTicked([]); setOpen(L.length); };
  return (
    <>
      <SelectAll label="Select all styles" note="Tick two or more to raise or lower their charges together" total={L.length} count={ticked.length} onChange={(all) => tick(all ? L.map((_, i) => i) : [])} />
      {ticked.length > 1 && <BulkBar count={ticked.length} onDone={() => setTicked([])} onApply={change} />}
      <div className="mt-2 rounded-xl border border-white/10">
        <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true"><span /><span>Style</span><span>What it is</span><span>Charge</span><span>Your cost</span><span /></div>
        <ul className="text-sm">
          {L.map((s, i) => (
            <li key={i} className={`border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-1.5 ${ticked.includes(i) ? 'bg-gold-400/5' : ''}`}>
              <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS}`}>
                <input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`Select ${s.name}`} checked={ticked.includes(i)} onChange={(e) => tick(e.target.checked ? [...ticked, i] : ticked.filter((x) => x !== i))} />
                <b className="flex-1 lg:flex-none text-obsidian-100">{s.name}</b>
                <span className="w-full lg:w-auto text-obsidian-400">{s.desc}</span>
                <span className="text-obsidian-100 tabular-nums">{range(s.bands, 'charge')} <span className="lg:block text-xs text-obsidian-400">{PER_L[s.per]}</span></span>
                <span className="flex-1 lg:flex-none text-obsidian-300 tabular-nums"><span className="lg:hidden">cost </span>{range(s.bands, 'cost')}</span>
                <button type="button" aria-expanded={open === i} aria-label={`${open === i ? 'Close' : 'Edit'} ${s.name}`} onClick={() => { setOpen(open === i ? null : i); if (ticked.length > 1) setTicked([]); }} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open === i ? 'Close' : 'Edit'}</button>
              </div>
              {open === i && <StyleEditor M={M} set={set} i={i} onDone={() => setOpen(null)} onRemove={() => { write(L.filter((_, x) => x !== i)); setOpen(null); setTicked([]); }} />}
            </li>
          ))}
        </ul>
      </div>
      <AddBtn onClick={add}>Add setting style</AddBtn>
    </>
  );
}
