import { Grid, Field, TextIn, NumIn, NameIn, Sel, Chips, ListEditor, AddBtn, DelBtn, Table, Tag, freshName } from './ui';
import { FAM_L } from './CatalogSections';
import MakingRules from './MakingRules';
import StoneTypes from './StoneTypes';
import SettingStyles from './SettingStyles';
import GradesAndSizes from './GradesAndSizes';

// ============================================================ Gemstone Master
// One section of the Gemstone Master or Making & charges; the sidebar picks which one is open (?part=…).
function Part({ id, open, hint, children }) {
  if (id !== open) return null;
  return <section className="glass-panel p-5 lg:p-6 !overflow-clip">{hint && <p className="text-sm text-obsidian-400 mb-3">{hint}</p>}{children}</section>;
}
export function StonesSection({ M, set, part }) {
  const G = M.stones;
  const banned = String(M.settings.banned || '').split(',').map((x) => x.trim()).filter(Boolean);
  return (
    <>
      <Part id="types" open={part} hint="Diamonds, simulants and gemstones you set in jewellery">
        <StoneTypes M={M} set={set} />
      </Part>

      <Part id="shapes" open={part} hint="Price % is used when a shape has no own rate (Round = 100%)">
        <Table head={['Shape', 'Code', 'Price % of Round', '']}>
          {G.shapes.map((s, i) => (
            <tr key={i}><td><NameIn M={M} set={set} kind="shapes" index={i} /></td><td><TextIn className="!w-20" value={s.code} onChange={(v) => set(['stones', 'shapes', i, 'code'], v)} /></td><td><NumIn className="!w-24" value={s.pct} onChange={(v) => set(['stones', 'shapes', i, 'pct'], v)} /></td><td>{i ? <DelBtn onClick={() => set(['stones', 'shapes'], G.shapes.filter((_, x) => x !== i))} /> : <Tag tone="gold">Base</Tag>}</td></tr>
          ))}
        </Table>
        <AddBtn onClick={() => set(['stones', 'shapes'], [...G.shapes, { name: freshName(G.shapes, 'New shape'), code: '', pct: 100 }])}>Add shape</AddBtn>
      </Part>

      <Part id="scales" open={part}>
        <GradesAndSizes M={M} set={set} />
      </Part>

      <Part id="settings" open={part} hint="Names only: each stone on a product picks one and its page shows it. The setting work is priced in Making charges.">
        <SettingStyles M={M} set={set} />
      </Part>

      <Part id="labs" open={part} hint="Charge added when a product carries the certificate">
        <Table head={['Lab', 'Charge ₹', 'For', '']}>
          {G.labs.map((l, i) => (<tr key={i}><td><NameIn className="!w-32" M={M} set={set} kind="labs" index={i} /></td><td><NumIn className="!w-24" value={l.charge} onChange={(v) => set(['stones', 'labs', i, 'charge'], v)} /></td><td><Chips all={Object.entries(FAM_L)} on={l.fams} onChange={(v) => set(['stones', 'labs', i, 'fams'], v)} /></td><td><DelBtn onClick={() => set(['stones', 'labs'], G.labs.filter((_, x) => x !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['stones', 'labs'], [...G.labs, { name: freshName(G.labs, 'New lab'), charge: 0, fams: ['diamond'] }])}>Add lab</AddBtn>
      </Part>

      <Part id="naming" open={part} hint='Words not allowed in a laboratory-grown diamond name. IS 19469:2025: "diamond" alone means natural. Confirm the list with your compliance adviser.'>
        <ListEditor items={banned} onChange={(v) => set(['settings', 'banned'], v.map((x) => x.replace(/,/g, ' ').trim()).join(', '))} placeholder="e.g. lab diamond" />
      </Part>
    </>
  );
}

// ============================================================ Making & charges
export function MakingSection({ M, set, part }) {
  const K = M.making, st = M.settings;
  return (
    <>
      <Part id="rules" open={part}><MakingRules M={M} set={set} /></Part>
      <Part id="complexity" open={part} hint="Picked on each product; raises making for detailed or handmade designs">
        <Table head={['Level', 'Extra on making %', '']}>
          {K.complexity.map((x, i) => (<tr key={i}><td><NameIn M={M} set={set} kind="complexity" index={i} /></td><td><NumIn className="!w-24" value={x.pct} onChange={(v) => set(['making', 'complexity', i, 'pct'], v)} /></td><td>{i ? <DelBtn onClick={() => set(['making', 'complexity'], K.complexity.filter((_, j) => j !== i))} /> : <Tag tone="gold">Default</Tag>}</td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'complexity'], [...K.complexity, { name: freshName(K.complexity, 'New level'), pct: 0 }])}>Add level</AddBtn>
      </Part>
      <Part id="work" open={part} hint="Enamel, filigree and other work picked on a product">
        <Table head={['Work', 'Charged as', 'Amount', 'Your cost % of charge', '']}>
          {K.extras.map((x, i) => (<tr key={i}><td><NameIn M={M} set={set} kind="extras" index={i} /></td><td><Sel value={x.type} onChange={(v) => set(['making', 'extras', i, 'type'], v)} options={[['pct', '% of making'], ['flat', 'Flat ₹']]} /></td><td><NumIn className="!w-24" value={x.value} onChange={(v) => set(['making', 'extras', i, 'value'], v)} /></td><td><NumIn className="!w-24" value={x.cost} onChange={(v) => set(['making', 'extras', i, 'cost'], v)} /></td><td><DelBtn onClick={() => set(['making', 'extras'], K.extras.filter((_, j) => j !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'extras'], [...K.extras, { name: freshName(K.extras, 'New work'), type: 'pct', value: 0, cost: 50 }])}>Add extra work</AddBtn>
      </Part>
      <Part id="wastage" open={part} hint="Defaults used when a rule has none">
        <Grid>
          <Field label="Default wastage / VA (% of metal value)"><NumIn value={st.wastage} onChange={(v) => set(['settings', 'wastage'], v)} /></Field>
          <Field label="Metal you really lose (% of metal value)" hint="Counted as cost; wastage above this is margin"><NumIn value={st.realLoss} onChange={(v) => set(['settings', 'realLoss'], v)} /></Field>
          <Field label="Wastage on the website" hint="Admins always see it"><Sel value={st.wastageWeb} onChange={(v) => set(['settings', 'wastageWeb'], v)} options={[['hide', 'Hide: include it in making'], ['show', 'Show as its own line']]} /></Field>
          <Field label="Hallmarking fee per piece ₹"><NumIn value={st.hallmarkFee} onChange={(v) => set(['settings', 'hallmarkFee'], v)} /></Field>
          <Field label="Hallmarking fee is"><Sel value={st.hallmarkIn} onChange={(v) => set(['settings', 'hallmarkIn'], v)} options={[['cost', 'Your cost only'], ['price', 'Added to the price']]} /></Field>
        </Grid>
      </Part>
      <Part id="addons" open={part} hint="Paid extras the customer can pick">
        <Table head={['Add-on', 'Price ₹', 'Your cost ₹', 'Extra days', '']}>
          {K.addons.map((x, i) => (<tr key={i}><td><TextIn value={x.name} onChange={(v) => set(['making', 'addons', i, 'name'], v)} /></td><td><NumIn className="!w-24" value={x.price} onChange={(v) => set(['making', 'addons', i, 'price'], v)} /></td><td><NumIn className="!w-24" value={x.cost} onChange={(v) => set(['making', 'addons', i, 'cost'], v)} /></td><td><NumIn className="!w-20" value={x.days} onChange={(v) => set(['making', 'addons', i, 'days'], v)} /></td><td><DelBtn onClick={() => set(['making', 'addons'], K.addons.filter((_, j) => j !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'addons'], [...K.addons, { name: 'New add-on', price: 0, cost: 0, days: 0 }])}>Add add-on</AddBtn>
      </Part>
    </>
  );
}
