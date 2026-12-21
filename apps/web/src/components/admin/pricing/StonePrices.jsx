// Stone prices: pick a stone, then one line per size group. Only the opened group shows its price table.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, FileSpreadsheet, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { createEngine } from '@luxe/shared/pricing/engine';
import { inr } from '../../../services/pricingEngineService';
import { groupLabel } from './StoneMakingSections';
import { Card, Chips, Field, Grid, NumIn, Sel, Table, Note, uid, num } from './ui';

const COLS = 'lg:grid-cols-[24px_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1fr)_92px]';
const SMALL_BTN = 'btn-glass !px-4 !py-2 text-xs';
const TEXT_BTN = 'text-xs font-semibold underline underline-offset-4 min-h-[32px] px-1 disabled:opacity-40 disabled:no-underline';
const rupee = (v) => Math.round(v); // supplier costs are kept to the rupee
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const span = (list) => {
  if (!list.length) return '—';
  const lo = Math.min(...list), hi = Math.max(...list);
  return lo === hi ? inr(lo) : `${inr(lo)} – ${inr(hi)}`;
};

const findRow = (M, st, shape, q, g) => M.stones.rows.find((r) => r.st === st && r.shape === shape && r.q === q && r.g === g);

/** Returns the price rows with each { st, shape, q, g, cost } written in; an empty cost removes that price. */
function withCosts(rows, changes) {
  const key = (r) => [r.st, r.shape, r.q, r.g].join('|');
  const next = new Map(rows.map((r) => [key(r), r]));
  for (const c of changes) {
    const k = key(c), old = next.get(k);
    if (c.cost === '') next.delete(k);
    else next.set(k, old ? { ...old, cost: c.cost } : { id: uid('r'), mk: '', ...c });
  }
  return [...next.values()];
}

/** The cost table of one size group. Empty boxes show the price worked out from Round, when there is one. */
function PriceTable({ E, t, g, shape, showSell, onCost }) {
  const cell = (q) => {
    const own = findRow(E.M, t.id, shape, q, g.id), rate = E.stoneRate(t.id, shape, q, g.id), typed = own && num(own.cost);
    return (
      <div className="inline-block">
        <NumIn className={`!w-24 !min-h-[38px] !py-1.5 !px-2.5 text-right text-sm ${rate ? '' : '!border-amber-500/60'}`} aria-label={`${q} cost`} value={typed ? own.cost : ''} placeholder={rate ? String(rupee(rate.cost)) : 'No price'} onChange={(v) => onCost(q, v)} />
        {showSell && <div className="text-xs text-obsidian-400 mt-0.5 tabular-nums">{rate ? inr(rate.sell) : '—'}</div>}
      </div>
    );
  };
  if (t.family !== 'gemstone' && !g.melee) {
    return (
      <Table head={['Clarity', ...t.colour.map((co) => ({ t: co, r: 1 }))]}>
        {t.clarity.map((c) => <tr key={c}><th scope="row" className="px-3 text-left font-semibold">{c}</th>{t.colour.map((co) => <td key={co} className="text-right !px-2 !py-1.5 !border-t-0">{cell(`${c}-${co}`)}</td>)}</tr>)}
      </Table>
    );
  }
  return (
    <div className="flex flex-wrap gap-4 mt-3">
      {E.qualities(t, g).map((q) => <div key={q}><div className="text-sm font-semibold text-obsidian-100 mb-1">{q}</div>{cell(q)}</div>)}
    </div>
  );
}

/** Works out a whole clarity × colour table from the cost of one grade. */
function FillForm({ t, onFill }) {
  const first = (list, want) => (list.includes(want) ? want : list[0]);
  const [c0, setC0] = useState(first(t.clarity, 'VS1'));
  const [co0, setCo0] = useState(first(t.colour, 'G'));
  const [base, setBase] = useState('');
  const [all, setAll] = useState('empty');
  const step = (kind, k) => num(t.steps?.[kind]?.[k]) || 100;
  const flat = [...t.clarity.filter((c) => !num(t.steps?.cl?.[c])), ...t.colour.filter((c) => !num(t.steps?.co?.[c]))];
  const go = () => {
    const costs = {};
    for (const c of t.clarity) for (const co of t.colour) costs[`${c}-${co}`] = rupee((num(base) * step('cl', c) * step('co', co)) / (step('cl', c0) * step('co', co0)));
    onFill(costs, all === 'all');
  };
  return (
    <>
      <p className="text-sm text-obsidian-400">Type the cost of one grade. The others are worked out from it.</p>
      <Grid cols="md:grid-cols-4">
        <Field label="Clarity"><Sel value={c0} onChange={setC0} options={t.clarity} /></Field>
        <Field label="Colour"><Sel value={co0} onChange={setCo0} options={t.colour} /></Field>
        <Field label={`Cost of ${c0}-${co0} ₹`}><input className="input-glass" inputMode="decimal" value={base} onChange={(e) => setBase(e.target.value)} /></Field>
        <Field label="Fill"><Sel value={all} onChange={setAll} options={[['empty', 'Only empty boxes'], ['all', 'All boxes (overwrite)']]} /></Field>
      </Grid>
      {flat.length > 0 && <Note tone="warn">No price step is set for {flat.join(', ')}, so no difference is added for {flat.length === 1 ? 'it' : 'them'}. Check those boxes after filling.</Note>}
      <button type="button" className={`${SMALL_BTN} mt-3`} disabled={!(Number(base) > 0)} onClick={go}>Fill prices</button>
    </>
  );
}

function CopyForm({ targets, onCopy }) {
  const [to, setTo] = useState([]);
  const [pct, setPct] = useState('100');
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3">
        <span className="text-sm font-semibold text-obsidian-100">Copy to</span>
        <button type="button" className={TEXT_BTN} disabled={to.length === targets.length} onClick={() => setTo(targets.map(([id]) => id))}>Select all</button>
        <button type="button" className={TEXT_BTN} disabled={!to.length} onClick={() => setTo([])}>Clear</button>
      </div>
      <Chips all={targets} on={to} onChange={setTo} />
      <div className="flex flex-wrap items-end gap-3 mt-3">
        <Field label="At % of these costs"><input className="input-glass !w-32" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} /></Field>
        <button type="button" className={`${SMALL_BTN} !min-h-[46px]`} disabled={!to.length || !(Number(pct) > 0)} onClick={() => onCopy(to, Number(pct) / 100)}>Copy to {to.length || ''} {to.length === 1 ? 'group' : 'groups'}</button>
      </div>
      <p className="text-xs text-obsidian-400 mt-2">Prices already in those groups are replaced for the same grades.</p>
    </>
  );
}

function GroupEditor({ E, t, g, shape, targets, writeCosts, onDone }) {
  const [tool, setTool] = useState(null);
  const [showSell, setShowSell] = useState(false);
  const qs = E.qualities(t, g), isGrid = t.family !== 'gemstone' && !g.melee;
  const own = qs.map((q) => findRow(E.M, t.id, shape, q, g.id)).filter((r) => r && num(r.cost));
  const at = (q, gid, cost) => ({ st: t.id, shape, q, g: gid, cost });
  const fill = (costs, overwrite) => {
    const list = qs.filter((q) => overwrite || !own.some((r) => r.q === q)).map((q) => at(q, g.id, costs[q]));
    writeCosts(list, 'filled'); setTool(null);
  };
  const copy = (ids, k) => { writeCosts(ids.flatMap((id) => own.map((r) => at(r.q, id, rupee(num(r.cost) * k)))), 'copied'); setTool(null); };
  const tools = [isGrid && ['fill', 'Fill from one cost'], targets.length > 0 && own.length > 0 && ['copy', 'Copy to other groups']].filter(Boolean);
  return (
    <div className="mt-2 p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02]">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <span className="text-sm text-obsidian-300">Your cost, ₹ per {t.per === 'piece' ? 'piece' : 'carat'}</span>
        <label className="inline-flex items-center gap-2 min-h-[40px] text-sm text-obsidian-200 cursor-pointer">
          <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={showSell} onChange={(e) => setShowSell(e.target.checked)} /> Show selling prices
        </label>
      </div>
      {qs.length ? <PriceTable E={E} t={t} g={g} shape={shape} showSell={showSell} onCost={(q, v) => writeCosts([at(q, g.id, v === 0 ? '' : v)])} />
        : <Note tone="warn">No grades chosen for {t.name}. <Link className="underline" to="/admin/pricing?tab=stones&part=types">Choose them in Stone types</Link></Note>}
      {shape !== 'Round' && <p className="text-xs text-obsidian-400 mt-2">Grey numbers come from the Round price. Type a cost to give {shape} its own price.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <span className="flex flex-wrap gap-2">
          {tools.map(([k, label]) => (
            <button key={k} type="button" aria-expanded={tool === k} className={SMALL_BTN} onClick={() => setTool(tool === k ? null : k)}>{label} <ChevronDown size={12} className={`transition-transform ${tool === k ? 'rotate-180' : ''}`} /></button>
          ))}
        </span>
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
      {tool && <div className="mt-4 pt-4 border-t border-white/10">{tool === 'fill' ? <FillForm t={t} onFill={fill} /> : <CopyForm targets={targets} onCopy={copy} />}</div>}
    </div>
  );
}

/** Raises or lowers every price in the ticked size groups by the same percentage. */
function BulkEditor({ count, prices, shape, onApply, onDone }) {
  const [pct, setPct] = useState('');
  const n = Number(pct), ok = pct.trim() !== '' && Number.isFinite(n) && n !== 0 && n > -100;
  return (
    <section aria-label="Change selected size groups" className="glass-panel sticky top-16 lg:top-2 z-20 max-h-[75vh] overflow-y-auto mt-3 p-4 !border-gold-400/60 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <b className="text-obsidian-50" aria-live="polite">{count} size {count === 1 ? 'group' : 'groups'} selected</b>
        <button type="button" className={SMALL_BTN} onClick={onDone}>Done</button>
      </div>
      {prices ? (
        <div className="flex flex-wrap items-end gap-3 mt-3">
          <Field label="Change cost by %"><input className="input-glass !w-36" value={pct} placeholder="5 or -5" onChange={(e) => setPct(e.target.value)} /></Field>
          <button type="button" className={`${SMALL_BTN} !min-h-[46px]`} disabled={!ok} onClick={() => { onApply(1 + n / 100); setPct(''); }}>{n < 0 ? 'Lower' : 'Raise'} {prices} {prices === 1 ? 'price' : 'prices'}</button>
        </div>
      ) : <p className="text-sm text-obsidian-400 mt-3">{shape === 'Round' ? 'These groups have no prices yet.' : `These groups have no prices of their own for ${shape}. They follow Round, so change Round instead.`}</p>}
    </section>
  );
}

function CsvPanel({ M, E, t, set }) {
  const G = M.stones;
  const [csv, setCsv] = useState('');
  const load = () => {
    const changes = []; let bad = 0;
    for (const line of csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
      const [stone = '', shape = '', q = '', from = '', cost = ''] = line.split(',').map((x) => x.trim());
      if (/^stone$/i.test(stone)) continue;
      const st = G.types.find((x) => x.name.toLowerCase() === stone.toLowerCase() || x.id === stone);
      const sh = G.shapes.find((x) => x.name.toLowerCase() === shape.toLowerCase());
      const g = st && from !== '' && E.groupsOf(st.family).find((x) => Math.abs(num(x.from) - num(from)) < 1e-6);
      if (!sh || !g || !E.qualities(st, g).includes(q) || !(num(cost) > 0)) { bad++; continue; }
      changes.push({ st: st.id, shape: sh.name, q, g: g.id, cost: num(cost) });
    }
    if (changes.length) set(['stones', 'rows'], withCosts(G.rows, changes));
    const skipped = bad ? `, ${count(bad, 'line')} skipped (unknown stone, shape, grade or size)` : '';
    if (changes.length) toast.success(`${count(changes.length, 'price')} imported${skipped}. Save to apply them`); else toast.error(`Nothing imported${skipped}`);
  };
  const show = () => {
    const from = Object.fromEntries(E.groupsOf(t.family).map((g) => [g.id, g.from]));
    setCsv(['stone,shape,quality,group_from_ct,cost', ...G.rows.filter((r) => r.st === t.id && r.g in from).map((r) => [t.name, r.shape, r.q, from[r.g], r.cost].join(','))].join('\n'));
  };
  return (
    <div className="mt-3 p-4 lg:p-5 rounded-xl border border-white/10">
      <p className="text-sm text-obsidian-400 mb-3">Paste a supplier list with the columns stone, shape, quality, group_from_ct, cost. Matching prices are replaced.</p>
      <textarea className="input-glass min-h-[120px] font-mono text-xs" aria-label="Price list as CSV" placeholder="stone,shape,quality,group_from_ct,cost" value={csv} onChange={(e) => setCsv(e.target.value)} />
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className={SMALL_BTN} disabled={!csv.trim()} onClick={load}>Import prices</button>
        <button type="button" className={SMALL_BTN} onClick={show}>Show {t.name} prices</button>
      </div>
    </div>
  );
}

export default function StonePrices({ M, set }) {
  const G = M.stones, E = useMemo(() => createEngine(M), [M]);
  const [params] = useSearchParams();
  const [stoneId, setStoneId] = useState(params.get('stone') || G.types.find((x) => x.on)?.id);
  const [shapePick, setShape] = useState('Round');
  const [openId, setOpenId] = useState(null);
  const [ticked, setTicked] = useState([]);
  const [csvOpen, setCsvOpen] = useState(false);
  const missing = useMemo(() => Object.fromEntries(G.types.map((x) => [x.id, E.groupsOf(x.family).reduce((a, g) => a + E.qualities(x, g).filter((q) => !E.stoneRate(x.id, 'Round', q, g.id)).length, 0)])), [E, G.types]);
  const t = G.types.find((x) => x.id === stoneId) || G.types[0];
  if (!t) return <Note tone="warn">Add a stone type first.</Note>;
  const shape = G.shapes.some((s) => s.name === shapePick) ? shapePick : 'Round';
  const gs = E.groupsOf(t.family), picked = gs.filter((g) => ticked.includes(g.id)), allTicked = gs.length > 0 && picked.length === gs.length;
  const ownRows = (ids) => G.rows.filter((r) => r.st === t.id && r.shape === shape && ids.includes(r.g) && num(r.cost));
  const writeCosts = (changes, done) => {
    if (changes.length) set(['stones', 'rows'], withCosts(G.rows, changes));
    if (done) toast.success(changes.length ? `${count(changes.length, 'price')} ${done}. Save to apply them` : 'Every box already has a price');
  };
  const tick = (ids) => { setTicked(ids); if (ids.length) setOpenId(null); };
  const pick = (id) => { setStoneId(id); setOpenId(null); setTicked([]); };
  return (
    <Card className="!overflow-clip">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Stone">
        {G.types.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === t.id} onClick={() => pick(x.id)}
            className={`min-h-[40px] px-4 rounded-full border text-sm font-medium transition ${x.id === t.id ? 'bg-gold-400/15 border-gold-400/60 text-gold-300' : 'border-white/10 text-obsidian-300 hover:border-white/25'}`}>
            {x.name}{x.on ? '' : ' (off)'}{missing[x.id] > 0 && <span className="ml-2 text-xs text-amber-400">{missing[x.id]} missing</span>}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3 mt-4">
        <Field label="Shape"><Sel className="!w-64 max-w-full" value={shape} onChange={(v) => { setShape(v); setTicked([]); }} options={G.shapes.map((s) => [s.name, s.name === 'Round' ? 'Round' : `${s.name} (${s.pct}% of Round)`])} /></Field>
        <button type="button" aria-expanded={csvOpen} className={SMALL_BTN} onClick={() => setCsvOpen((v) => !v)}><FileSpreadsheet size={14} /> Import or export</button>
      </div>
      {csvOpen && <CsvPanel M={M} E={E} t={t} set={set} />}
      {!gs.length ? <Note tone="warn">There are no size groups for this stone yet. <Link className="underline" to="/admin/pricing?tab=stones&part=groups">Add size groups</Link></Note> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-3 mt-4">
            <label className="inline-flex items-center gap-2 min-h-[40px] text-sm text-obsidian-200 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 accent-gold-600" checked={allTicked} ref={(el) => { if (el) el.indeterminate = picked.length > 0 && !allTicked; }} onChange={() => tick(allTicked ? [] : gs.map((g) => g.id))} />
              Select all size groups
            </label>
            <span className="text-xs text-obsidian-400">₹ per {t.per === 'piece' ? 'piece' : 'carat'} · markup {num(t.markup)}%</span>
          </div>
          {picked.length > 0 && <BulkEditor count={picked.length} prices={ownRows(ticked).length} shape={shape} onDone={() => setTicked([])} onApply={(k) => writeCosts(ownRows(ticked).map((r) => ({ st: r.st, shape: r.shape, q: r.q, g: r.g, cost: rupee(num(r.cost) * k) })), 'changed')} />}
          <div className="mt-2 rounded-xl border border-white/10">
            <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true">
              <span /><span>Stone size</span><span>Your cost</span><span>Selling price</span><span>Prices</span><span />
            </div>
            <ul className="text-sm">
              {gs.map((g) => {
                const label = groupLabel(M, t.family, g), open = openId === g.id, qs = E.qualities(t, g);
                const rates = qs.map((q) => E.stoneRate(t.id, shape, q, g.id)).filter(Boolean), gap = qs.length - rates.length;
                return (
                  <li key={g.id} className={`border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-1.5 ${ticked.includes(g.id) ? 'bg-gold-400/5' : ''}`}>
                    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS}`}>
                      <input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`Select ${label}`} checked={ticked.includes(g.id)} onChange={(e) => tick(e.target.checked ? [...ticked, g.id] : ticked.filter((x) => x !== g.id))} />
                      <b className="flex-1 lg:flex-none text-obsidian-100">{label}</b>
                      <span className="w-full lg:w-auto tabular-nums text-obsidian-200"><span className="lg:hidden text-obsidian-400">Cost </span>{span(rates.map((r) => r.cost))}</span>
                      <span className="w-full lg:w-auto tabular-nums text-obsidian-200"><span className="lg:hidden text-obsidian-400">Sells </span>{span(rates.map((r) => r.sell))}</span>
                      <span className={`flex-1 lg:flex-none ${gap || !qs.length ? 'text-amber-400 font-medium' : 'text-obsidian-400'}`}>{!qs.length ? 'No grades chosen' : gap ? `${gap} of ${qs.length} missing` : `All ${qs.length} filled`}</span>
                      <button type="button" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} ${label}`} onClick={() => { setOpenId(open ? null : g.id); setTicked([]); }} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open ? 'Close' : 'Edit'}</button>
                    </div>
                    {open && <GroupEditor key={`${t.id}${shape}`} E={E} t={t} g={g} shape={shape} writeCosts={writeCosts} onDone={() => setOpenId(null)} targets={gs.filter((x) => x.id !== g.id && !!x.melee === !!g.melee).map((x) => [x.id, groupLabel(M, t.family, x)])} />}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </Card>
  );
}
