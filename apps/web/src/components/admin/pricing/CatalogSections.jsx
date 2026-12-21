import { Card, Grid, Field, TextIn, NumIn, Sel, Check, AddBtn, DelBtn, Table, Tag, Note, uid } from './ui';

export const FAM_L = { diamond: 'Diamond', simulant: 'Diamond simulant', gemstone: 'Gemstone' };
export const ROLE_L = { centre: 'Centre', side: 'Side', accent: 'Accent' };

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
