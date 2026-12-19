// Making & charges → Charge rules: a compact list; Edit opens one rule at a time.
import { useMemo, useState } from 'react';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createEngine } from '@luxe/shared/pricing/engine';
import { inr } from '../../../services/pricingEngineService';
import { Grid, Field, TextIn, NumIn, Sel, Chips, AddBtn, DelBtn, Table, Tag, Note, uid, num } from './ui';

const METHODS = [['slab', 'By weight (₹ per g)'], ['perG', '₹ per gram of metal'], ['pct', '% of metal value'], ['flat', 'Flat ₹ per piece']];
const COLS = 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.4fr)_minmax(0,1.3fr)_80px_32px_92px]';
const NO_LIMIT = 9999; // stored weight of the last slab: "everything above"

const jewelleryPurities = (m) => m.purities.filter((p) => p.use === 'jewellery');
const metalOf = (purityKey) => purityKey.split(':')[0];
const purityKeys = (M, metalIds) => M.metals.filter((m) => metalIds.includes(m.id)).flatMap((m) => jewelleryPurities(m).map((p) => `${m.id}:${p.k}`));
// The metals a rule is for. Stored empty means every metal, unless its purities already name some.
const metalsOf = (M, r) => {
  if (r.metals.length) return r.metals;
  return r.purities.length ? [...new Set(r.purities.map(metalOf))] : M.metals.map((m) => m.id);
};
// "Everything ticked" is stored as an empty list, so metals and purities added later are included.
const scopeOf = (M, metals, purities) => ({
  metals: metals.length === M.metals.length ? [] : metals,
  purities: purityKeys(M, metals).every((k) => purities.includes(k)) ? [] : purities,
});
const sortedSlabs = (r) => (r.slabs || []).slice().sort((a, b) => num(a.upto) - num(b.upto));
const listed = (names, max = 3) => (names.length > max ? `${names.slice(0, max).join(', ')} +${names.length - max} more` : names.join(', '));

function metalText(M, r) {
  const ids = metalsOf(M, r);
  return M.metals.filter((m) => ids.includes(m.id)).map((m) => {
    const ks = r.purities.filter((k) => metalOf(k) === m.id).map((k) => k.slice(m.id.length + 1));
    return ks.length ? `${m.name} ${ks.join('/')}` : m.name;
  }).join(', ');
}
const typeText = (M, r) => (r.types.length ? listed(M.cats.filter((c) => r.types.includes(c.id)).map((c) => c.name)) : 'All types');

function chargeText(r) {
  if (r.method === 'perG') return `${inr(r.perG)} per g`;
  if (r.method === 'pct') return `${num(r.pct)}% of metal value`;
  if (r.method === 'flat') return `${inr(r.flat)} per piece`;
  const L = sortedSlabs(r);
  if (L.length < 2) return `${inr(L[0]?.rate)} per g`;
  return `${inr(L[0].rate)} → ${inr(L[L.length - 1].rate)} per g, by weight`;
}
function hasCharge(r) {
  if (num(r.min) > 0) return true;
  return r.method === 'slab' ? (r.slabs || []).some((s) => num(s.rate) > 0) : num(r[r.method]) > 0;
}

// Runs the real engine over every metal, purity and type, so the warnings match what products get.
function checkRules(M) {
  const E = createEngine(M), uncovered = [], ties = new Map();
  for (const m of M.metals) for (const p of jewelleryPurities(m)) for (const c of M.cats) {
    const { r, tied } = E.ruleFor(c.id, m.id, p.k);
    const label = `${m.name} ${p.k} ${c.name}`;
    if (!r) uncovered.push(label);
    else if (tied.length) {
      const key = [r.id, ...tied.map((x) => x.id)].join('|');
      if (!ties.has(key)) ties.set(key, { winner: r.name, others: tied.map((x) => x.name), where: [] });
      ties.get(key).where.push(label);
    }
  }
  return { uncovered, ties: [...ties.values()] };
}

const Group = ({ title, children }) => (
  <div className="mt-5 first:mt-0">
    <h3 className="text-sm font-semibold text-obsidian-100">{title}</h3>
    {children}
  </div>
);

const Ticks = ({ label, options, on, onChange }) => (
  <div className="mt-3"><div className="text-xs text-obsidian-400">{label}</div><Chips all={options} on={on} onChange={onChange} /></div>
);

// Types are a long list, so it opens only when the rule is for some of them.
// Switching to "All types" and back brings the earlier picks back.
function TypePicker({ options, on, onChange }) {
  const [choosing, setChoosing] = useState(on.length > 0);
  const [last, setLast] = useState(on);
  const pick = (some) => {
    if (some === choosing) return;
    setChoosing(some);
    if (some) onChange(last);
    else { setLast(on); onChange([]); }
  };
  return (
    <div className="mt-3">
      <Ticks label="Jewellery type" options={[[false, 'All types'], [true, 'Only some…']]} on={[choosing]} onChange={(v) => pick(v.length ? v[v.length - 1] : choosing)} />
      {choosing && (
        <div className="mt-2 pl-3 border-l-2 border-gold-400/30">
          <Chips all={options} on={on} onChange={onChange} />
          {!on.length && <p className="text-xs text-obsidian-500 mt-2">Nothing ticked yet, so it still applies to all.</p>}
        </div>
      )}
    </div>
  );
}

function Slabs({ r, onChange }) {
  const L = sortedSlabs(r);
  // Keeps them in weight order with the last one open-ended, which is how the engine charges it.
  const write = (rows) => {
    const last = rows[rows.length - 1];
    const rest = rows.slice(0, -1).sort((a, b) => num(a.upto) - num(b.upto));
    onChange(last ? [...rest, { ...last, upto: Math.max(NO_LIMIT, ...rest.map((s) => num(s.upto))) }] : []);
  };
  const edit = (j, k, v) => write(L.map((s, x) => (x === j ? { ...s, [k]: v } : s)));
  const add = () => {
    if (!L.length) return write([{ upto: NO_LIMIT, rate: 0 }]);
    const last = L[L.length - 1], prev = L[L.length - 2];
    return write([...L.slice(0, -1), { upto: num(prev?.upto) + 5, rate: last.rate }, last]);
  };
  return (
    <div className="max-w-xl">
      <Table head={['Piece weight', 'Making ₹ per g', '']}>
        {L.map((s, j) => (
          <tr key={j}>
            <td className="whitespace-nowrap">
              {j === L.length - 1 ? <span className="text-obsidian-200">{j ? `Above ${num(L[j - 1].upto)} g` : 'Any weight'}</span> : (
                <span className="inline-flex items-center gap-2">Up to <NumIn className="!w-20" aria-label={`Slab ${j + 1} weight in grams`} value={s.upto} onChange={(v) => edit(j, 'upto', v)} /> g</span>
              )}
            </td>
            <td><NumIn className="!w-28" aria-label={`Slab ${j + 1} making per gram`} value={s.rate} onChange={(v) => edit(j, 'rate', v)} /></td>
            <td className="text-right">{L.length > 1 && <DelBtn label="Remove slab" confirm={false} onClick={() => write(L.filter((_, x) => x !== j))} />}</td>
          </tr>
        ))}
      </Table>
      <AddBtn onClick={add}>Add weight slab</AddBtn>
    </div>
  );
}

function RuleEditor({ M, r, change, onRemove, onDone }) {
  const [advanced, setAdvanced] = useState(false);
  const metals = metalsOf(M, r);
  const allPurities = purityKeys(M, metals);
  const purities = r.purities.length ? r.purities : allPurities;
  const purityName = (k) => `${M.metals.find((m) => m.id === metalOf(k))?.name} ${k.slice(metalOf(k).length + 1)}`;
  // Once purities are ticked, a metal with none ticked can never match.
  const leftOut = M.metals.filter((m) => metals.includes(m.id) && !purities.some((k) => metalOf(k) === m.id)).map((m) => m.name).join(' or ');
  const setMetals = (v) => {
    if (!v.length) { toast.error('A rule needs at least one metal'); return; }
    const added = v.filter((id) => !metals.includes(id));
    change(scopeOf(M, v, [...purities.filter((k) => v.includes(metalOf(k))), ...purityKeys(M, added)]));
  };
  const setPurities = (v) => {
    if (!v.length) { toast.error('A rule needs at least one purity'); return; }
    change(scopeOf(M, metals.filter((id) => v.some((k) => metalOf(k) === id)), v));
  };
  const setMethod = (method) => change(method === 'slab' && !(r.slabs || []).length ? { method, slabs: [{ upto: NO_LIMIT, rate: num(r.perG) }] } : { method });
  return (
    <div className="p-4 lg:p-5 rounded-xl border border-gold-400/40 bg-white/[0.02] ">
      <Group title="Where it applies">
        <Grid cols="md:grid-cols-2"><Field label="Rule name"><TextIn value={r.name} onChange={(name) => change({ name })} /></Field></Grid>
        <Ticks label="Metal" options={M.metals.map((m) => [m.id, m.name])} on={metals} onChange={setMetals} />
        {allPurities.length > 1 && <Ticks label="Purity" options={allPurities.map((k) => [k, purityName(k)])} on={purities} onChange={setPurities} />}
        {leftOut && <Note tone="warn">No {leftOut} purity is ticked, so this rule will not apply to {leftOut}.</Note>}
        <TypePicker options={M.cats.map((c) => [c.id, c.name])} on={r.types} onChange={(types) => change({ types })} />
      </Group>
      <Group title="How much to charge">
        <Grid>
          <Field label="Charged"><Sel value={r.method} onChange={setMethod} options={METHODS} /></Field>
          {r.method === 'perG' && <Field label="Making ₹ per gram"><NumIn value={r.perG} onChange={(perG) => change({ perG })} /></Field>}
          {r.method === 'pct' && <Field label="Making % of metal value"><NumIn value={r.pct} onChange={(pct) => change({ pct })} /></Field>}
          {r.method === 'flat' && <Field label="Flat ₹ per piece"><NumIn value={r.flat} onChange={(flat) => change({ flat })} /></Field>}
          <Field label="Minimum making ₹"><NumIn value={r.min} onChange={(min) => change({ min })} /></Field>
        </Grid>
        {r.method === 'slab' && <Slabs r={r} onChange={(slabs) => change({ slabs })} />}
      </Group>
      <div className="mt-5 pt-3 border-t border-white/10">
        <button type="button" aria-expanded={advanced} onClick={() => setAdvanced((v) => !v)} className="inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-obsidian-200 hover:text-obsidian-50">
          <ChevronDown size={14} className={`transition-transform ${advanced ? 'rotate-180' : ''}`} /> Advanced: wastage, labour cost, tie-breaker
        </button>
        {advanced && (
          <Grid>
            <Field label="Wastage / VA %" hint="Of metal value. Blank uses the default"><NumIn value={r.wastage} placeholder={`Default ${M.settings.wastage}%`} onChange={(wastage) => change({ wastage })} /></Field>
            <Field label="Your labour cost %" hint="Of making. Used for margin only"><NumIn value={r.labour} onChange={(labour) => change({ labour })} /></Field>
            <Field label="Tie-breaker" hint="Higher wins when two rules match equally"><NumIn value={r.tie} onChange={(tie) => change({ tie })} /></Field>
          </Grid>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" onClick={() => { if (window.confirm(`Delete "${r.name}"? It is only removed for good when you save.`)) onRemove(); }} className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold text-obsidian-400 hover:text-ruby-400"><Trash2 size={14} /> Delete rule</button>
        <button type="button" className="btn-glass !px-5 !py-2 text-xs" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

function RuleFinder({ M }) {
  const [pick, setPick] = useState({});
  const m = M.metals.find((x) => x.id === pick.metal) || M.metals[0];
  const c = M.cats.find((x) => x.id === pick.type) || M.cats[0];
  const purities = m ? jewelleryPurities(m).map((p) => p.k) : [];
  const k = purities.includes(pick.purity) ? pick.purity : purities[0];
  const found = useMemo(() => (m && c && k ? createEngine(M).ruleFor(c.id, m.id, k) : null), [M, m, c, k]);
  if (!found) return null;
  const choose = (key) => (v) => setPick((x) => ({ ...x, [key]: v }));
  return (
    <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2 text-sm" data-testid="rule-finder">
      <span className="text-obsidian-300 mr-1">Which rule applies to</span>
      <Sel className="!w-auto !py-2" aria-label="Metal" value={m.id} onChange={choose('metal')} options={M.metals.map((x) => [x.id, x.name])} />
      <Sel className="!w-auto !py-2" aria-label="Purity" value={k} onChange={choose('purity')} options={purities} />
      <Sel className="!w-auto !py-2" aria-label="Jewellery type" value={c.id} onChange={choose('type')} options={M.cats.map((x) => [x.id, x.name])} />
      <span aria-live="polite" className="text-obsidian-200">→ {found.r ? <><b className="text-obsidian-50">{found.r.name}</b> · {chargeText(found.r)}</> : <b className="text-amber-400">No rule applies</b>}</span>
    </div>
  );
}

export default function MakingRules({ M, set }) {
  const rules = M.making.rules;
  const [openId, setOpenId] = useState(null);
  const { uncovered, ties } = useMemo(() => checkRules(M), [M]);
  const write = (next) => set(['making', 'rules'], next);
  const change = (id, patch) => write(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const add = () => {
    const id = uid('mk');
    write([...rules, { id, name: 'New making rule', metals: M.metals.slice(0, 1).map((m) => m.id), purities: [], types: [], method: 'perG', slabs: [], perG: 0, pct: 0, flat: 0, min: 0, wastage: '', labour: 55, tie: 0, on: true }]);
    setOpenId(id);
  };
  return (
    <>
      <p className="text-sm text-obsidian-400">When several rules match a piece, the most specific one is used: purity first, then jewellery type, then metal.</p>
      {uncovered.length > 0 && <Note tone="warn">No rule covers {listed(uncovered)}. Add a rule for it, or its making will be ₹0.</Note>}
      {ties.map((t) => <Note key={t.winner + t.others.join()} tone="warn">&ldquo;{t.winner}&rdquo; and &ldquo;{t.others.join('”, “')}&rdquo; match equally for {listed(t.where)}. &ldquo;{t.winner}&rdquo; is used because it is first in the list. Set a tie-breaker under Advanced to choose.</Note>)}
      <div className="mt-3 rounded-xl border border-white/10">
        <div className={`hidden lg:grid ${COLS} gap-x-4 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true">
          <span>Rule</span><span>Applies to</span><span>Making</span><span className="text-right">Minimum</span><span>On</span><span />
        </div>
        <ul className="text-sm">
          {rules.map((r) => {
            const open = openId === r.id, off = r.on === false;
            return (
              <li key={r.id} className="border-t border-white/5 first:border-t-0 lg:first:border-t px-3 py-3 lg:py-2">
                <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 lg:grid ${COLS} ${off ? 'opacity-60' : ''}`}>
                  <b className="w-full lg:w-auto text-obsidian-100">{r.name || 'Unnamed rule'}</b>
                  <span className="w-full lg:w-auto text-obsidian-300">{metalText(M, r)} · {typeText(M, r)}</span>
                  <span className="text-obsidian-200">{hasCharge(r) ? chargeText(r) : <Tag tone="warn">No charge set</Tag>}</span>
                  <span className="lg:text-right tabular-nums text-obsidian-300 lg:text-obsidian-200"><span className="lg:hidden">Minimum </span>{num(r.min) ? inr(r.min) : '—'}</span>
                  <label className="w-full lg:w-auto flex-1 inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`${r.name} is on`} checked={!off} onChange={(e) => change(r.id, { on: e.target.checked })} />
                    <span className="lg:hidden">On</span>
                  </label>
                  <button type="button" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} ${r.name}`} onClick={() => setOpenId(open ? null : r.id)} className="btn-glass !px-3 !py-2 text-xs justify-self-end"><Pencil size={12} /> {open ? 'Close' : 'Edit'}</button>
                </div>
                {open && <div className="mt-2"><RuleEditor M={M} r={r} change={(patch) => change(r.id, patch)} onDone={() => setOpenId(null)} onRemove={() => { write(rules.filter((x) => x.id !== r.id)); setOpenId(null); }} /></div>}
              </li>
            );
          })}
          {!rules.length && <li className="px-3 py-3 text-obsidian-500">No rules yet</li>}
        </ul>
      </div>
      <AddBtn onClick={add}>Add making rule</AddBtn>
      <RuleFinder M={M} />
    </>
  );
}
