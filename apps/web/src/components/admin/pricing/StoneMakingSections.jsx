import { Grid, Field, TextIn, NumIn, NameIn, Sel, Chips, ListEditor, AddBtn, DelBtn, Table, Tag, freshName, uid, num } from './ui';
import { FAM_L } from './CatalogSections';
import MakingRules from './MakingRules';
import StoneTypes from './StoneTypes';
import SettingStyles from './SettingStyles';
import CaratSizes from './CaratSizes';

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
  return <section className="glass-panel p-5 lg:p-6 !overflow-clip">{hint && <p className="text-sm text-obsidian-400 mb-3">{hint}</p>}{children}</section>;
}
export function StonesSection({ M, set, part }) {
  const G = M.stones;
  const banned = String(M.settings.banned || '').split(',').map((x) => x.trim()).filter(Boolean);
  const grp = (fam) => {
    const L = groupsOf(M, fam);
    return (
      <>
        <Table head={['From (ct each)', 'Range', fam === 'gemstone' ? 'Grade only' : 'Parcel grade', '']}>
          {L.map((g) => { const i = G.groups[fam].indexOf(g); return (
            <tr key={g.id}>
              <td><NumIn className="!w-24" value={g.from} onChange={(v) => set(['stones', 'groups', fam, i, 'from'], v)} /></td>
              <td className="text-xs text-obsidian-400">{groupLabel(M, fam, g)}</td>
              <td><input type="checkbox" className="w-4 h-4 accent-gold-600" aria-label={`${groupLabel(M, fam, g)}: priced by ${fam === 'gemstone' ? 'grade only' : 'parcel grade'}`} checked={!!g.melee} onChange={(e) => set(['stones', 'groups', fam, i, 'melee'], e.target.checked)} /></td>
              <td><DelBtn onClick={() => set(['stones', 'groups', fam], G.groups[fam].filter((_, x) => x !== i))} /></td>
            </tr>); })}
        </Table>
        <AddBtn onClick={() => set(['stones', 'groups', fam], [...G.groups[fam], { id: uid(fam === 'gemstone' ? 'g' : 'd'), from: 0, melee: false }])}>Add size group</AddBtn>
      </>
    );
  };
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

      <Part id="grades" open={part} hint="Clarity and colour are fixed scales; parcel and gemstone grades are yours">
        <h3 className="text-sm text-obsidian-200 mt-2">Parcel grades for small diamonds</h3><ListEditor items={G.parcel} onChange={(v) => set(['stones', 'parcel'], v)} placeholder="e.g. VVS-FG" />
        <h3 className="text-sm text-obsidian-200 mt-4">Gemstone grades</h3><ListEditor items={G.grades} onChange={(v) => set(['stones', 'grades'], v)} placeholder="e.g. Commercial" />
      </Part>

      <Part id="groups" open={part} hint="Stone prices jump between these carat bands; match them to your supplier list. Tick the small sizes you buy as mixed parcels or by grade alone.">
        <div className="grid lg:grid-cols-2 gap-6"><div className="min-w-0"><h3 className="text-sm text-obsidian-200">Diamonds and simulants</h3>{grp('diamond')}</div><div className="min-w-0"><h3 className="text-sm text-obsidian-200">Gemstones</h3>{grp('gemstone')}</div></div>
      </Part>

      <Part id="mm" open={part} hint="Pick a stone size in mm on a product and the carat fills itself">
        <CaratSizes M={M} set={set} />
      </Part>

      <Part id="settings" open={part} hint="A stone takes the charge of the first size band it fits in">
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
