// Metals: one line per metal. Purities, colours and plating open inside the metal being edited.
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { BIS } from '@luxe/shared/pricing/defaults';
import { inr } from '../../../services/pricingEngineService';
import { Card, Fold, Grid, Field, TextIn, NumIn, num, Sel, Check, ListEditor, AddBtn, DelBtn, Table, Tag, uid } from './ui';
import { rateOf } from './RatesSection';

const COLS = 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1.6fr)_minmax(0,1.2fr)_92px]';
const UNIT_L = { g: 'per gram', '10g': 'per 10 g', kg: 'per kg' };

function MetalEditor({ M, set, i, onRemove, onDone }) {
  const [fold, setFold] = useState('purities');
  const [advanced, setAdvanced] = useState(false);
  const toggle = (k) => setFold(fold === k ? null : k);
  const m = M.metals[i], b = ['metals', i], plating = m.plating || [];
  const missing = (BIS[m.id] || []).filter((x) => !m.purities.some((p) => p.k === x[0]));
  const noDensity = m.purities.filter((p) => !num(p.dens)).map((p) => p.k);
  // the first purity of a new metal becomes its base: without one no price can be worked out
  const addPurity = (p) => set(b, { ...m, base: m.base || p.k, purities: [...m.purities, { use: 'jewellery', adj: 0, ...p }].sort((x, y) => y.pct - x.pct) });
  return (
    <div className="mt-2 p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <Grid cols="md:grid-cols-4">
        <Field label="Metal name"><TextIn value={m.name} onChange={(v) => set([...b, 'name'], v)} /></Field>
        <Field label="Short code (SKU)"><TextIn value={m.code} onChange={(v) => set([...b, 'code'], v)} /></Field>
        <Field label="Rate is quoted"><Sel value={m.unit} onChange={(v) => set([...b, 'unit'], v)} options={Object.entries(UNIT_L)} /></Field>
        <Field label="Today's rate is for" hint="Other purities are worked out from it"><Sel value={m.base} onChange={(v) => set([...b, 'base'], v)} options={m.purities.length ? m.purities.map((p) => p.k) : [['', 'Add a purity first']]} /></Field>
      </Grid>
      <div className="mt-2"><Check checked={m.huid} onChange={(v) => set([...b, 'huid'], v)} label="HUID hallmark needed on every piece" /></div>
      <Fold title="Purities" summary={m.purities.map((p) => p.k).join(', ') || 'None'} open={fold === 'purities'} onToggle={() => toggle('purities')}>
        <Table head={['Purity', 'Pure %', 'Used for', 'Adjust %', { t: 'Selling /g', r: 1 }, '']}>
          {m.purities.map((p, j) => {
            const r = rateOf(M, m.id, p.k), pb = [...b, 'purities', j];
            return (
              <tr key={j}>
                <td className="font-semibold">{m.base === p.k ? p.k : <TextIn className="!w-20" aria-label="Purity name" value={p.k} onChange={(v) => set([...pb, 'k'], v)} />}</td>
                <td><NumIn className="!w-20" aria-label={`${p.k} pure %`} value={p.pct} onChange={(v) => set([...pb, 'pct'], v)} /></td>
                <td><Sel className="!w-32" aria-label={`${p.k} used for`} value={p.use} onChange={(v) => set([...pb, 'use'], v)} options={[['jewellery', 'Jewellery'], ['coins', 'Coins, bars']]} /></td>
                <td><NumIn className="!w-20" aria-label={`${p.k} rate adjustment`} value={p.adj} onChange={(v) => set([...pb, 'adj'], v)} /></td>
                <td className="text-right tabular-nums">{r ? inr(r.sell, 2) : '—'}</td>
                <td>{p.k === m.base ? <Tag tone="gold">Rate typed</Tag> : <DelBtn onClick={() => set([...b, 'purities'], m.purities.filter((_, x) => x !== j))} />}</td>
              </tr>
            );
          })}
        </Table>
        <div className="flex flex-wrap gap-2">
          {missing.map(([k, fine, pct, dens]) => <button key={k} type="button" className="btn-glass !px-3 !py-2 text-xs mt-3" onClick={() => addPurity({ k, fine, pct, dens })}>+ BIS {k}</button>)}
          <AddBtn onClick={() => addPurity({ k: 'New', fine: 0, pct: 0, dens: 0 })}>Custom purity</AddBtn>
        </div>
        {m.purities.length > 0 && (
          <Fold title="Advanced: density" open={advanced} onToggle={() => setAdvanced(!advanced)}
            summary={noDensity.length ? <span className="text-amber-400">Missing for {noDensity.join(', ')}</span> : 'Used to work out the weight in other purities'}>
            <p className="text-xs text-obsidian-400">The same design weighs less in a lower purity: a 3 g ring in 18K is about 2.58 g in 14K. BIS purities come filled in; change these only if your alloy is different. Without a density the weight stays the same.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {m.purities.map((p, j) => <div key={j} className="w-28"><Field label={`${p.k} g/cm³`}><NumIn value={p.dens} onChange={(v) => set([...b, 'purities', j, 'dens'], v)} /></Field></div>)}
            </div>
          </Fold>
        )}
      </Fold>
      <Fold title="Colours" summary={m.colours.join(', ') || 'None'} open={fold === 'colours'} onToggle={() => toggle('colours')}>
        <ListEditor items={m.colours} onChange={(v) => set([...b, 'colours'], v)} placeholder="e.g. Two-tone" />
      </Fold>
      <Fold title="Plating charges" summary={plating.map((p) => `${p.colour || 'No colour'} ${inr(p.value)}${p.method === 'perG' ? '/g' : ''}`).join(', ') || 'None'} open={fold === 'plating'} onToggle={() => toggle('plating')}>
        <p className="text-xs text-obsidian-400">Added by itself whenever a product is in that colour.</p>
        {plating.length > 0 && (
          <Table head={['Colour', 'Charged', 'Charge ₹', 'Your cost ₹', '']}>
            {plating.map((p, j) => (
              <tr key={j}>
                <td><Sel className="!w-44" aria-label="Plated colour" value={p.colour} onChange={(v) => set([...b, 'plating', j, 'colour'], v)} options={[['', 'Pick a colour'], ...m.colours]} /></td>
                <td><Sel className="!w-36" aria-label="Charged" value={p.method} onChange={(v) => set([...b, 'plating', j, 'method'], v)} options={[['perG', '₹ per g'], ['flat', 'Flat per piece']]} /></td>
                <td><NumIn className="!w-24" aria-label="Charge" value={p.value} onChange={(v) => set([...b, 'plating', j, 'value'], v)} /></td>
                <td><NumIn className="!w-24" aria-label="Your cost" value={p.cost} onChange={(v) => set([...b, 'plating', j, 'cost'], v)} /></td>
                <td><DelBtn onClick={() => set([...b, 'plating'], plating.filter((_, x) => x !== j))} /></td>
              </tr>
            ))}
          </Table>
        )}
        <AddBtn onClick={() => set([...b, 'plating'], [...plating, { colour: '', method: 'perG', value: 0, cost: 0 }])}>Add plating</AddBtn>
      </Fold>
      <div className="mt-4 flex items-center justify-between gap-3">
        {i > 0 ? <button type="button" className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400" onClick={() => window.confirm(`Delete ${m.name}? It is only removed for good when you save.`) && onRemove()}><Trash2 size={14} /> Delete metal</button> : <span />}
        <button type="button" className="btn-glass !px-4 !py-2 text-xs" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

export default function Metals({ M, set }) {
  const [openId, setOpenId] = useState(null);
  const add = () => {
    const id = uid('m');
    set(['metals'], [...M.metals, { id, name: 'New metal', code: '', unit: 'g', huid: false, paused: false, base: '', rate: 0, updated: '', purities: [], colours: [], plating: [] }]);
    setOpenId(id);
  };
  return (
    <Card className="!overflow-clip">
      <p className="text-sm text-obsidian-400">You type one rate per metal in Today&apos;s rates; every purity here is worked out from it.</p>
      <div className="mt-3 rounded-xl border border-white/10">
        <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true"><span>Metal</span><span>Purities</span><span>Colours</span><span>Today's rate</span><span /></div>
        <ul className="text-sm">
          {M.metals.map((m, i) => {
            const open = openId === m.id;
            return (
              <li key={m.id} className="border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-1.5">
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS}`}>
                  <span className="w-full lg:w-auto"><b className="text-obsidian-100">{m.name || 'Unnamed metal'}</b> <span className="text-obsidian-400">{m.code}</span></span>
                  <span className="w-full lg:w-auto text-obsidian-300">{m.purities.map((p) => p.k).join(', ') || <span className="text-amber-400">No purities yet</span>}</span>
                  <span className="w-full lg:w-auto text-obsidian-300">{m.colours.join(', ') || <span className="text-amber-400">No colours yet</span>}{m.plating?.length > 0 && <span className="text-obsidian-400"> · plating charged</span>}</span>
                  <span className="flex-1 lg:flex-none tabular-nums text-obsidian-300">{m.base ? <>{m.base} {inr(m.rate)} <span className="text-xs text-obsidian-400">{UNIT_L[m.unit]}</span></> : '—'}</span>
                  <button type="button" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} ${m.name}`} onClick={() => setOpenId(open ? null : m.id)} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open ? 'Close' : 'Edit'}</button>
                </div>
                {open && <MetalEditor M={M} set={set} i={i} onDone={() => setOpenId(null)} onRemove={() => { set(['metals'], M.metals.filter((x) => x.id !== m.id)); setOpenId(null); }} />}
              </li>
            );
          })}
        </ul>
      </div>
      <AddBtn onClick={add}>Add metal</AddBtn>
    </Card>
  );
}
