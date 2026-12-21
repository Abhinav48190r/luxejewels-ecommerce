import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import pricingEngineService, { inr } from '../../../services/pricingEngineService';
import { Card, Fold, Grid, Field, NumIn, Sel, Tag, Note, Table, Check, num } from './ui';

const UNIT = { g: 1, '10g': 10, kg: 1000 };
const UNIT_L = { g: 'per g', '10g': 'per 10 g', kg: 'per kg' };
const day = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // the shop's day, not the UTC one
const COLS = 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_90px]';

// Display-only helper (mirrors the server formula) so admins see the effect while editing.
export function rateOf(M, mid, k) {
  const m = M.metals.find((x) => x.id === mid); if (!m) return null;
  const p = m.purities.find((x) => x.k === k), p0 = m.purities.find((x) => x.k === m.base) || m.purities[0];
  if (!p || !p0 || !Number(m.rate)) return null;
  const raw = (Number(m.rate) / (UNIT[m.unit] || 1)) * Number(p.pct) / (Number(p0.pct) || 100);
  const sell = raw * (1 + Number(M.rates.premium || 0) / 100) * (1 + Number(p.adj || 0) / 100);
  const R = M.rates;
  return { sell, cost: sell * (1 - R.costBelow / 100), exch: sell * (1 - R.exchBelow / 100), buy: sell * (1 - R.buyBelow / 100) };
}

export default function RatesSection({ M, set, reload }) {
  const [typed, setTyped] = useState({});
  const [busy, setBusy] = useState(false);
  const [fold, setFold] = useState(null);
  const toggle = (k) => setFold(fold === k ? null : k);
  const R = M.rates, P = R.pending;

  const apply = async (m) => {
    const v = Number(String(typed[m.id] || '').replace(/,/g, ''));
    if (!(v > 0)) return toast.error('Type the new rate first');
    setBusy(true);
    try {
      const r = await pricingEngineService.setRate(m.id, v);
      toast.success(r.message);
      setTyped((t) => ({ ...t, [m.id]: '' }));
      await reload();
    } catch (e) { toast.error(e.response?.data?.message || 'Rate not saved'); }
    setBusy(false);
  };
  const decide = async (ok) => {
    setBusy(true);
    try { const r = ok ? await pricingEngineService.approveRate() : await pricingEngineService.rejectRate(); toast.success(r.message); await reload(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    setBusy(false);
  };

  const fetchNow = async () => {
    setBusy(true);
    try { const r = await pricingEngineService.fetchRates(); toast.success(r.message); await reload(); }
    catch (e) { toast.error(e.response?.data?.message || 'Could not fetch rates'); await reload(); }
    setBusy(false);
  };
  const LF = R.lastFetch;

  return (
    <>
      {P && (
        <Note tone="warn">
          <b>Waiting for approval:</b> {M.metals.find((x) => x.id === P.metal)?.name} {inr(P.old)} → {inr(P.new)} ({P.pct >= 0 ? '+' : ''}{P.pct}%, {P.src}). It moved more than {R.alertPct}%, so a person must approve it. Prices are unchanged until then.
          <div className="flex gap-2 mt-3">
            <button className="btn-liquid-gold !py-2 !px-4 text-xs" disabled={busy} onClick={() => decide(true)}>Approve and apply</button>
            <button className="btn-glass !py-2 !px-4 text-xs" disabled={busy} onClick={() => decide(false)}>Reject</button>
          </div>
        </Note>
      )}

      <Card>
        <div className="rounded-xl border border-white/10 text-sm">
          <div className={`hidden lg:grid ${COLS} gap-x-6 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-obsidian-400`} aria-hidden="true"><span>Metal</span><span>Rate in use</span><span>New rate</span><span>Updated</span><span>Rate ticker</span></div>
          <ul>
            {M.metals.map((m, i) => (
              <li key={m.id} className={`border-t border-white/5 first:border-t-0 lg:first:border-t px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 lg:grid ${COLS}`}>
                <span className="flex-1 lg:flex-none"><b className="text-base text-obsidian-50">{m.name}</b> <span className="text-obsidian-400">{m.base}</span></span>
                <span className="tabular-nums"><b className="text-lg text-obsidian-50">{inr(m.rate)}</b> <span className="text-xs text-obsidian-400">{UNIT_L[m.unit]}</span></span>
                <form className="flex w-full lg:w-auto gap-2" onSubmit={(e) => { e.preventDefault(); apply(m); }}>
                  <input className="input-glass flex-1 min-w-0" inputMode="decimal" aria-label={`New ${m.name} ${m.base} rate ${UNIT_L[m.unit]}`} placeholder={String(m.rate)} value={typed[m.id] || ''} onChange={(e) => setTyped({ ...typed, [m.id]: e.target.value })} />
                  <button type="submit" className="btn-liquid-gold !py-2 !px-4 text-xs" disabled={busy || !(typed[m.id] || '').trim()}>Apply</button>
                </form>
                <span className="flex-1 lg:flex-none">{m.updated && day(m.updated) === day(Date.now()) ? <Tag tone="ok">Today</Tag> : <Tag tone="warn">{m.updated ? new Date(m.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : 'Sample rate'}</Tag>}</span>
                <Check checked={!m.paused} onChange={(v) => set(['metals', i, 'paused'], !v)} label={<>Show<span className="lg:hidden"> in rate ticker</span></>} />
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-obsidian-400 mt-3">Apply changes prices straight away; every other purity is worked out from this one rate. <Link to="?tab=history" className="underline underline-offset-4">See past rates</Link></p>

        <Fold title="Automatic rates" summary={`${R.source === 'api' ? `Every day at ${R.fetchAt || '09:30'}` : 'Off, typed by the team'}${LF ? ` · last fetch ${LF.ok ? 'worked' : 'failed'}, ${new Date(LF.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}`} open={fold === 'api'} onToggle={() => toggle('api')}>
          <p className="text-xs text-obsidian-400">International spot price (USD per troy ounce, api.gold-api.com) × USD to INR (open.er-api.com) + import duty, for the base purity. Big moves still wait for approval.</p>
          <Grid cols="md:grid-cols-4">
            <Field label="Where the rate comes from"><Sel value={R.source} onChange={(v) => set(['rates', 'source'], v)} options={[['manual', 'Typed by the team each morning'], ['api', 'Rate API (typed rates still allowed)']]} /></Field>
            {R.source === 'api' && <Field label="Fetch every day at" hint="Server time; then hourly checks pick it up"><input type="time" className="input-glass" value={R.fetchAt || '09:30'} onChange={(e) => set(['rates', 'fetchAt'], e.target.value)} /></Field>}
            {R.source === 'api' && <Field label="Import duty (%)" hint="Added to the spot price"><NumIn value={R.duty ?? 6} onChange={(v) => set(['rates', 'duty'], v)} /></Field>}
          </Grid>
          <button type="button" className="btn-glass !py-2 !px-4 text-xs mt-4" disabled={busy} onClick={fetchNow}>{busy ? 'Working…' : 'Fetch rates now'}</button>
          {LF && (
            <div className="mt-4 space-y-2 text-sm">
              <p className={LF.ok ? 'text-obsidian-300' : 'text-ruby-400'}>Last fetch {new Date(LF.at).toLocaleString('en-IN')} — {LF.ok ? `USD→INR ${Number(LF.usdInr).toFixed(2)}, duty ${LF.duty}%` : LF.error}</p>
              {LF.results?.map((r) => (
                <p key={r.metal} className="tabular-nums text-obsidian-300"><b className="text-obsidian-50">{r.metal}</b> {r.rate ? `${inr(r.old)} → ${inr(r.rate)} (${r.pct >= 0 ? '+' : ''}${r.pct}%), ` : ''}{r.status === 'pending' ? 'waiting for approval' : r.status}</p>
              ))}
            </div>
          )}
        </Fold>
        <Fold title="Premium and alerts" summary={`Premium ${num(R.premium)}% · hold moves over ${num(R.alertPct)}%`} open={fold === 'premium'} onToggle={() => toggle('premium')}>
          <Grid>
            <Field label="Your premium over the source rate (%)" hint="City premium and dealer charges. Never GST or profit."><NumIn value={R.premium} onChange={(v) => set(['rates', 'premium'], v)} /></Field>
            <Field label="Hold for approval if a rate moves more than (%)"><NumIn value={R.alertPct} onChange={(v) => set(['rates', 'alertPct'], v)} /></Field>
            <Field label="Warn if today's rate is missing after"><input type="time" className="input-glass" value={R.staleAfter || ''} onChange={(e) => set(['rates', 'staleAfter'], e.target.value)} /></Field>
          </Grid>
        </Fold>
        <Fold title="Cost, exchange and buyback" summary={`Below selling by ${num(R.costBelow)}%, ${num(R.exchBelow)}% and ${num(R.buyBelow)}%`} open={fold === 'other'} onToggle={() => toggle('other')}>
          <Grid>
            <Field label="Cost rate: below selling by (%)" hint="Used to check margin"><NumIn value={R.costBelow} onChange={(v) => set(['rates', 'costBelow'], v)} /></Field>
            <Field label="Exchange rate: below selling by (%)" hint="Old gold against a new purchase"><NumIn value={R.exchBelow} onChange={(v) => set(['rates', 'exchBelow'], v)} /></Field>
            <Field label="Buyback rate: below selling by (%)" hint="Cash for old gold"><NumIn value={R.buyBelow} onChange={(v) => set(['rates', 'buyBelow'], v)} /></Field>
          </Grid>
        </Fold>
      </Card>

      <Card title="Every purity, worked out" hint="Purity rate = base rate ÷ base purity % × purity % × (1 + premium) × (1 + purity adjustment).">
        <Table head={['Metal', 'Purity', { t: 'Pure', r: 1 }, { t: 'Selling /g', r: 1 }, { t: 'Selling /10 g', r: 1 }, { t: 'Cost /g', r: 1 }, { t: 'Exchange /g', r: 1 }, { t: 'Buyback /g', r: 1 }]}>
          {M.metals.flatMap((m) => m.purities.map((p) => {
            const r = rateOf(M, m.id, p.k);
            return (
              <tr key={m.id + p.k}>
                <td>{m.name}</td>
                <td className="font-semibold">{p.k} {p.k === m.base && <Tag tone="gold">typed</Tag>}</td>
                <td className="text-right tabular-nums">{p.pct}%</td>
                <td className="text-right tabular-nums font-semibold">{r ? inr(r.sell, 2) : '—'}</td>
                <td className="text-right tabular-nums">{r ? inr(r.sell * 10) : '—'}</td>
                <td className="text-right tabular-nums">{r ? inr(r.cost, 2) : '—'}</td>
                <td className="text-right tabular-nums">{r ? inr(r.exch, 2) : '—'}</td>
                <td className="text-right tabular-nums">{r ? inr(r.buy, 2) : '—'}</td>
              </tr>
            );
          }))}
        </Table>
      </Card>
    </>
  );
}
