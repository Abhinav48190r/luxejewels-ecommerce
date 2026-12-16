import { useState } from 'react';
import toast from 'react-hot-toast';
import pricingEngineService, { inr } from '../../../services/pricingEngineService';
import { Card, Grid, Field, NumIn, Sel, Tag, Note, Table, Check } from './ui';

const UNIT = { g: 1, '10g': 10, kg: 1000 };
const UNIT_L = { g: 'per g', '10g': 'per 10 g', kg: 'per kg' };
const today = () => new Date().toISOString().slice(0, 10);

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

      {M.metals.map((m, i) => {
        const fresh = m.updated && String(m.updated).slice(0, 10) === today();
        return (
          <Card key={m.id} title={`${m.name} — ${m.base} rate`} right={fresh ? <Tag tone="ok">Updated today</Tag> : <Tag tone="warn">{m.updated ? 'Last updated ' + String(m.updated).slice(0, 10) : 'Sample rate'}</Tag>}>
            <Grid cols="md:grid-cols-4">
              <Field label="Rate in use"><div className="py-2"><b className="text-2xl text-obsidian-50 tabular-nums">{inr(m.rate)}</b> <span className="text-xs text-obsidian-500">{UNIT_L[m.unit]}</span></div></Field>
              <Field label={`New ${m.base} rate (${UNIT_L[m.unit]})`} hint="Every other purity is worked out from this one rate.">
                <div className="flex gap-2">
                  <input className="input-glass flex-1" inputMode="decimal" placeholder={String(m.rate)} value={typed[m.id] || ''} onChange={(e) => setTyped({ ...typed, [m.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && apply(m)} />
                  <button className="btn-liquid-gold !py-2 !px-4 text-xs" disabled={busy} onClick={() => apply(m)}>Apply</button>
                </div>
              </Field>
              <Field label="Price updates"><Check checked={m.paused} onChange={(v) => set(['metals', i, 'paused'], v)} label="Pause this metal (hidden from rate ticker)" /></Field>
            </Grid>
          </Card>
        );
      })}

      <Card title="Rate API" hint="International spot price (USD per troy ounce, api.gold-api.com) × USD→INR (open.er-api.com) + import duty, for the base purity. Big moves still wait for approval." right={<button className="btn-glass !py-2 !px-4 text-xs" disabled={busy} onClick={fetchNow}>{busy ? 'Working…' : 'Fetch rates now'}</button>}>
        {!LF ? <p className="text-sm text-obsidian-400">No rates fetched yet. {R.source === 'api' ? 'The first fetch runs at the time set below.' : 'Choose “Rate API” below (and save) to fetch every day, or press “Fetch rates now”.'}</p> : (
          <div className="space-y-2 text-sm">
            <p className={LF.ok ? 'text-obsidian-300' : 'text-ruby-400'}>Last fetch {new Date(LF.at).toLocaleString('en-IN')} — {LF.ok ? `USD→INR ${Number(LF.usdInr).toFixed(2)}, duty ${LF.duty}%` : LF.error}</p>
            {LF.results?.length > 0 && (
              <ul className="grid sm:grid-cols-3 gap-2">
                {LF.results.map((r) => (
                  <li key={r.metal} className="p-3 border border-[var(--color-border)] rounded-lg">
                    <p className="font-medium text-obsidian-50">{r.metal}</p>
                    {r.rate ? <p className="tabular-nums text-obsidian-300">{inr(r.old)} → <b>{inr(r.rate)}</b> ({r.pct >= 0 ? '+' : ''}{r.pct}%)</p> : null}
                    <p className={`text-xs ${r.status === 'applied' ? 'text-jade-400' : r.status === 'pending' ? 'text-gold-500' : 'text-obsidian-400'}`}>{r.status === 'pending' ? 'waiting for approval' : r.status}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>

      <Card title="Premium, alerts and other rates" hint="Changes here are saved with “Save Master Panel”.">
        <Grid cols="md:grid-cols-4">
          <Field label="Your premium over the source rate (%)" hint="City premium and dealer charges. Never GST or profit."><NumIn value={R.premium} onChange={(v) => set(['rates', 'premium'], v)} /></Field>
          <Field label="Hold for approval if a rate moves more than (%)"><NumIn value={R.alertPct} onChange={(v) => set(['rates', 'alertPct'], v)} /></Field>
          <Field label="Where the rate comes from"><Sel value={R.source} onChange={(v) => set(['rates', 'source'], v)} options={[['manual', 'Typed by the team each morning'], ['api', 'Rate API (typed rates still allowed)']]} /></Field>
          {R.source === 'api' && <Field label="Fetch the rate every day at" hint="Server time; then hourly checks pick it up"><input type="time" className="input-glass" value={R.fetchAt || '09:30'} onChange={(e) => set(['rates', 'fetchAt'], e.target.value)} /></Field>}
          {R.source === 'api' && <Field label="Import duty added to the spot price (%)" hint="India: customs duty on gold/silver"><NumIn value={R.duty ?? 6} onChange={(v) => set(['rates', 'duty'], v)} /></Field>}
          <Field label="Warn if today's rate is missing after"><input type="time" className="input-glass" value={R.staleAfter || ''} onChange={(e) => set(['rates', 'staleAfter'], e.target.value)} /></Field>
          <Field label="Cost rate: below selling by (%)" hint="Used to check margin"><NumIn value={R.costBelow} onChange={(v) => set(['rates', 'costBelow'], v)} /></Field>
          <Field label="Exchange rate: below selling by (%)" hint="Old gold against a new purchase"><NumIn value={R.exchBelow} onChange={(v) => set(['rates', 'exchBelow'], v)} /></Field>
          <Field label="Buyback rate: below selling by (%)" hint="Cash for old gold"><NumIn value={R.buyBelow} onChange={(v) => set(['rates', 'buyBelow'], v)} /></Field>
        </Grid>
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
