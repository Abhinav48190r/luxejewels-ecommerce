import { inr } from '../../../services/pricingEngineService';
import { Card, Acc, Grid, Field, TextIn, NumIn, Sel, Check, Chips, ListEditor, AddBtn, DelBtn, Table, Tag, Note, uid } from './ui';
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

// ============================================================ Sizes
function weightAt(ch, w0, size) {
  const L = ch.sizes.map((s) => String(s.l)), b = L.indexOf(String(ch.base)), i = L.indexOf(String(size)), d = b < 0 || i < 0 ? 0 : i - b;
  if (ch.mode === 'grams') return w0 + d * Number(ch.step || 0);
  if (ch.mode === 'pct') return w0 * (1 + (d * Number(ch.step || 0)) / 100);
  return Number(ch.base) ? (w0 * Number(size)) / Number(ch.base) : w0;
}
export function SizesSection({ M, set }) {
  return (
    <>
      {M.sizes.map((c, i) => {
        const b = ['sizes', i];
        const used = M.cats.some((x) => x.chart === c.id);
        return (
          <Acc key={c.id} title={c.name} hint={`${c.sizes.length} sizes · base ${c.base} · ${c.mode === 'grams' ? `+${c.step} g per step` : c.mode === 'pct' ? `${c.step}% per step` : 'follows length'}`}>
            <Grid cols="md:grid-cols-4">
              <Field label="Chart name"><TextIn value={c.name} onChange={(v) => set([...b, 'name'], v)} /></Field>
              <Field label="Base size" hint="Product weight is typed for this size"><Sel value={c.base} onChange={(v) => set([...b, 'base'], v)} options={c.sizes.map((s) => s.l)} /></Field>
              <Field label="How weight changes with size"><Sel value={c.mode} onChange={(v) => set([...b, 'mode'], v)} options={[['grams', 'Fixed grams per size step'], ['pct', '% per size step'], ['length', 'Follows length (chains, bracelets)']]} /></Field>
              {c.mode !== 'length' && <Field label={c.mode === 'grams' ? 'Grams per step (18K gold)' : '% per step'}><NumIn value={c.step} onChange={(v) => set([...b, 'step'], v)} /></Field>}
            </Grid>
            <Table head={['Size', 'Measure (mm)', 'Other system', '']}>
              {c.sizes.map((s, j) => (
                <tr key={j}>
                  <td><TextIn className="!w-24" value={s.l} onChange={(v) => set([...b, 'sizes', j, 'l'], v)} /></td>
                  <td><NumIn className="!w-24" value={s.mm} onChange={(v) => set([...b, 'sizes', j, 'mm'], v)} /></td>
                  <td><TextIn className="!w-32" placeholder="e.g. UK M" value={s.alt} onChange={(v) => set([...b, 'sizes', j, 'alt'], v)} /></td>
                  <td><DelBtn onClick={() => set([...b, 'sizes'], c.sizes.filter((_, x) => x !== j))} /></td>
                </tr>
              ))}
            </Table>
            <AddBtn onClick={() => set([...b, 'sizes'], [...c.sizes, { l: '', mm: 0, alt: '' }])}>Add size</AddBtn>
            {c.sizes.length > 0 && <p className="text-xs text-obsidian-500 mt-3">A 3.000 g design at the base size weighs: {c.sizes.map((s) => `${s.l}: ${weightAt(c, 3, s.l).toFixed(3)} g`).join(' · ')}</p>}
            <Field label="Size guide shown to customers"><textarea className="input-glass min-h-[70px]" value={c.guide || ''} onChange={(e) => set([...b, 'guide'], e.target.value)} /></Field>
            <div className="mt-3"><button type="button" className="text-xs text-ruby-400 hover:underline disabled:opacity-40" disabled={used} title={used ? 'A jewellery type uses this chart' : ''} onClick={() => set(['sizes'], M.sizes.filter((_, x) => x !== i))}>Remove chart{used ? ' (in use)' : ''}</button></div>
          </Acc>
        );
      })}
      <AddBtn onClick={() => set(['sizes'], [...M.sizes, { id: uid('sz'), name: 'New size chart', base: '', mode: 'grams', step: 0, sizes: [], guide: '' }])}>Add size chart</AddBtn>
    </>
  );
}

// ============================================================ Jewellery types
export function TypesSection({ M, set }) {
  const G = M.stones;
  return (
    <>
      <Note>Each type is a template: picking it on a product or a set component fills the size chart, making rule, GST and stone positions.</Note>
      {M.cats.map((c, i) => {
        const b = ['cats', i];
        return (
          <Acc key={c.id} title={c.name} hint={`${c.prefix} · ${c.chart ? (M.sizes.find((s) => s.id === c.chart) || {}).name : 'no sizes'} · ${c.positions.length} stone positions`} badge={c.sold === 'pair' ? <Tag tone="gold">Pair</Tag> : null}>
            <Grid cols="md:grid-cols-4">
              <Field label="Type name"><TextIn value={c.name} onChange={(v) => set([...b, 'name'], v)} /></Field>
              <Field label="SKU prefix"><TextIn value={c.prefix} onChange={(v) => set([...b, 'prefix'], v)} /></Field>
              <Field label="Size chart"><Sel value={c.chart} onChange={(v) => set([...b, 'chart'], v)} options={[['', 'No sizes'], ...M.sizes.map((s) => [s.id, s.name])]} /></Field>
              <Field label="Size label for customers"><TextIn value={c.sizeLabel} placeholder="e.g. Ring size" onChange={(v) => set([...b, 'sizeLabel'], v)} /></Field>
              <Field label="Sold as"><Sel value={c.sold} onChange={(v) => set([...b, 'sold'], v)} options={[['single', 'Single piece'], ['pair', 'Pair (stones and weight × 2)']]} /></Field>
              <Field label="Making rule"><Sel value={c.rule} onChange={(v) => set([...b, 'rule'], v)} options={[['', 'Automatic (best match)'], ...M.making.rules.map((r) => [r.id, r.name])]} /></Field>
              <Field label="GST"><Sel value={c.gst} onChange={(v) => set([...b, 'gst'], v)} options={M.tax.map((t) => [t.id, `${t.name} ${t.rate}%`])} /></Field>
              <Field label="Lowest margin (%)"><NumIn value={c.floor} placeholder={`Default ${M.settings.marginFloor}%`} onChange={(v) => set([...b, 'floor'], v)} /></Field>
              <Field label="Price on the website"><Sel value={c.display} onChange={(v) => set([...b, 'display'], v)} options={[['price', 'Show price'], ['request', 'Price on request']]} /></Field>
              <Field label="Wastage on the website"><Sel value={c.wastageWeb} onChange={(v) => set([...b, 'wastageWeb'], v)} options={[['default', 'Use default'], ['show', 'Show as its own line'], ['hide', 'Hide inside making']]} /></Field>
              <Field label="Extra field on products"><TextIn value={c.extraLabel} placeholder="e.g. Back type, Clasp" onChange={(v) => set([...b, 'extraLabel'], v)} /></Field>
              <Field label="Discounts"><Check checked={c.discountable} onChange={(v) => set([...b, 'discountable'], v)} label="Offers and coupons allowed" /></Field>
            </Grid>
            <h3 className="text-sm font-semibold text-obsidian-200 mt-4">Sub-types</h3>
            <ListEditor items={c.subs} onChange={(v) => set([...b, 'subs'], v)} placeholder="e.g. Couple bands" />
            {c.extraLabel && (<><h3 className="text-sm font-semibold text-obsidian-200 mt-4">{c.extraLabel} options</h3><ListEditor items={c.extraOptions} onChange={(v) => set([...b, 'extraOptions'], v)} /></>)}
            <h3 className="text-sm font-semibold text-obsidian-200 mt-5">Stone positions template</h3>
            {c.positions.map((p, j) => {
              const pb = [...b, 'positions', j];
              const mm = G.mm.filter((r) => r.shape === p.shape).sort((x, y) => x.mm - y.mm);
              return (
                <div key={j} className="mt-3 p-4 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between"><b className="text-obsidian-100">{j + 1}. {p.name}</b><span className="flex items-center gap-2"><Tag>{ROLE_L[p.role]}</Tag><DelBtn onClick={() => set([...b, 'positions'], c.positions.filter((_, x) => x !== j))} /></span></div>
                  <Grid cols="md:grid-cols-4">
                    <Field label="Position name"><TextIn value={p.name} onChange={(v) => set([...pb, 'name'], v)} /></Field>
                    <Field label="Role"><Sel value={p.role} onChange={(v) => set([...pb, 'role'], v)} options={Object.entries(ROLE_L)} /></Field>
                    <Field label="Default setting"><Sel value={p.setting} onChange={(v) => set([...pb, 'setting'], v)} options={G.settings.map((s) => s.name)} /></Field>
                    <Field label="Default shape"><Sel value={p.shape} onChange={(v) => set([...pb, 'shape'], v)} options={G.shapes.map((s) => s.name)} /></Field>
                    <Field label="Default size (mm)"><Sel value={String(p.mm)} onChange={(v) => set([...pb, 'mm'], Number(v))} options={mm.map((r) => [String(r.mm), `${r.mm} mm ≈ ${r.ct} ct`])} /></Field>
                    <Field label="Default pieces"><NumIn value={p.pcs} onChange={(v) => set([...pb, 'pcs'], v)} /></Field>
                    <Field label="Most stones allowed"><NumIn value={p.max} onChange={(v) => set([...pb, 'max'], v)} /></Field>
                    {p.follows && <Field label="Extra stones per size step"><NumIn value={p.pcsStep} onChange={(v) => set([...pb, 'pcsStep'], v)} /></Field>}
                  </Grid>
                  <Field label="Where it sits"><TextIn value={p.where} onChange={(v) => set([...pb, 'where'], v)} /></Field>
                  <div className="text-xs text-obsidian-400 mt-3">Stone families allowed</div>
                  <Chips all={Object.entries(FAM_L)} on={p.fams} onChange={(v) => set([...pb, 'fams'], v)} />
                  <div className="flex flex-wrap gap-4 mt-2">
                    <Check checked={p.choose} onChange={(v) => set([...pb, 'choose'], v)} label="Customer chooses the stone" />
                    <Check checked={p.follows} onChange={(v) => set([...pb, 'follows'], v)} label="Count grows with size / length" />
                  </div>
                </div>
              );
            })}
            {!c.positions.length && <p className="text-xs text-obsidian-500 mt-2">No stones on this type.</p>}
            <AddBtn onClick={() => set([...b, 'positions'], [...c.positions, { name: 'New position', role: 'accent', fams: ['diamond'], setting: 'Pavé', shape: 'Round', mm: 1.3, pcs: 4, choose: false, required: false, max: 50, follows: false, pcsStep: 0, slot: '', where: '' }])}>Add stone position</AddBtn>
            {M.cats.length > 1 && <div className="mt-4"><button type="button" className="text-xs text-ruby-400 hover:underline" onClick={() => window.confirm(`Remove the ${c.name} type? Products using it fall back to the first type.`) && set(['cats'], M.cats.filter((_, x) => x !== i))}>Remove this type</button></div>}
          </Acc>
        );
      })}
      <AddBtn onClick={() => set(['cats'], [...M.cats, { id: uid('c'), name: 'New type', parent: '', prefix: 'NW', chart: '', sizeLabel: '', sold: 'single', rule: '', gst: 'gst3', floor: '', display: 'price', wastageWeb: 'default', discountable: true, extraLabel: '', extraOptions: [], subs: [], positions: [] }])}>Add jewellery type</AddBtn>
    </>
  );
}

// ============================================================ Lists
export function ListsSection({ M, set }) {
  const N = { collections: 'Collections', sections: 'Store sections (Best sellers, New arrivals…)', occasions: 'Occasions', genders: 'For whom', styles: 'Styles' };
  return (
    <Card title="Catalogue lists" hint="These become the dropdowns and chips on the product and set forms, so nobody types them by hand.">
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
