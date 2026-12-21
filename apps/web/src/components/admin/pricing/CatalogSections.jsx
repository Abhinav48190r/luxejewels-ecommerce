import { inr } from '../../../services/pricingEngineService';
import { Card, Acc, Grid, Field, TextIn, NumIn, Sel, Check, ListEditor, AddBtn, DelBtn, Table, Tag, Note, uid } from './ui';
import { rateOf } from './RatesSection';

const BIS = {
  gold: [['24K', 999, 99.9, 19.32], ['23K', 958, 95.8, 18.6], ['22K', 916, 91.6, 17.8], ['20K', 833, 83.3, 16.6], ['18K', 750, 75, 15.6], ['14K', 585, 58.5, 13.4], ['9K', 375, 37.5, 11.3]],
  silver: [['999', 999, 99.9, 10.49], ['990', 990, 99, 10.48], ['970', 970, 97, 10.45], ['958', 958, 95.8, 10.43], ['925', 925, 92.5, 10.36], ['900', 900, 90, 10.3], ['835', 835, 83.5, 10.2], ['800', 800, 80, 10.1]],
  platinum: [['950', 950, 95, 20.7], ['900', 900, 90, 20.2]],
};
export const FAM_L = { diamond: 'Diamond', simulant: 'Diamond simulant', gemstone: 'Gemstone' };
export const ROLE_L = { centre: 'Centre', side: 'Side', accent: 'Accent' };

// ============================================================ Metals
export function MetalsSection({ M, set }) {
  return (
    <>
      {M.metals.map((m, i) => {
        const b = ['metals', i];
        const missing = (BIS[m.id] || []).filter((x) => !m.purities.some((p) => p.k === x[0]));
        return (
          <Acc key={m.id} title={m.name} hint={`${m.purities.length} purities · ${m.colours.length} colours`} badge={<Tag>{m.code}</Tag>}>
            <Grid cols="md:grid-cols-4">
              <Field label="Metal name"><TextIn value={m.name} onChange={(v) => set([...b, 'name'], v)} /></Field>
              <Field label="Short code (SKU)"><TextIn value={m.code} onChange={(v) => set([...b, 'code'], v)} /></Field>
              <Field label="Rate is quoted"><Sel value={m.unit} onChange={(v) => set([...b, 'unit'], v)} options={[['g', 'Per gram'], ['10g', 'Per 10 g'], ['kg', 'Per kg']]} /></Field>
              <Field label="Base purity (the only rate typed)"><Sel value={m.base} onChange={(v) => set([...b, 'base'], v)} options={m.purities.map((p) => p.k)} /></Field>
            </Grid>
            <Check checked={m.huid} onChange={(v) => set([...b, 'huid'], v)} label="HUID hallmark needed on every piece" />
            <h3 className="text-sm font-semibold text-obsidian-200 mt-4">Purities</h3>
            <Table head={['Purity', 'Fineness', 'Pure %', 'Density g/cm³', 'Used for', 'Rate adjustment %', { t: 'Selling /g', r: 1 }, '']}>
              {m.purities.map((p, j) => {
                const r = rateOf(M, m.id, p.k), pb = [...b, 'purities', j];
                return (
                  <tr key={j}>
                    <td className="font-semibold">{m.base === p.k ? p.k : <TextIn className="!w-20" value={p.k} onChange={(v) => set([...pb, 'k'], v)} />}</td>
                    <td><NumIn className="!w-20" value={p.fine} onChange={(v) => set([...pb, 'fine'], v)} /></td>
                    <td><NumIn className="!w-20" value={p.pct} onChange={(v) => set([...pb, 'pct'], v)} /></td>
                    <td><NumIn className="!w-20" value={p.dens} onChange={(v) => set([...pb, 'dens'], v)} /></td>
                    <td><Sel value={p.use} onChange={(v) => set([...pb, 'use'], v)} options={[['jewellery', 'Jewellery'], ['coins', 'Coins, bars']]} /></td>
                    <td><NumIn className="!w-20" value={p.adj} onChange={(v) => set([...pb, 'adj'], v)} /></td>
                    <td className="text-right tabular-nums">{r ? inr(r.sell, 2) : '—'}</td>
                    <td>{p.k === m.base ? <Tag tone="gold">Base</Tag> : <DelBtn onClick={() => set([...b, 'purities'], m.purities.filter((_, x) => x !== j))} />}</td>
                  </tr>
                );
              })}
            </Table>
            <div className="flex flex-wrap gap-2">
              {missing.map((x) => (
                <button key={x[0]} type="button" className="btn-glass !px-3 !py-2 text-xs mt-3" onClick={() => set([...b, 'purities'], [...m.purities, { k: x[0], fine: x[1], pct: x[2], dens: x[3], use: 'jewellery', adj: 0 }].sort((a, c) => c.pct - a.pct))}>+ BIS {x[0]}</button>
              ))}
              <AddBtn onClick={() => set([...b, 'purities'], [...m.purities, { k: 'New', fine: 0, pct: 0, dens: 0, use: 'jewellery', adj: 0 }])}>Custom purity</AddBtn>
            </div>
            <h3 className="text-sm font-semibold text-obsidian-200 mt-5">Colours</h3>
            <ListEditor items={m.colours} onChange={(v) => set([...b, 'colours'], v)} placeholder="e.g. Two-tone" />
            <h3 className="text-sm font-semibold text-obsidian-200 mt-5">Plating <span className="text-xs text-obsidian-500 font-normal">— charged automatically for this metal and colour</span></h3>
            {(m.plating || []).length > 0 && (
              <Table head={['Colour', 'Charged', 'Charge ₹', 'Cost ₹', '']}>
                {m.plating.map((p, j) => (
                  <tr key={j}>
                    <td><Sel value={p.colour} onChange={(v) => set([...b, 'plating', j, 'colour'], v)} options={['', ...m.colours]} /></td>
                    <td><Sel value={p.method} onChange={(v) => set([...b, 'plating', j, 'method'], v)} options={[['perG', '₹ per g'], ['flat', 'Flat per piece']]} /></td>
                    <td><NumIn className="!w-24" value={p.value} onChange={(v) => set([...b, 'plating', j, 'value'], v)} /></td>
                    <td><NumIn className="!w-24" value={p.cost} onChange={(v) => set([...b, 'plating', j, 'cost'], v)} /></td>
                    <td><DelBtn onClick={() => set([...b, 'plating'], m.plating.filter((_, x) => x !== j))} /></td>
                  </tr>
                ))}
              </Table>
            )}
            <AddBtn onClick={() => set([...b, 'plating'], [...(m.plating || []), { colour: '', method: 'perG', value: 0, cost: 0 }])}>Add plating</AddBtn>
            {i > 0 && <div className="mt-4"><button type="button" className="text-xs text-ruby-400 hover:underline" onClick={() => window.confirm(`Remove ${m.name}? Products in it will have no rate.`) && set(['metals'], M.metals.filter((_, x) => x !== i))}>Remove this metal</button></div>}
          </Acc>
        );
      })}
      <AddBtn onClick={() => set(['metals'], [...M.metals, { id: uid('m'), name: 'New metal', code: '', unit: 'g', huid: false, paused: false, base: '', rate: 0, updated: '', purities: [], colours: [], plating: [] }])}>Add metal</AddBtn>
    </>
  );
}

// ============================================================ Lists
export function ListsSection({ M, set }) {
  const N = { occasions: 'Occasions', genders: 'For whom' };
  return (
    <Card title="Catalogue lists" hint="The choices on the product and set forms, and the filters in the shop. Collections have their own page under Catalog.">
      {Object.keys(N).map((k) => (
        <div key={k} className="mt-4">
          <h3 className="text-sm font-semibold text-obsidian-200">{N[k]}</h3>
          <ListEditor items={M.lists[k] || []} onChange={(v) => set(['lists', k], v)} />
        </div>
      ))}
    </Card>
  );
}

// ============================================================ Tax & rules
export function TaxSection({ M, set }) {
  const st = M.settings;
  return (
    <>
      <Card title="GST records" hint="GST on a finished piece is 3% of the whole value, making included. Confirm with your CA.">
        <Table head={['Name', 'Rate %', 'HSN / SAC', 'Effective from', '']}>
          {M.tax.map((t, i) => (
            <tr key={t.id}>
              <td><TextIn value={t.name} onChange={(v) => set(['tax', i, 'name'], v)} /></td>
              <td><NumIn className="!w-20" value={t.rate} onChange={(v) => set(['tax', i, 'rate'], v)} /></td>
              <td><TextIn className="!w-24" value={t.hsn} onChange={(v) => set(['tax', i, 'hsn'], v)} /></td>
              <td><input type="date" className="input-glass" value={t.from || ''} onChange={(e) => set(['tax', i, 'from'], e.target.value)} /></td>
              <td>{i ? <DelBtn onClick={() => set(['tax'], M.tax.filter((_, x) => x !== i))} /> : <Tag tone="gold">Default</Tag>}</td>
            </tr>
          ))}
        </Table>
        <AddBtn onClick={() => set(['tax'], [...M.tax, { id: uid('tx'), name: 'New GST record', rate: 3, hsn: '', from: new Date().toISOString().slice(0, 10) }])}>Add GST record</AddBtn>
      </Card>
      <Card title="Discounts and coupons">
        <Note>Discounts and coupons reduce the <b>making charge only</b>. Metal, wastage, stones and setting are never discounted, and no discount may push the margin below the floor.</Note>
        <Grid>
          <Field label="A discount can take at most (% of making)"><Sel value={String(st.discMaxPct)} onChange={(v) => set(['settings', 'discMaxPct'], Number(v))} options={['25', '40', '50', '60', '75', '90', '100'].map((v) => [v, v + '%'])} /></Field>
          <Field label="Lowest margin allowed (% of price before GST)" hint="Each jewellery type can set its own"><NumIn value={st.marginFloor} onChange={(v) => set(['settings', 'marginFloor'], v)} /></Field>
        </Grid>
      </Card>
      <Card title="Prices">
        <Grid cols="md:grid-cols-4">
          <Field label="Round final prices to"><Sel value={st.rounding} onChange={(v) => set(['settings', 'rounding'], v)} options={[['exact', 'Exact, to the paisa'], ['1', 'Nearest ₹1'], ['10', 'Nearest ₹10'], ['100', 'Nearest ₹100'], ['99', 'End in 99']]} /></Field>
          <Field label="Hold price at checkout (minutes)"><NumIn value={st.priceLock} onChange={(v) => set(['settings', 'priceLock'], v)} /></Field>
          <Field label="Weight decimals"><Sel value={String(st.weightDp)} onChange={(v) => set(['settings', 'weightDp'], Number(v))} options={['2', '3']} /></Field>
          <Field label="1 ratti = carats"><NumIn value={st.ratti} onChange={(v) => set(['settings', 'ratti'], v)} /></Field>
        </Grid>
        <div className="mt-3"><Check checked={st.gemstones} onChange={(v) => set(['settings', 'gemstones'], v)} label="This business sells gemstones (ruby, sapphire, emerald…)" /></div>
      </Card>
    </>
  );
}
