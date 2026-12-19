import { useState } from 'react';
import toast from 'react-hot-toast';
import { inr } from '../../../services/pricingEngineService';
import { Card, Acc, Grid, Field, TextIn, NumIn, Sel, Check, Chips, ListEditor, AddBtn, DelBtn, Table, Tag, Note, uid, num } from './ui';
import { FAM_L } from './CatalogSections';

const CLAR = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1', 'I2', 'I3'];
const COLR = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
const NAT_L = { natural: 'Natural', lab: 'Laboratory-grown / created', imitation: 'Imitation' };
const famKey = (f) => (f === 'gemstone' ? 'gemstone' : 'diamond');
const groupsOf = (M, fam) => (M.stones.groups[famKey(fam)] || []).slice().sort((a, b) => num(a.from) - num(b.from));
export function groupLabel(M, fam, g) {
  const L = groupsOf(M, fam), i = L.findIndex((x) => x.id === g.id), nx = L[i + 1];
  if (!nx) return `${num(g.from).toFixed(2)} ct and above`;
  const hi = (num(nx.from) - 0.01).toFixed(2);
  return num(g.from) <= 0 ? `up to ${hi} ct` : `${num(g.from).toFixed(2)}–${hi} ct`;
}
const qualities = (t, g) => {
  if (t.family === 'gemstone') return t.grades.slice();
  if (g && g.melee) return t.parcel.slice();
  const out = []; for (const c of t.clarity) for (const co of t.colour) out.push(`${c}-${co}`); return out;
};
function nameIssues(M, t) {
  if (!t || t.nature !== 'lab' || t.family !== 'diamond') return [];
  const n = String(t.pub || '').toLowerCase(), out = [];
  if (!/laboratory-(grown|created) diamond/.test(n)) out.push('must say "laboratory-grown diamond" or "laboratory-created diamond"');
  for (const w of String(M.settings.banned || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)) if (n.includes(w) && !/^laboratory/.test(w)) out.push(`contains "${w}"`);
  return out;
}

// ============================================================ Gemstone Master
// One section of the Gemstone Master; the sidebar picks which one is open (?part=…).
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
        {G.types.map((t, i) => {
          const b = ['stones', 'types', i], iss = nameIssues(M, t), isGem = t.family === 'gemstone';
          const orig = (k) => (
            <>
              <Table head={[k === 'origins' ? 'Origin' : 'Treatment', 'Price %', '']}>
                {(t[k] || []).map((o, j) => (
                  <tr key={j}><td><TextIn value={o.name} onChange={(v) => set([...b, k, j, 'name'], v)} /></td><td><NumIn className="!w-24" value={o.pct} onChange={(v) => set([...b, k, j, 'pct'], v)} /></td><td><DelBtn onClick={() => set([...b, k], t[k].filter((_, x) => x !== j))} /></td></tr>
                ))}
              </Table>
              <AddBtn onClick={() => set([...b, k], [...(t[k] || []), { name: 'New', pct: 100 }])}>{k === 'origins' ? 'Add origin' : 'Add treatment'}</AddBtn>
            </>
          );
          return (
            <div key={t.id} className="mt-3 p-4 rounded-xl border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-obsidian-100">{t.name}</b><span className="flex gap-2 items-center"><Tag>{FAM_L[t.family]}</Tag><Tag tone={t.nature === 'natural' ? 'ok' : 'gold'}>{NAT_L[t.nature]}</Tag><DelBtn confirm={false} onClick={() => window.confirm(`Remove ${t.name} and its prices?`) && set(['stones'], { ...G, types: G.types.filter((_, x) => x !== i), rows: G.rows.filter((r) => r.st !== t.id) })} /></span></div>
              <Grid cols="md:grid-cols-4">
                <Field label="Name for your team"><TextIn value={t.name} onChange={(v) => set([...b, 'name'], v)} /></Field>
                <Field label="Name customers see"><TextIn value={t.pub} onChange={(v) => set([...b, 'pub'], v)} /></Field>
                <Field label="Family"><Sel value={t.family} onChange={(v) => set([...b, 'family'], v)} options={Object.entries(FAM_L)} /></Field>
                <Field label="Nature"><Sel value={t.nature} onChange={(v) => set([...b, 'nature'], v)} options={Object.entries(NAT_L)} /></Field>
                <Field label="Priced per"><Sel value={t.per} onChange={(v) => set([...b, 'per'], v)} options={[['ct', 'Carat'], ['piece', 'Piece']]} /></Field>
                <Field label="Your markup on cost (%)"><NumIn value={t.markup} onChange={(v) => set([...b, 'markup'], v)} /></Field>
                <Field label="Certified stone needed from (ct each)"><NumIn value={t.certFrom} placeholder="No limit" onChange={(v) => set([...b, 'certFrom'], v)} /></Field>
                <Field label="Status"><Check checked={t.on} onChange={(v) => set([...b, 'on'], v)} label="Offered" /></Field>
              </Grid>
              {iss.length > 0 && <Note tone="bad">Customer name {iss.join('; ')} (IS 19469:2025).</Note>}
              {isGem ? (
                <>
                  <div className="text-xs text-obsidian-400 mt-3">Grades offered</div>
                  <Chips all={G.grades} on={t.grades} onChange={(v) => set([...b, 'grades'], v)} />
                  <div className="grid md:grid-cols-2 gap-4 mt-3"><div><div className="text-xs text-obsidian-400">Origins (price %)</div>{orig('origins')}</div><div><div className="text-xs text-obsidian-400">Treatments (price %)</div>{orig('treat')}</div></div>
                </>
              ) : (
                <>
                  <div className="text-xs text-obsidian-400 mt-3">Clarities offered</div><Chips all={CLAR} on={t.clarity} onChange={(v) => set([...b, 'clarity'], v)} />
                  <div className="text-xs text-obsidian-400 mt-3">Colours offered</div><Chips all={COLR} on={t.colour} onChange={(v) => set([...b, 'colour'], v)} />
                  <div className="text-xs text-obsidian-400 mt-3">Small-stone parcel grades offered</div><Chips all={G.parcel} on={t.parcel} onChange={(v) => set([...b, 'parcel'], v)} />
                </>
              )}
            </div>
          );
        })}
        <AddBtn onClick={() => set(['stones', 'types'], [...G.types, { id: uid('st'), name: 'New stone', pub: '', family: 'gemstone', nature: 'natural', per: 'ct', markup: 40, certFrom: '', clarity: [], colour: [], parcel: [], grades: ['AAA', 'AA', 'A'], origins: [], treat: [], steps: { cl: {}, co: {} }, on: true }])}>Add stone type</AddBtn>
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

// ============================================================ Stone prices
export function StonePricesSection({ M, set }) {
  const G = M.stones;
  const [U, setU] = useState({ st: G.types[0]?.id, shape: 'Round', g: '' });
  const [fill, setFill] = useState({ base: '', refC: 'VS1', refCo: 'G', mode: 'empty' });
  const [copy, setCopy] = useState({ to: '', pct: 110 });
  const [csv, setCsv] = useState('');
  const t = G.types.find((x) => x.id === U.st) || G.types[0];
  if (!t) return <Note tone="warn">Add a stone type first.</Note>;
  const gs = groupsOf(M, t.family);
  const g = gs.find((x) => x.id === U.g) || gs[Math.min(5, gs.length - 1)];
  if (!g) return <Note tone="warn">There are no size groups for {t.family === 'gemstone' ? 'gemstones' : 'this stone family'} yet. Add them under Gemstone Master → “Size groups”, then come back to set prices.</Note>;
  const combos = t.family !== 'gemstone' && !g.melee, mk = num(t.markup);
  const rowIdx = (q, shape = U.shape, gid = g.id) => G.rows.findIndex((r) => r.st === t.id && r.shape === shape && r.q === q && r.g === gid);
  const rowOf = (q, shape, gid) => { const i = rowIdx(q, shape, gid); return i >= 0 ? G.rows[i] : null; };
  const sellOf = (row) => num(row.cost) * (1 + (row.mk === '' || row.mk == null ? mk : num(row.mk)) / 100);
  const setCost = (q, v) => {
    const i = rowIdx(q), rows = [...G.rows];
    if (v === '' || v === null) { if (i >= 0) rows.splice(i, 1); }
    else if (i >= 0) rows[i] = { ...rows[i], cost: num(v) };
    else rows.push({ id: uid('r'), st: t.id, shape: U.shape, q, g: g.id, cost: num(v), mk: '' });
    set(['stones', 'rows'], rows);
  };
  const cell = (q) => {
    const r = rowOf(q, U.shape, g.id), shp = G.shapes.find((s) => s.name === U.shape);
    const base = U.shape !== 'Round' && !(r && num(r.cost)) ? rowOf(q, 'Round', g.id) : null;
    return (
      <div className="min-w-[110px]">
        <NumIn className="!w-[104px] text-right" value={r ? r.cost : ''} placeholder={base && num(base.cost) ? String(Math.round((num(base.cost) * num(shp?.pct)) / 100)) : '—'} onChange={(v) => setCost(q, v)} aria-label={`${q} cost`} />
        <div className="text-xs text-obsidian-500 mt-0.5">{r && num(r.cost) ? 'sells ' + inr(sellOf(r)) : base && num(base.cost) ? 'from Round' : 'no price'}</div>
      </div>
    );
  };
  const doFill = () => {
    const base = num(fill.base); if (!(base > 0)) return toast.error('Type the base cost first');
    const rc = num(t.steps.cl[fill.refC]) || 100, ro = num(t.steps.co[fill.refCo]) || 100; let n = 0; const rows = [...G.rows];
    for (const c of t.clarity) for (const co of t.colour) {
      const q = `${c}-${co}`, v = Math.round((base * ((num(t.steps.cl[c]) || 100) / rc) * ((num(t.steps.co[co]) || 100) / ro)) / 100) * 100;
      const i = rows.findIndex((r) => r.st === t.id && r.shape === U.shape && r.q === q && r.g === g.id);
      if (i >= 0 && num(rows[i].cost) && fill.mode === 'empty') continue;
      if (i >= 0) rows[i] = { ...rows[i], cost: v }; else rows.push({ id: uid('r'), st: t.id, shape: U.shape, q, g: g.id, cost: v, mk: '' }); n++;
    }
    set(['stones', 'rows'], rows); toast.success(`${n} prices filled — press Save to apply them`);
  };
  const others = gs.filter((x) => x.id !== g.id && !!x.melee === !!g.melee);
  const doCopy = () => {
    const to = copy.to || (others[0] || {}).id, k = num(copy.pct) / 100; if (!to || !k) return toast.error('Pick a size group and a %');
    const rows = [...G.rows]; let n = 0;
    for (const r of G.rows.filter((r) => r.st === t.id && r.shape === U.shape && r.g === g.id && num(r.cost))) {
      const v = Math.round((num(r.cost) * k) / 100) * 100, i = rows.findIndex((x) => x.st === t.id && x.shape === U.shape && x.q === r.q && x.g === to);
      if (i >= 0) rows[i] = { ...rows[i], cost: v }; else rows.push({ id: uid('r'), st: t.id, shape: U.shape, q: r.q, g: to, cost: v, mk: '' }); n++;
    }
    set(['stones', 'rows'], rows); toast.success(`${n} prices copied — press Save to apply them`);
  };
  const doImport = () => {
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean); let n = 0, bad = 0; const rows = [...G.rows];
    for (const l of lines) {
      const c = l.split(',').map((x) => x.trim()); if (/^stone$/i.test(c[0])) continue;
      const tt = G.types.find((x) => x.name.toLowerCase() === (c[0] || '').toLowerCase() || x.id === c[0]);
      const sh = G.shapes.find((x) => x.name.toLowerCase() === (c[1] || '').toLowerCase());
      const gg = tt && groupsOf(M, tt.family).find((x) => Math.abs(num(x.from) - num(c[3])) < 1e-6);
      if (!tt || !sh || !c[2] || !gg || !(num(c[4]) > 0)) { bad++; continue; }
      const i = rows.findIndex((r) => r.st === tt.id && r.shape === sh.name && r.q === c[2] && r.g === gg.id);
      if (i >= 0) rows[i] = { ...rows[i], cost: num(c[4]) }; else rows.push({ id: uid('r'), st: tt.id, shape: sh.name, q: c[2], g: gg.id, cost: num(c[4]), mk: '' }); n++;
    }
    set(['stones', 'rows'], rows); toast.success(`${n} prices imported${bad ? `, ${bad} rows skipped` : ''} — press Save to apply them`);
  };
  const exportCsv = () => setCsv('stone,shape,quality,group_from_ct,cost\n' + G.rows.filter((r) => r.st === t.id).map((r) => [t.name, r.shape, r.q, (gs.find((x) => x.id === r.g) || {}).from, r.cost].join(',')).join('\n'));

  return (
    <>
      <Card>
        <Grid cols="md:grid-cols-4">
          <Field label="Stone"><Sel value={t.id} onChange={(v) => setU({ ...U, st: v, g: '' })} options={G.types.filter((x) => x.on).map((x) => [x.id, x.name])} /></Field>
          <Field label="Shape"><Sel value={U.shape} onChange={(v) => setU({ ...U, shape: v })} options={G.shapes.map((s) => [s.name, s.name + (s.name === 'Round' ? '' : ` (${s.pct}% if no own price)`)])} /></Field>
          <Field label="Size group"><Sel value={g.id} onChange={(v) => setU({ ...U, g: v })} options={gs.map((x) => [x.id, groupLabel(M, t.family, x)])} /></Field>
          <Field label="Markup"><div className="py-2 text-obsidian-200"><b>{mk}%</b> <span className="text-xs text-obsidian-500">selling = cost × {(1 + mk / 100).toFixed(2)}</span></div></Field>
        </Grid>
        <h3 className="text-sm text-obsidian-200 mt-4">{t.name} · {U.shape} · {groupLabel(M, t.family, g)} — cost ₹/{t.per === 'piece' ? 'pc' : 'ct'}</h3>
        {combos ? (
          <Table head={['', ...t.colour.map((co) => ({ t: co, r: 1 }))]}>
            {t.clarity.map((c) => (<tr key={c}><td className="font-semibold">{c}</td>{t.colour.map((co) => <td key={co} className="text-right">{cell(`${c}-${co}`)}</td>)}</tr>))}
          </Table>
        ) : (
          <Table head={[t.family === 'gemstone' ? 'Grade' : 'Parcel grade', { t: 'Cost', r: 1 }]}>
            {qualities(t, g).map((q) => (<tr key={q}><td className="font-semibold">{q}</td><td className="text-right">{cell(q)}</td></tr>))}
          </Table>
        )}
      </Card>
      <div className="grid lg:grid-cols-2 gap-5">
        {combos && (
          <Card title="Fill this size group from one cost" hint="Type the cost of one grade; every other clarity and colour is worked out from the grade steps.">
            <Grid cols="md:grid-cols-2">
              <Field label="Base clarity"><Sel value={fill.refC} onChange={(v) => setFill({ ...fill, refC: v })} options={t.clarity} /></Field>
              <Field label="Base colour"><Sel value={fill.refCo} onChange={(v) => setFill({ ...fill, refCo: v })} options={t.colour} /></Field>
              <Field label={`Cost ₹/ct for ${fill.refC}-${fill.refCo}`}><NumIn value={fill.base} onChange={(v) => setFill({ ...fill, base: v })} /></Field>
              <Field label="Fill"><Sel value={fill.mode} onChange={(v) => setFill({ ...fill, mode: v })} options={[['empty', 'Only empty cells'], ['all', 'All cells (overwrite)']]} /></Field>
            </Grid>
            <button type="button" className="btn-liquid-gold !py-2 !px-4 text-xs mt-4" onClick={doFill}>Fill {groupLabel(M, t.family, g)}</button>
          </Card>
        )}
        {others.length > 0 && (
          <Card title="Copy these prices to another size group" hint="Overwrites the target group's prices for the same grades and shape.">
            <Grid cols="md:grid-cols-2">
              <Field label="To size group"><Sel value={copy.to || others[0].id} onChange={(v) => setCopy({ ...copy, to: v })} options={others.map((x) => [x.id, groupLabel(M, t.family, x)])} /></Field>
              <Field label="At (%) of these costs"><NumIn value={copy.pct} onChange={(v) => setCopy({ ...copy, pct: v })} /></Field>
            </Grid>
            <button type="button" className="btn-glass !py-2 !px-4 text-xs mt-4" onClick={doCopy}>Copy prices</button>
          </Card>
        )}
      </div>
      <Card title={`Coverage for ${t.name} (Round)`}>
        <Table head={['Size group', 'Priced by', { t: 'Priced', r: 1 }, '', '']}>
          {gs.map((x) => { const qs = qualities(t, x), n = qs.filter((q) => { const r = rowOf(q, 'Round', x.id); return r && num(r.cost); }).length; return (
            <tr key={x.id} className={x.id === g.id ? 'bg-gold-400/5' : ''}><td>{groupLabel(M, t.family, x)}</td><td className="text-xs">{x.melee ? 'Parcel grade' : t.family === 'gemstone' ? 'Grade' : 'Clarity × colour'}</td><td className="text-right tabular-nums">{n} / {qs.length}</td><td>{n === qs.length && qs.length ? <Tag tone="ok">Complete</Tag> : n ? <Tag tone="warn">Part</Tag> : <Tag tone="bad">Empty</Tag>}</td><td><button type="button" className="text-xs text-gold-400 hover:underline" onClick={() => setU({ ...U, g: x.id, shape: 'Round' })}>Open</button></td></tr>); })}
        </Table>
      </Card>
      <Card title="Import or export a supplier price list (CSV)" hint="Columns: stone, shape, quality, group_from_ct, cost. Rows replace matching prices.">
        <textarea className="input-glass min-h-[120px] font-mono text-xs" placeholder="stone,shape,quality,group_from_ct,cost" value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="flex gap-2 mt-3"><button type="button" className="btn-liquid-gold !py-2 !px-4 text-xs" onClick={doImport}>Import rows</button><button type="button" className="btn-glass !py-2 !px-4 text-xs" onClick={exportCsv}>Show {t.name} as CSV</button></div>
      </Card>
    </>
  );
}

// ============================================================ Making & charges
export function MakingSection({ M, set }) {
  const K = M.making, st = M.settings;
  const allPur = M.metals.flatMap((m) => m.purities.filter((p) => p.use === 'jewellery').map((p) => [`${m.id}:${p.k}`, `${m.name} ${p.k}`]));
  return (
    <>
      <Note>Making is charged on metal weight. The most specific active rule wins: a purity rule beats a jewellery-type rule, which beats a metal rule. A jewellery type can also name its own rule.</Note>
      <Acc title="Making charge rules" hint="Matched to every product and set component automatically" badge={<Tag>{K.rules.length}</Tag>} defaultOpen>
        {K.rules.map((r, i) => { const b = ['making', 'rules', i]; return (
          <div key={r.id} className="mt-3 p-4 rounded-xl border border-white/10">
            <div className="flex flex-wrap justify-between items-center gap-2"><b className="text-obsidian-100">{r.name}</b><span className="flex items-center gap-2"><Tag>{r.purities.length ? 'Purity rule' : r.types.length ? 'Type rule' : r.metals.length ? 'Metal rule' : 'Catch-all'}</Tag>{r.on === false && <Tag tone="warn">Off</Tag>}<DelBtn onClick={() => set(['making', 'rules'], K.rules.filter((_, x) => x !== i))} /></span></div>
            <Grid cols="md:grid-cols-4">
              <Field label="Rule name"><TextIn value={r.name} onChange={(v) => set([...b, 'name'], v)} /></Field>
              <Field label="How making is charged"><Sel value={r.method} onChange={(v) => set([...b, 'method'], v)} options={[['slab', 'Weight slabs (₹ per g)'], ['perG', '₹ per gram of metal'], ['pct', '% of metal value'], ['flat', 'Flat per piece']]} /></Field>
              {r.method === 'perG' && <Field label="Making ₹ per gram"><NumIn value={r.perG} onChange={(v) => set([...b, 'perG'], v)} /></Field>}
              {r.method === 'pct' && <Field label="Making % of metal value"><NumIn value={r.pct} onChange={(v) => set([...b, 'pct'], v)} /></Field>}
              {r.method === 'flat' && <Field label="Flat ₹ per piece"><NumIn value={r.flat} onChange={(v) => set([...b, 'flat'], v)} /></Field>}
              <Field label="Minimum making ₹"><NumIn value={r.min} onChange={(v) => set([...b, 'min'], v)} /></Field>
              <Field label="Wastage / VA % of metal value"><NumIn value={r.wastage} placeholder={`Default ${st.wastage}%`} onChange={(v) => set([...b, 'wastage'], v)} /></Field>
              <Field label="Your labour cost (% of making)"><NumIn value={r.labour} onChange={(v) => set([...b, 'labour'], v)} /></Field>
              <Field label="Tie-breaker" hint="Higher wins between equally specific rules"><NumIn value={r.tie} onChange={(v) => set([...b, 'tie'], v)} /></Field>
              <Field label="Status"><Check checked={r.on !== false} onChange={(v) => set([...b, 'on'], v)} label="Active" /></Field>
            </Grid>
            {r.method === 'slab' && (
              <>
                <Table head={['Piece weight up to (g)', 'Making ₹ per g', '']}>
                  {r.slabs.map((s, j) => (<tr key={j}><td><NumIn className="!w-28" value={s.upto} onChange={(v) => set([...b, 'slabs', j, 'upto'], v)} /></td><td><NumIn className="!w-28" value={s.rate} onChange={(v) => set([...b, 'slabs', j, 'rate'], v)} /></td><td><DelBtn onClick={() => set([...b, 'slabs'], r.slabs.filter((_, x) => x !== j))} /></td></tr>))}
                </Table>
                <AddBtn onClick={() => set([...b, 'slabs'], [...r.slabs, { upto: 9999, rate: 0 }])}>Add weight slab</AddBtn>
              </>
            )}
            <div className="text-xs text-obsidian-400 mt-4">Applies to metals (none = all)</div><Chips all={M.metals.map((m) => [m.id, m.name])} on={r.metals} onChange={(v) => set([...b, 'metals'], v)} />
            <div className="text-xs text-obsidian-400 mt-3">Applies to purities (none = all)</div><Chips all={allPur} on={r.purities} onChange={(v) => set([...b, 'purities'], v)} />
            <div className="text-xs text-obsidian-400 mt-3">Applies to jewellery types (none = all)</div><Chips all={M.cats.map((c) => [c.id, c.name])} on={r.types} onChange={(v) => set([...b, 'types'], v)} />
          </div>); })}
        <AddBtn onClick={() => set(['making', 'rules'], [...K.rules, { id: uid('mk'), name: 'New making rule', metals: [], purities: [], types: [], method: 'perG', slabs: [], perG: 0, pct: 0, flat: 0, min: 0, wastage: '', labour: 55, tie: 0, on: true }])}>Add making rule</AddBtn>
      </Acc>
      <Acc title="Design complexity" hint="Picked on each product; raises making for detailed or handmade designs">
        <Table head={['Level', 'Extra on making %', '']}>
          {K.complexity.map((x, i) => (<tr key={i}><td><TextIn value={x.name} onChange={(v) => set(['making', 'complexity', i, 'name'], v)} /></td><td><NumIn className="!w-24" value={x.pct} onChange={(v) => set(['making', 'complexity', i, 'pct'], v)} /></td><td>{i ? <DelBtn onClick={() => set(['making', 'complexity'], K.complexity.filter((_, j) => j !== i))} /> : <Tag tone="gold">Default</Tag>}</td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'complexity'], [...K.complexity, { name: 'New level', pct: 0 }])}>Add level</AddBtn>
      </Acc>
      <Acc title="Extra work" hint="Enamel, filigree and other work picked on a product">
        <Table head={['Work', 'Charged as', 'Amount', 'Your cost % of charge', '']}>
          {K.extras.map((x, i) => (<tr key={i}><td><TextIn value={x.name} onChange={(v) => set(['making', 'extras', i, 'name'], v)} /></td><td><Sel value={x.type} onChange={(v) => set(['making', 'extras', i, 'type'], v)} options={[['pct', '% of making'], ['flat', 'Flat ₹']]} /></td><td><NumIn className="!w-24" value={x.value} onChange={(v) => set(['making', 'extras', i, 'value'], v)} /></td><td><NumIn className="!w-24" value={x.cost} onChange={(v) => set(['making', 'extras', i, 'cost'], v)} /></td><td><DelBtn onClick={() => set(['making', 'extras'], K.extras.filter((_, j) => j !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'extras'], [...K.extras, { name: 'New work', type: 'pct', value: 0, cost: 50 }])}>Add extra work</AddBtn>
      </Acc>
      <Acc title="Wastage and hallmarking" hint="Defaults used when a rule has none">
        <Grid>
          <Field label="Default wastage / VA (% of metal value)"><NumIn value={st.wastage} onChange={(v) => set(['settings', 'wastage'], v)} /></Field>
          <Field label="Metal you really lose (% of metal value)" hint="Counted as cost; wastage above this is margin"><NumIn value={st.realLoss} onChange={(v) => set(['settings', 'realLoss'], v)} /></Field>
          <Field label="Wastage on the website" hint="Admins always see it"><Sel value={st.wastageWeb} onChange={(v) => set(['settings', 'wastageWeb'], v)} options={[['hide', 'Hide: include it in making'], ['show', 'Show as its own line']]} /></Field>
          <Field label="Hallmarking fee per piece ₹"><NumIn value={st.hallmarkFee} onChange={(v) => set(['settings', 'hallmarkFee'], v)} /></Field>
          <Field label="Hallmarking fee is"><Sel value={st.hallmarkIn} onChange={(v) => set(['settings', 'hallmarkIn'], v)} options={[['cost', 'Your cost only'], ['price', 'Added to the price']]} /></Field>
        </Grid>
      </Acc>
      <Acc title="Add-ons" hint="Paid extras the customer can pick">
        <Table head={['Add-on', 'Price ₹', 'Your cost ₹', 'Extra days', '']}>
          {K.addons.map((x, i) => (<tr key={i}><td><TextIn value={x.name} onChange={(v) => set(['making', 'addons', i, 'name'], v)} /></td><td><NumIn className="!w-24" value={x.price} onChange={(v) => set(['making', 'addons', i, 'price'], v)} /></td><td><NumIn className="!w-24" value={x.cost} onChange={(v) => set(['making', 'addons', i, 'cost'], v)} /></td><td><NumIn className="!w-20" value={x.days} onChange={(v) => set(['making', 'addons', i, 'days'], v)} /></td><td><DelBtn onClick={() => set(['making', 'addons'], K.addons.filter((_, j) => j !== i))} /></td></tr>))}
        </Table>
        <AddBtn onClick={() => set(['making', 'addons'], [...K.addons, { name: 'New add-on', price: 0, cost: 0, days: 0 }])}>Add add-on</AddBtn>
      </Acc>
    </>
  );
}
