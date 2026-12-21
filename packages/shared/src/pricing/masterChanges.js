// ============================================================
// Safe edits to the Master Panel.
// Products point at shapes, setting styles, complexity levels, extra work and certificate labs BY NAME.
// So a rename has to reach every product, and a delete has to be checked against them first.
// ============================================================
import { createEngine } from "./engine.js";

/** Lists whose items are referred to by name, and what to call one of them in a message. */
export const NAMED = {
  shapes: { path: ["stones", "shapes"], label: "stone shape" },
  settings: { path: ["stones", "settings"], label: "setting style" },
  labs: { path: ["stones", "labs"], label: "certificate lab" },
  complexity: { path: ["making", "complexity"], label: "design complexity" },
  extras: { path: ["making", "extras"], label: "extra work" },
};
/** Names the price formula itself relies on: they stay as they are. */
export const FIXED = { shapes: "Round", complexity: "Standard" };
const listOf = (M, kind) => (M[NAMED[kind].path[0]] || {})[NAMED[kind].path[1]] || [];
const withList = (M, kind, list) => { const [a, b] = NAMED[kind].path; return { ...M, [a]: { ...M[a], [b]: list } }; };
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/**
 * Renames one item and everything inside the master that points at it. The item remembers its saved
 * name in `was`, so saving can carry the rename to products. Returns { M } or { error }.
 */
export function renameInMaster(M, kind, index, to) {
  const list = listOf(M, kind), name = String(to).trim(), old = list[index]?.name;
  if (!name) return { error: "Type a name" };
  if (name === old) return { M };
  if (FIXED[kind] === old) return { error: `"${old}" is the base everything else is worked out from, so its name can't change` };
  if (list.some((x, i) => i !== index && same(x.name, name))) return { error: `"${name}" is already in the list` };
  const item = { ...list[index], name, was: list[index].was ?? old };
  let next = withList(M, kind, list.map((x, i) => (i === index ? item : x)));
  const swap = (k) => (x) => (x[k] === old ? { ...x, [k]: name } : x);
  if (kind === "shapes") next = { ...next, stones: { ...next.stones, rows: next.stones.rows.map(swap("shape")), mm: next.stones.mm.map(swap("shape")) } };
  const field = { shapes: "shape", settings: "setting" }[kind];
  if (field) next = { ...next, cats: next.cats.map((c) => ({ ...c, positions: (c.positions || []).map(swap(field)) })) };
  return { M: next };
}

/** Takes the `was` marks off a master and returns { M, renames: { kind: { old: new } } }, checked against the saved master. */
export function takeRenames(M, saved) {
  let next = M;
  const renames = {};
  for (const kind of Object.keys(NAMED)) {
    const known = new Set(listOf(saved, kind).map((x) => x.name)), map = {};
    next = withList(next, kind, listOf(next, kind).map(({ was, ...x }) => {
      if (was !== undefined && was !== x.name && known.has(was)) map[was] = x.name;
      return x;
    }));
    if (Object.keys(map).length) renames[kind] = map;
  }
  return { M: next, renames };
}

/** The saved master with the same renames, so that a rename is not mistaken for a delete. */
export function applyRenames(M, renames) {
  let next = M;
  const to = (kind, v) => renames[kind]?.[v] ?? v;
  for (const kind of Object.keys(renames)) next = withList(next, kind, listOf(next, kind).map((x) => ({ ...x, name: to(kind, x.name) })));
  if (renames.shapes) next = { ...next, stones: { ...next.stones, rows: next.stones.rows.map((r) => ({ ...r, shape: to("shapes", r.shape) })), mm: next.stones.mm.map((r) => ({ ...r, shape: to("shapes", r.shape) })) } };
  return next;
}

/** Names that appear twice in one list: products could not tell them apart. */
export function doubleNames(M) {
  const out = [];
  for (const kind of Object.keys(NAMED)) {
    const seen = new Set();
    for (const { name } of listOf(M, kind)) {
      const k = String(name ?? "").trim().toLowerCase();
      if (!k) out.push(`A ${NAMED[kind].label} has no name`);
      else if (seen.has(k)) out.push(`Two entries are called "${name}" (${NAMED[kind].label})`);
      seen.add(k);
    }
  }
  return out;
}

const settingOf = (g) => g.setting || (g.role === "side" || g.role === "accent" ? "Pavé" : "4-prong"); // the engine's default
/** Returns the product or set spec with the renames applied; the same object when nothing changed. */
export function renameInSpec(spec, renames) {
  let changed = false;
  const to = (kind, v) => { const n = renames[kind]?.[v]; if (n === undefined) return v; changed = true; return n; };
  const walk = (s) => {
    const o = { ...s };
    if (o.complexity) o.complexity = to("complexity", o.complexity);
    if (o.lab) o.lab = to("labs", o.lab);
    if (o.extras?.length) o.extras = o.extras.map((x) => to("extras", x));
    if (o.stones?.groups || o.stones?.natural?.list) {
      o.stones = { ...o.stones };
      if (o.stones.groups) o.stones.groups = o.stones.groups.map((g) => {
        const shape = to("shapes", g.shape || "Round"), setting = to("settings", settingOf(g));
        return shape === (g.shape || "Round") && setting === settingOf(g) ? g : { ...g, shape, setting };
      });
      if (o.stones.natural?.list) o.stones.natural = { ...o.stones.natural, list: o.stones.natural.list.map((n) => (n.lab ? { ...n, lab: to("labs", n.lab) } : n)) };
    }
    if (o.components) o.components = o.components.map(walk);
    return o;
  };
  const next = walk(spec);
  return changed ? next : spec;
}

// Everything a spec points at, as [key, words]; `has` tells whether a master still has it
function refsOf(spec) {
  const out = new Map(), add = (kind, id, words) => { if (id) out.set(`${kind}|${id}`, { kind, id, words }); };
  const walk = (s, metals) => {
    if (s.cat) add("cat", s.cat, "jewellery type");
    for (const [mid, m] of Object.entries(metals || {})) if (m?.on) {
      for (const k of m.purities || []) add("purity", `${mid}:${k}`, "purity");
      for (const c of m.colours || []) add("colour", `${mid}:${c}`, "colour");
    }
    if (s.cat) for (const z of s.sizes || []) add("size", `${s.cat}:${z}`, "size");
    add("complexity", s.complexity && s.complexity !== "Standard" ? s.complexity : "", "design complexity");
    add("labs", s.lab, "certificate lab");
    add("rule", s.makingRule, "making rule");
    add("tax", s.gstOv, "GST record");
    for (const x of s.extras || []) add("extras", x, "extra work");
    const st = s.stones || {};
    if (st.has) for (const g of st.groups || []) {
      add("shapes", g.shape || "Round", "stone shape"); add("settings", settingOf(g), "setting style");
      if (g.price === "fixed") add("stone", g.st, "stone");
    }
    if (st.has || s.components) for (const [id, o] of Object.entries(st.offer || {})) if (o?.on) {
      add("stone", id, "stone");
      for (const f of ["clarity", "colour", "parcel", "grades"]) for (const v of o[f] || []) add("grade", `${id}:${f}:${v}`, "stone grade");
    }
    for (const c of s.components || []) walk(c, null);
  };
  walk(spec, spec.metals);
  return [...out.values()];
}
function hasRef(M, { kind, id }) {
  if (NAMED[kind]) return listOf(M, kind).some((x) => x.name === id);
  const [a, b, c] = id.split(":");
  const type = (t) => M.stones.types.find((x) => x.id === t && x.on !== false);
  switch (kind) {
    case "cat": return M.cats.some((x) => x.id === id);
    case "purity": return !!M.metals.find((m) => m.id === a)?.purities.some((p) => p.k === b);
    case "colour": return !!M.metals.find((m) => m.id === a)?.colours.includes(b);
    case "size": { const cat = M.cats.find((x) => x.id === a); return !!M.sizes.find((z) => z.id === cat?.chart)?.sizes.some((z) => String(z.l) === b); }
    case "rule": return M.making.rules.some((r) => r.id === id);
    case "tax": return M.tax.some((t) => t.id === id);
    case "stone": return !!type(id);
    case "grade": return !!type(a)?.[b]?.includes(c);
    default: return true;
  }
}
const say = ({ kind, id, words }, M) => {
  const [a, b, c] = id.split(":");
  const name = { cat: () => M.cats.find((x) => x.id === id)?.name, purity: () => `${M.metals.find((m) => m.id === a)?.name} ${b}`, colour: () => `${M.metals.find((m) => m.id === a)?.name} ${b}`,
    size: () => b, rule: () => M.making.rules.find((r) => r.id === id)?.name, tax: () => M.tax.find((t) => t.id === id)?.name, stone: () => M.stones.types.find((t) => t.id === id)?.name,
    grade: () => `${M.stones.types.find((t) => t.id === a)?.name} ${c}` }[kind]?.() || id;
  return `${words} "${name}"`;
};

/**
 * What a new master would take away from live pieces.
 * items: [{ name, spec, set?: boolean }] with renames already applied; `before` is the saved master with the
 * same renames, so a rename is not mistaken for a delete. Returns [{ name, gone: [words] }].
 */
export function brokenBy(before, after, items) {
  const A = createEngine(before), B = createEngine(after), out = [];
  const price = (E, x) => { try { return (x.set ? E.fromPriceSet(x.spec) : E.fromPriceProduct(x.spec))?.total || 0; } catch { return 0; } };
  for (const x of items) {
    // when a whole stone is gone, its grades are not listed as well
    const lost = refsOf(x.spec).filter((r) => hasRef(before, r) && !hasRef(after, r));
    const stones = lost.filter((r) => r.kind === "stone").map((r) => r.id);
    const gone = lost.filter((r) => !(r.kind === "grade" && stones.includes(r.id.split(":")[0]))).map((r) => say(r, before));
    if (!gone.length && !price(B, x) && price(A, x)) gone.push("its price");
    if (gone.length) out.push({ name: x.name, gone });
  }
  return out;
}
