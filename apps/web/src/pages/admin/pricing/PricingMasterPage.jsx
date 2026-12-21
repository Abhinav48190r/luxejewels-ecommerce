import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Save, RefreshCw } from 'lucide-react';
import { masterPanelSection } from '../../../config/adminNav';
import Loader from '../../../components/common/Loader';
import { useUnsavedGuard } from '../../../hooks/useUnsavedGuard';
import ErrorState from '../../../components/common/ErrorState';
import pricingEngineService, { inr } from '../../../services/pricingEngineService';
import { setIn, Card, Grid, Field, NumIn, Sel, Table, Tag, Note, usual } from '../../../components/admin/pricing/ui';
import RatesSection from '../../../components/admin/pricing/RatesSection';
import Metals from '../../../components/admin/pricing/Metals';
import { TaxSection } from '../../../components/admin/pricing/CatalogSections';
import { StonesSection, MakingSection } from '../../../components/admin/pricing/StoneMakingSections';
import CatalogueLists from '../../../components/admin/pricing/CatalogueLists';
import JewelleryTypes from '../../../components/admin/pricing/JewelleryTypes';
import SizeCharts from '../../../components/admin/pricing/SizeCharts';
import StonePrices from '../../../components/admin/pricing/StonePrices';

// ------------------------------------------------------------ price check
const ROUND_L = { 1: 'to ₹1', 10: 'to ₹10', 100: 'to ₹100', 99: 'ends in 99' };
const Money = ({ v, className = '' }) => <td className={`text-right tabular-nums whitespace-nowrap ${className}`}>{inr(v, 2)}</td>;
function PriceCheck({ M, setMaster }) {
  const firstCat = M.cats[0];
  const [pc, setPc] = useState({ cat: 'ring', metal: 'gold', pur: '18K', col: '', size: '', w: 3, wPur: '18K', complexity: 'Standard', stone: '', q: '', mm: 5.2, pcs: 1, disc: 0 });
  const [res, setRes] = useState(null);
  const c = M.cats.find((x) => x.id === pc.cat) || firstCat;
  const m = M.metals.find((x) => x.id === pc.metal) || M.metals[0];
  const ch = M.sizes.find((s) => s.id === c.chart);
  const jp = m.purities.filter((p) => p.use === 'jewellery');
  const pur = jp.some((p) => p.k === pc.pur) ? pc.pur : (jp[0] || m.purities[0] || {}).k;
  const col = m.colours.includes(pc.col) ? pc.col : m.colours[0] || '';
  const size = ch ? (ch.sizes.some((s) => s.l === pc.size) ? pc.size : ch.base) : '';
  const types = M.stones.types.filter((t) => t.on && t.family !== 'gemstone');
  const st = types.find((t) => t.id === pc.stone);
  const spec = useMemo(() => ({
    cat: c.id, complexity: pc.complexity,
    metals: { [m.id]: { on: true, purities: [pur], colours: [col] } },
    wt: { [m.id]: { w: pc.w, pur: m.purities.some((p) => p.k === pc.wPur) ? pc.wPur : pur, step: '' } },
    sizes: ch ? ch.sizes.map((s) => s.l) : [], baseSize: ch ? ch.base : '', overrides: {},
    stones: st ? { has: true, groups: [{ pos: 'Centre stone', role: 'centre', shape: 'Round', mm: pc.mm, pcs: pc.pcs, setting: usual(M.stones.settings, '4-prong'), price: 'choice' }], offer: { [st.id]: { on: true, clarity: st.clarity, colour: st.colour, parcel: st.parcel, grades: st.grades } }, natural: { on: false, list: [] } } : { has: false, groups: [], offer: {}, natural: { on: false, list: [] } },
    variants: {}, extras: [], lab: '', makingRule: '', makingMode: '', makingOv: '', wastOv: '', gstOv: '',
  }), [c.id, pc, m.id, m.purities, M.stones.settings, pur, col, ch, st]);
  const run = async () => {
    try {
      const r = await pricingEngineService.preview({ kind: 'product', spec, master: M, selection: { v: `${m.id}:${pur}`, col, sz: size || '—', opt: st ? `${st.id}-${pc.q || (st.clarity.includes('VS1') ? 'VS1-G' : '')}` : undefined }, discount: pc.disc ? { type: 'pct', value: pc.disc } : null });
      setRes(r.data);
    } catch (e) { toast.error(e.response?.data?.message || 'Could not price'); }
  };
  useEffect(() => { const t = setTimeout(run, 350); return () => clearTimeout(t); }, [spec, size, pc.q, pc.disc, M]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = res?.price;
  const set = (k, v) => setPc((x) => ({ ...x, [k]: v }));
  return (
    <div className="grid xl:grid-cols-2 gap-5 items-start">
      <Card title="Build a piece" hint="Uses your unsaved Master Panel edits, so you can see their effect before saving.">
        <Grid cols="md:grid-cols-2">
          <Field label="Jewellery type"><Sel value={c.id} onChange={(v) => set('cat', v)} options={M.cats.map((x) => [x.id, x.name])} /></Field>
          <Field label="Metal"><Sel value={m.id} onChange={(v) => set('metal', v)} options={M.metals.map((x) => [x.id, x.name])} /></Field>
          <Field label="Purity"><Sel value={pur} onChange={(v) => set('pur', v)} options={jp.map((p) => p.k)} /></Field>
          <Field label="Colour"><Sel value={col} onChange={(v) => set('col', v)} options={m.colours} /></Field>
          {ch && <Field label="Size" hint={`Base size ${ch.base}`}><Sel value={size} onChange={(v) => set('size', v)} options={ch.sizes.map((s) => s.l)} /></Field>}
          <Field label={`Net weight at base size (g)${c.sold === 'pair' ? ', both pieces' : ''}`}><NumIn value={pc.w} onChange={(v) => set('w', v)} /></Field>
          <Field label="That weight is in"><Sel value={pc.wPur} onChange={(v) => set('wPur', v)} options={m.purities.map((p) => p.k)} /></Field>
          <Field label="Design complexity"><Sel value={pc.complexity} onChange={(v) => set('complexity', v)} options={M.making.complexity.map((x) => [x.name, `${x.name}${Number(x.pct) ? ` (+${x.pct}%)` : ''}`])} /></Field>
          <Field label="Centre stone"><Sel value={pc.stone} onChange={(v) => set('stone', v)} options={[['', 'No stone'], ...types.map((t) => [t.id, t.name])]} /></Field>
          {st && <Field label="Quality"><Sel value={pc.q || 'VS1-G'} onChange={(v) => set('q', v)} options={st.clarity.flatMap((cl) => st.colour.map((co) => `${cl}-${co}`))} /></Field>}
          {st && <Field label="Stone size (mm)"><Sel value={String(pc.mm)} onChange={(v) => set('mm', Number(v))} options={M.stones.mm.filter((r) => r.shape === 'Round').map((r) => [String(r.mm), `${r.mm} mm ≈ ${r.ct} ct`])} /></Field>}
          <Field label="Discount (% off making)"><NumIn value={pc.disc} onChange={(v) => set('disc', v)} /></Field>
        </Grid>
      </Card>
      <Card title="Result">
        {!p ? <Loader /> : p.error ? <Note tone="bad">{p.error}</Note> : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="glass-card p-4"><div className="text-xs text-obsidian-400">Customer pays</div><div className="font-serif text-2xl text-gold-300 tabular-nums">{inr(p.total, 2)}</div><div className="text-xs text-obsidian-500">Net weight {p.weight} g</div></div>
              <div className="glass-card p-4"><div className="text-xs text-obsidian-400">Margin before GST</div><div className={`font-serif text-2xl tabular-nums ${p.belowFloor ? 'text-ruby-400' : 'text-jade-400'}`}>{inr(p.margin, 2)}</div><div className="text-xs text-obsidian-500">{p.marginPct}% of price before GST · lowest allowed {p.floorPct}%</div></div>
            </div>
            {(res.errors || []).concat(p.warnings || []).map((w, i) => <Note key={i} tone="warn">{w}</Note>)}
            <Table head={['Line (admin view)', { t: 'Price', r: 1 }, { t: 'Your cost', r: 1 }, { t: 'Margin', r: 1 }]}>
              {p.lines.map((l, i) => (<tr key={i}><td className="whitespace-normal"><b className="text-obsidian-100">{l.label}</b>{l.how && <div className="text-xs text-obsidian-500">{l.how}</div>}</td><Money v={l.value} /><Money v={l.cost} /><Money v={l.value - l.cost} /></tr>))}
              {p.ownCosts.map((l) => (<tr key={l.label}><td className="whitespace-normal"><b className="text-obsidian-100">{l.label}</b></td><Money v={0} /><Money v={l.cost} /><Money v={-l.cost} /></tr>))}
              {p.discount > 0 && <tr><td className="whitespace-normal">Discount on making{p.discountNote && <div className="text-xs text-amber-400">{p.discountNote}</div>}</td><Money v={-p.discount} /><td /><Money v={-p.discount} /></tr>}
              <tr className="font-semibold"><td>Before GST</td><Money v={p.taxable} /><Money v={p.cost} /><Money v={p.margin} className={p.belowFloor ? 'text-ruby-400' : 'text-jade-400'} /></tr>
              <tr><td>GST {p.gstPct}%</td><Money v={p.gst} /><td colSpan={2} /></tr>
              {p.rounding !== 0 && <tr><td className="whitespace-normal">Rounding ({ROUND_L[M.settings.rounding] || 'on'})<button type="button" className="block text-xs text-gold-400 underline underline-offset-4" onClick={() => setMaster(['settings', 'rounding'], 'exact')}>Charge the exact price instead</button></td><Money v={p.rounding} /><td colSpan={2} /></tr>}
              <tr className="font-semibold"><td>Customer pays</td><Money v={p.total} className="text-gold-300" /><td colSpan={2} /></tr>
            </Table>
            <h3 className="text-sm text-obsidian-200 mt-5">What the customer sees</h3>
            <Table head={['', { t: '', r: 1 }]}>
              {p.customer.map((l) => (<tr key={l.label}><td>{l.label}</td><td className="text-right tabular-nums">{inr(l.value, 2)}</td></tr>))}
              <tr><td>GST</td><td className="text-right tabular-nums">{inr(p.gst, 2)}</td></tr>
              {p.rounding !== 0 && <tr><td>Rounding</td><td className="text-right tabular-nums">{inr(p.rounding, 2)}</td></tr>}
              <tr><td className="font-semibold">Total</td><td className="text-right font-semibold tabular-nums">{inr(p.total, 2)}</td></tr>
            </Table>
          </>
        )}
      </Card>
    </div>
  );
}

// ------------------------------------------------------------ rate history
function RateHistory() {
  const [rows, setRows] = useState(null);
  useEffect(() => { pricingEngineService.rateHistory(200).then((r) => setRows(r.data)).catch(() => setRows([])); }, []);
  if (!rows) return <Loader />;
  return (
    <Card title="Rate history" hint="Every base-rate change: typed, fetched or approved.">
      <Table head={['When', 'Metal', { t: 'Old', r: 1 }, { t: 'New', r: 1 }, { t: 'Change', r: 1 }, 'Source']}>
        {rows.length ? rows.map((h) => {
          const o = Number(h.oldRate), n = Number(h.newRate), pct = o ? ((n - o) / o) * 100 : 0;
          return (<tr key={h.id}><td className="whitespace-nowrap">{new Date(h.createdAt).toLocaleString('en-IN')}</td><td>{h.metal} {h.purity} <span className="text-xs text-obsidian-500">{h.unit}</span></td><td className="text-right tabular-nums">{inr(o)}</td><td className="text-right tabular-nums font-semibold">{inr(n)}</td><td className={`text-right tabular-nums ${pct >= 0 ? 'text-jade-400' : 'text-ruby-400'}`}>{pct >= 0 ? '+' : ''}{pct.toFixed(2)}%</td><td>{h.source}</td></tr>);
        }) : <tr><td colSpan={6} className="text-obsidian-500">No rate changes yet</td></tr>}
      </Table>
    </Card>
  );
}

// ------------------------------------------------------------ page
export default function PricingMasterPage() {
  // the section is picked in the sidebar (/admin/pricing?tab=…&part=…); all sections edit one draft
  const { search } = useLocation();
  const { section, part } = masterPanelSection(search);
  const tab = section.key;
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [tab, part?.key]);
  const [state, setState] = useState(null); // { version, data, updatedAt }
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [broken, setBroken] = useState(null); // what live products would lose: shown before saving anyway
  const dirty = state && draft && draft !== state.data;

  const load = useCallback(async (keepDraft = false) => {
    const r = await pricingEngineService.getMaster();
    setState(r.data);
    setDraft((d) => {
      if (!keepDraft || !d) return r.data.data;
      // keep unsaved edits but take fresh rates / pending approval from the server
      let n = d;
      r.data.data.metals.forEach((m) => { const i = n.metals.findIndex((x) => x.id === m.id); if (i >= 0) { n = setIn(n, ['metals', i, 'rate'], m.rate); n = setIn(n, ['metals', i, 'updated'], m.updated); } });
      return setIn(n, ['rates', 'pending'], r.data.data.rates.pending);
    });
  }, []);
  const [loadError, setLoadError] = useState('');
  const retry = useCallback(() => { setLoadError(''); load().catch((e) => setLoadError(e.response?.data?.message || 'Could not load the Master Panel')); }, [load]);
  useEffect(() => { retry(); }, [retry]);
  // warn on tab close AND on in-app links (sidebar etc.) while there are unsaved edits
  // (moving between this panel's own sections keeps the edits)
  useUnsavedGuard(dirty, { samePageOk: true });

  const set = useCallback((path, v) => setDraft((d) => setIn(d, path, v)), []);
  useEffect(() => { setBroken(null); }, [draft]);
  const save = async (confirm = false) => {
    setSaving(true);
    try {
      const r = await pricingEngineService.saveMaster(draft, state.version, confirm);
      toast.success(r.data.updated ? `Master Panel saved — new names also changed in ${r.data.updated} products and sets` : 'Master Panel saved — every price now uses it');
      setState({ ...state, version: r.data.version, data: draft });
      await load();
    } catch (e) {
      const lost = e.response?.status === 409 && e.response.data?.errors;
      if (lost?.length) setBroken(lost);
      else toast.error(e.response?.data?.message || 'Not saved');
    }
    setSaving(false);
  };

  if (loadError && !draft) return <div className="p-6 lg:p-10"><ErrorState title="Couldn't open the Master Panel" message={loadError} onRetry={retry} /></div>;
  if (!draft) return <div className="p-10"><Loader size="lg" /></div>;
  const M = draft;
  const body = {
    rates: <RatesSection M={M} set={set} reload={() => load(true)} />, metals: <Metals M={M} set={set} />, stones: <StonesSection M={M} set={set} part={part?.key} />,
    prices: <StonePrices M={M} set={set} />, making: <MakingSection M={M} set={set} part={part?.key} />, sizes: <SizeCharts M={M} set={set} />,
    types: <JewelleryTypes M={M} set={set} />, lists: <CatalogueLists M={M} set={set} />, tax: <TaxSection M={M} set={set} />,
    check: <PriceCheck M={M} setMaster={set} />, history: <RateHistory />,
  }[tab];

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-6">
        <div>
          <p className="eyebrow mb-3">Master Panel{part && ` · ${section.label}`}</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">{(part || section).label}</h1>
          {tab === 'rates' && <p className="text-obsidian-400 mt-2 max-w-2xl">Every number a price depends on. The product form, set form, storefront, cart and orders all read from here.</p>}
        </div>
        <div className="flex gap-3 flex-wrap items-center">
          {dirty && <Tag tone="warn">Unsaved changes</Tag>}
          <button type="button" className="btn-glass !px-5 !py-3" onClick={() => (dirty && !window.confirm('Discard unsaved changes?') ? null : load())}><RefreshCw size={14} /> Reload</button>
          <button type="button" className="btn-liquid-gold" disabled={!dirty || saving} onClick={() => save()}><Save size={14} /> {saving ? 'Saving…' : 'Save Master Panel'}</button>
        </div>
      </div>

      {M.rates.pending && tab !== 'rates' && (
        <p className="mb-6 text-sm text-amber-500">A rate change is waiting for approval. <Link to="?tab=rates" className="underline underline-offset-4">Open Today&apos;s rates</Link></p>
      )}

      {body}

      {/* sticky save bar: long tabs and bulk tools (fill / copy / import) only change the draft */}
      {dirty && (
        <div className="sticky bottom-4 z-30 mt-8">
          {broken ? (
            <div role="alertdialog" aria-label="Products still use what you removed" className="glass-panel p-4 lg:p-5 border border-ruby-500/50 shadow-float">
              <b className="text-obsidian-50">Not saved yet: {broken.length === 1 ? '1 product or set still uses' : `${broken.length} products and sets still use`} what you removed</b>
              <p className="text-sm text-obsidian-300 mt-1">If you save, these lose that choice or charge, so their prices can change or disappear.</p>
              <ul className="mt-3 max-h-[35vh] overflow-y-auto text-sm">
                {broken.map((x, i) => <li key={i} className="py-1.5 border-t border-white/5"><b className="text-obsidian-100">{x.name}</b> <span className="text-obsidian-400">loses {x.gone.join(', ')}</span></li>)}
              </ul>
              <div className="flex flex-wrap justify-end gap-2 mt-4">
                <button type="button" className="btn-glass !py-2.5 !px-4 !text-xs" disabled={saving} onClick={() => save(true)}>{saving ? 'Saving…' : 'Save anyway'}</button>
                <button type="button" className="btn-liquid-gold !py-2.5 !px-5 !text-xs" onClick={() => setBroken(null)}>Go back and fix</button>
              </div>
            </div>
          ) : <div className="glass-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-amber-500/40 shadow-float">
            <span className="text-sm text-obsidian-100">You have unsaved changes — prices update only after you save.</span>
            <div className="flex gap-2">
              <button type="button" className="btn-glass !py-2.5 !px-4 !text-xs" onClick={() => (window.confirm('Discard unsaved changes?') ? load() : null)}>Discard</button>
              <button type="button" className="btn-liquid-gold !py-2.5 !px-5 !text-xs" disabled={saving} onClick={() => save()}><Save size={14} /> {saving ? 'Saving…' : 'Save Master Panel'}</button>
            </div>
          </div>}
        </div>
      )}
    </div>
  );
}
