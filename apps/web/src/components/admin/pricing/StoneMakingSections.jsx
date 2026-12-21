import { useState } from 'react';
import { Grid, Field, TextIn, NumIn, Sel, Check, Chips, ListEditor, AddBtn, DelBtn, Table, Tag, Note, uid, num } from './ui';
import { FAM_L } from './CatalogSections';
import MakingRules from './MakingRules';
import StoneTypes from './StoneTypes';

const famKey = (f) => (f === 'gemstone' ? 'gemstone' : 'diamond');
const groupsOf = (M, fam) => (M.stones.groups[famKey(fam)] || []).slice().sort((a, b) => num(a.from) - num(b.from));
export function groupLabel(M, fam, g) {
  const L = groupsOf(M, fam), i = L.findIndex((x) => x.id === g.id), nx = L[i + 1];
  if (!nx) return `${num(g.from).toFixed(2)} ct and above`;
  const hi = (num(nx.from) - 0.01).toFixed(2);
  return num(g.from) <= 0 ? `up to ${hi} ct` : `${num(g.from).toFixed(2)}–${hi} ct`;
}

// ============================================================ Gemstone Master
// One section of the Gemstone Master or Making & charges; the sidebar picks which one is open (?part=…).
function Part({ id, open, hint, children }) {
  if (id !== open) return null;
  return <section className="glass-panel mt-4 p-5 lg:p-6">{hint && <p className="text-sm text-obsidian-400 mb-3">{hint}</p>}{children}</section>;
}
export function StonesSection({ M, set, part }) {
  const G = M.stones;
  const [mmShape, setMmShape] = useState('Round');
  const mms = G.mm.map((r, i) => ({ r, i })).filter((x) => x.r.shape === mmShape).sort((a, b) => num(a.r.mm) - num(b.r.mm));
  const grp = (fam) => {
    const L = groupsOf(M, fam);
    return (
      <>
        <Table head={['From ct per stone', 'Range', 'Priced by', '']}>
          {L.map((g) => { const i = G.groups[fam].indexOf(g); return (
            <tr key={g.id}>
              <td><NumIn className="!w-24" value={g.from} onChange={(v) => set(['stones', 'groups', fam, i, 'from'], v)} /></td>
              <td className="text-xs text-obsidian-400">{groupLabel(M, fam, g)}</td>
              <td><Check checked={g.melee} onChange={(v) => set(['stones', 'groups', fam, i, 'melee'], v)} label={fam === 'gemstone' ? 'Small stones (grade only)' : 'Parcel grade (melee)'} /></td>
              <td><DelBtn onClick={() => set(['stones', 'groups', fam], G.groups[fam].filter((_, x) => x !== i))} /></td>
            </tr>); })}
        </Table>
        <AddBtn onClick={() => set(['stones', 'groups', fam], [...G.groups[fam], { id: uid(fam === 'gemstone' ? 'g' : 'd'), from: 0, melee: false }])}>Add size group</AddBtn>
      </>
    );
  };
  return (
    <>
      <Note>Stones are sold only set in jewellery. Certified stones are attached to a product with a fixed or rate-list price.</Note>
      <Part id="types" open={part} hint="Diamonds, simulants and gemstones you set in jewellery">
        <StoneTypes M={M} set={set} />
      </Part>

      <Part id="shapes" open={part} hint="Price % is used when a shape has no own rate (Round = 100%)">
        <Table head={['Shape', 'Code', 'Price % of Round', '']}>
          {G.shapes.map((s, i) => (
            <tr key={i}><td><TextIn value={s.name} onChange={(v) => set(['stones', 'shapes', i, 'name'], v)} /></td><td><TextIn className="!w-20" value={s.code} onChange={(v) => set(['stones', 'shapes', i, 'code'], v)} /></td><td><NumIn className="!w-24" value={s.pct} onChange={(v) => set(['stones', 'shapes', i, 'pct'], v)} /></td><td>{i ? <DelBtn onClick={() => set(['stones', 'shapes'], G.shapes.filter((_, x) => x !== i))} /> : <Tag tone="gold">Base</Tag>}</td></tr>
          ))}
        </Table>
        <AddBtn onClick={() => set(['stones', 'shapes'], [...G.shapes, { name: 'New shape', code: '', pct: 100 }])}>Add shape</AddBtn>
      </Part>

      <Part id="grades" open={part} hint="Clarity and colour are fixed scales; parcel and gemstone grades are yours">
        <h3 className="text-sm text-obsidian-200 mt-2">Parcel grades for small diamonds</h3><ListEditor items={G.parcel} onChange={(v) => set(['stones', 'parcel'], v)} placeholder="e.g. VVS-FG" />
        <h3 className="text-sm text-obsidian-200 mt-4">Gemstone grades</h3><ListEditor items={G.grades} onChange={(v) => set(['stones', 'grades'], v)} placeholder="e.g. Commercial" />
      </Part>

      <Part id="groups" open={part} hint="Stone prices jump between these carat bands; match them to your supplier list">
        <div className="grid lg:grid-cols-2 gap-6"><div><h3 className="text-sm text-obsidian-200">Diamonds and simulants</h3>{grp('diamond')}</div><div><h3 className="text-sm text-obsidian-200">Gemstones</h3>{grp('gemstone')}</div></div>
      </Part>

      <Part id="mm" open={part} hint="Pick a stone size in mm on a product and the carat fills itself">
        <div className="max-w-xs"><Field label="Shape"><Sel value={mmShape} onChange={setMmShape} options={G.shapes.map((s) => s.name)} /></Field></div>
        <Table head={['Size (mm)', 'Carat per stone', '']}>
          {mms.map((x) => (<tr key={x.i}><td><NumIn className="!w-24" value={x.r.mm} onChange={(v) => set(['stones', 'mm', x.i, 'mm'], v)} /></td><td><NumIn className="!w-24" value={x.r.ct} onChange={(v) => set(['stones', 'mm', x.i, 'ct'], v)} /></td><td><DelBtn onClick={() => set(['stones', 'mm'], G.mm.filter((_, j) => j !== x.i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['stones', 'mm'], [...G.mm, { shape: mmShape, mm: 0, ct: 0 }])}>Add size for {mmShape}</AddBtn>
      </Part>

      <Part id="settings" open={part} hint="Charge and your cost, by stone size">
        {G.settings.map((s, i) => { const b = ['stones', 'settings', i]; return (
          <div key={i} className="mt-3 p-4 rounded-xl border border-white/10">
            <div className="flex justify-between"><b className="text-obsidian-100">{s.name}</b><DelBtn onClick={() => set(['stones', 'settings'], G.settings.filter((_, x) => x !== i))} /></div>
            <Grid><Field label="Setting name"><TextIn value={s.name} onChange={(v) => set([...b, 'name'], v)} /></Field><Field label="Charged per"><Sel value={s.per} onChange={(v) => set([...b, 'per'], v)} options={[['stone', 'Stone'], ['ct', 'Carat'], ['piece', 'Piece of jewellery']]} /></Field><Field label="What it is"><TextIn value={s.desc || ''} onChange={(v) => set([...b, 'desc'], v)} /></Field></Grid>
            <Table head={['Stones up to (ct each)', 'Charge ₹', 'Your cost ₹', '']}>
              {s.bands.map((x, j) => (<tr key={j}><td><NumIn className="!w-24" value={x.to} onChange={(v) => set([...b, 'bands', j, 'to'], v)} /></td><td><NumIn className="!w-24" value={x.charge} onChange={(v) => set([...b, 'bands', j, 'charge'], v)} /></td><td><NumIn className="!w-24" value={x.cost} onChange={(v) => set([...b, 'bands', j, 'cost'], v)} /></td><td><DelBtn onClick={() => set([...b, 'bands'], s.bands.filter((_, y) => y !== j))} /></td></tr>))}
            </Table>
            <AddBtn onClick={() => set([...b, 'bands'], [...s.bands, { to: 99, charge: 0, cost: 0 }])}>Add size band</AddBtn>
          </div>); })}
        <AddBtn onClick={() => set(['stones', 'settings'], [...G.settings, { name: 'New setting', per: 'stone', desc: '', bands: [{ to: 99, charge: 0, cost: 0 }] }])}>Add setting style</AddBtn>
      </Part>

      <Part id="labs" open={part} hint="Charge added when a product carries the certificate">
        <Table head={['Lab', 'Charge ₹', 'For', '']}>
          {G.labs.map((l, i) => (<tr key={i}><td><TextIn className="!w-28" value={l.name} onChange={(v) => set(['stones', 'labs', i, 'name'], v)} /></td><td><NumIn className="!w-24" value={l.charge} onChange={(v) => set(['stones', 'labs', i, 'charge'], v)} /></td><td><Chips all={Object.entries(FAM_L)} on={l.fams} onChange={(v) => set(['stones', 'labs', i, 'fams'], v)} /></td><td><DelBtn onClick={() => set(['stones', 'labs'], G.labs.filter((_, x) => x !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['stones', 'labs'], [...G.labs, { name: 'New lab', charge: 0, fams: ['diamond'] }])}>Add lab</AddBtn>
      </Part>

      <Part id="naming" open={part} hint="Checked on every laboratory-grown diamond name">
        <Field label="Words not allowed in laboratory-grown diamond names (comma separated)" hint='IS 19469:2025: "diamond" alone means natural. Confirm the list with your compliance adviser.'>
          <textarea className="input-glass min-h-[80px]" value={M.settings.banned || ''} onChange={(e) => set(['settings', 'banned'], e.target.value)} />
        </Field>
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
          {K.complexity.map((x, i) => (<tr key={i}><td><TextIn value={x.name} onChange={(v) => set(['making', 'complexity', i, 'name'], v)} /></td><td><NumIn className="!w-24" value={x.pct} onChange={(v) => set(['making', 'complexity', i, 'pct'], v)} /></td><td>{i ? <DelBtn onClick={() => set(['making', 'complexity'], K.complexity.filter((_, j) => j !== i))} /> : <Tag tone="gold">Default</Tag>}</td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'complexity'], [...K.complexity, { name: 'New level', pct: 0 }])}>Add level</AddBtn>
      </Part>
      <Part id="work" open={part} hint="Enamel, filigree and other work picked on a product">
        <Table head={['Work', 'Charged as', 'Amount', 'Your cost % of charge', '']}>
          {K.extras.map((x, i) => (<tr key={i}><td><TextIn value={x.name} onChange={(v) => set(['making', 'extras', i, 'name'], v)} /></td><td><Sel value={x.type} onChange={(v) => set(['making', 'extras', i, 'type'], v)} options={[['pct', '% of making'], ['flat', 'Flat ₹']]} /></td><td><NumIn className="!w-24" value={x.value} onChange={(v) => set(['making', 'extras', i, 'value'], v)} /></td><td><NumIn className="!w-24" value={x.cost} onChange={(v) => set(['making', 'extras', i, 'cost'], v)} /></td><td><DelBtn onClick={() => set(['making', 'extras'], K.extras.filter((_, j) => j !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'extras'], [...K.extras, { name: 'New work', type: 'pct', value: 0, cost: 50 }])}>Add extra work</AddBtn>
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
