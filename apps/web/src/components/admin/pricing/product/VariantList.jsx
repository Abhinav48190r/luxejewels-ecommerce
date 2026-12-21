// The product's physical variants: one line per metal, purity and colour. Sizes open below their line.
import { Fragment, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { inr } from '../../../../services/pricingEngineService';
import { Table, Tag } from '../ui';
import { Swatch, metalName } from './ProductSteps';

const range = (list, show = String) => {
  const lo = Math.min(...list), hi = Math.max(...list);
  return !list.length ? '—' : lo === hi ? show(lo) : `${show(lo)} – ${show(hi)}`;
};
const small = 'block text-xs font-normal tabular-nums';

export default function VariantList({ M, variants, sizeLabel, floorPct, counted, readyOf, setReady, setOff }) {
  const [open, setOpen] = useState([]);
  const groups = [...variants.reduce((map, v) => { const k = `${v.mid}|${v.k}|${v.col}`; return map.set(k, [...(map.get(k) || []), v]); }, new Map())];
  const margin = (text, low) => <span className={`${small} ${low ? 'text-ruby-400' : 'text-obsidian-400'}`}>margin {text}</span>;
  const ready = (v) => <input type="number" min="0" step="1" inputMode="numeric" className="input-glass !px-2 !w-20 tabular-nums" value={readyOf(v.key)} disabled={v.off} onChange={(e) => setReady(v.key, e.target.value)} aria-label={`Ready pieces, ${metalName(M, v.mid)} ${v.k} ${v.col} ${v.sz}`} />;
  const box = (props) => <input type="checkbox" className="w-4 h-4 accent-gold-600" {...props} />;
  const name = (v) => `${metalName(M, v.mid)} ${v.k} ${v.col}`;
  return (
    <Table head={['Sell', 'Metal and colour', sizeLabel, { t: 'Price incl. GST', r: 1 }, ...(counted ? ['Ready pieces'] : [])]}>
      {groups.map(([k, L]) => {
        const v = L[0], on = L.filter((x) => !x.off), good = on.filter((x) => !x.missing), many = L.length > 1, shown = many && open.includes(k), low = good.some((x) => x.marginPct < floorPct);
        return (
          <Fragment key={k}>
            <tr className={on.length ? '' : 'opacity-60'}>
              <td>{box({ checked: on.length === L.length, ref: (el) => { if (el) el.indeterminate = on.length > 0 && on.length < L.length; }, onChange: () => setOff(L.map((x) => x.key), on.length === L.length), 'aria-label': `Sell ${name(v)}${many ? ', all sizes' : ''}` })}</td>
              <td data-group="" className="whitespace-nowrap"><span className="inline-flex items-center gap-2"><Swatch M={M} c={v.col} /><b>{metalName(M, v.mid)} {v.k}</b> {v.col}</span></td>
              <td className="whitespace-nowrap">{many ? <button type="button" aria-expanded={shown} aria-label={`${shown ? 'Hide' : 'Show'} sizes of ${name(v)}`} onClick={() => setOpen(shown ? open.filter((x) => x !== k) : [...open, k])} className="inline-flex items-center gap-1.5 min-h-[36px] font-semibold underline underline-offset-4">{on.length === L.length ? `${L.length} sizes` : `${on.length} of ${L.length} sizes`} <ChevronDown size={13} className={`transition-transform ${shown ? 'rotate-180' : ''}`} /></button> : v.sz}<span className={`${small} text-obsidian-400`}>{range((on.length ? on : L).map((x) => x.weight))} g</span></td>
              <td className="text-right tabular-nums font-semibold whitespace-nowrap">{on.length > good.length ? <Tag tone="bad">Incomplete</Tag> : <>{range(good.map((x) => x.total), (n) => inr(n))}{good.length > 0 && margin(`${range(good.map((x) => x.marginPct))}%`, low)}</>}</td>
              {counted && <td>{many ? <span className="tabular-nums">{on.reduce((a, x) => a + (Number(readyOf(x.key)) || 0), 0)}</span> : ready(v)}</td>}
            </tr>
            {shown && L.map((x) => (
              <tr key={x.key} className={`bg-white/[0.03] ${x.off ? 'opacity-60' : ''}`}>
                <td className="!pl-8">{box({ checked: !x.off, onChange: (e) => setOff([x.key], !e.target.checked), 'aria-label': `Sell ${name(x)} ${x.sz}` })}</td>
                <td />
                <td>{x.sz} <span className="text-xs text-obsidian-400 tabular-nums">· {x.weight} g</span></td>
                <td className="text-right tabular-nums">{x.missing ? <Tag tone="bad">Incomplete</Tag> : <>{inr(x.total)}{margin(`${x.marginPct}%`, x.marginPct < floorPct)}</>}</td>
                {counted && <td>{ready(x)}</td>}
              </tr>
            ))}
          </Fragment>
        );
      })}
    </Table>
  );
}
