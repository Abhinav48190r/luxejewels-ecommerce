import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultMaster } from "./defaults.js";
import { createEngine } from "./engine.js";
import { renameInMaster, takeRenames, renameInSpec, applyRenames, brokenBy, doubleNames } from "./masterChanges.js";

const clone = (o) => JSON.parse(JSON.stringify(o));
const spec = () => ({
  cat: "ring", complexity: "Handmade", sizes: ["6", "7"], baseSize: "6", extras: ["Filigree"], lab: "IGI",
  metals: { gold: { on: true, purities: ["18K"], colours: ["Yellow"] } }, wt: { gold: { w: 3, pur: "18K", step: "" } }, variants: {}, overrides: {},
  stones: { has: true, natural: { on: false, list: [] }, offer: { lgd: { on: true, clarity: ["VS1"], colour: ["G"], parcel: ["VS-GH"], grades: [] } },
    groups: [{ pos: "Centre stone", role: "centre", shape: "Round", setting: "4-prong", mm: 5.2, ctEach: 0.5, pcs: 1, price: "choice" }, { pos: "Halo", role: "side", shape: "Oval", mm: 1.1, ctEach: 0.006, pcs: 20, price: "same" }] },
});
const priced = () => { const M = defaultMaster(); for (const m of M.metals) m.rate ||= 100000; return M; };
const rename = (M, kind, from, to) => { const list = { settings: M.stones.settings, shapes: M.stones.shapes, complexity: M.making.complexity, extras: M.making.extras, labs: M.stones.labs }[kind]; return renameInMaster(M, kind, list.findIndex((x) => x.name === from), to); };

test("renaming everything a product points at keeps its price to the paisa", () => {
  const M = priced(), before = createEngine(M).priceProduct(spec(), {});
  let N = M;
  for (const [kind, from, to] of [["settings", "4-prong", "Four claw"], ["settings", "Pavé", "Pave set"], ["shapes", "Oval", "Long oval"], ["complexity", "Handmade", "By hand"], ["extras", "Filigree", "Jaali"], ["labs", "IGI", "IGI India"]]) N = rename(N, kind, from, to).M;
  const { M: clean, renames } = takeRenames(N, M);
  assert.equal(JSON.stringify(clean).includes('"was"'), false);
  const s = renameInSpec(spec(), renames);
  assert.equal(s.stones.groups[1].setting, "Pave set"); // a spot that relied on the default setting
  assert.equal(createEngine(clean).priceProduct(s, {}).total, before.total);
  assert.deepEqual(brokenBy(applyRenames(M, renames), clean, [{ name: "Ring", spec: s }]), []);
});
test("two renames in a row still lead back to the saved name; undoing one leaves nothing to do", () => {
  const M = priced();
  const twice = rename(rename(M, "settings", "Bezel", "Tube").M, "settings", "Tube", "Rub-over").M;
  assert.deepEqual(takeRenames(twice, M).renames, { settings: { Bezel: "Rub-over" } });
  assert.deepEqual(takeRenames(rename(twice, "settings", "Rub-over", "Bezel").M, M).renames, {});
});
test("a name already in the list, or an empty one, is refused", () => {
  const M = priced();
  assert.match(rename(M, "settings", "Bezel", " channel ").error, /already/);
  assert.match(rename(M, "settings", "Bezel", "  ").error, /name/);
  assert.match(rename(M, "shapes", "Round", "Brilliant").error, /base/);
  M.making.extras.push({ ...M.making.extras[0] });
  assert.equal(doubleNames(M).length, 1);
});
test("deletes that hurt a live piece are named; unused ones are not", () => {
  const M = priced(), cut = (f) => { const N = clone(M); f(N); return brokenBy(M, N, [{ name: "Ring", spec: spec() }]); };
  assert.deepEqual(cut((N) => { N.stones.settings = N.stones.settings.filter((x) => x.name !== "4-prong"); }), [{ name: "Ring", gone: ['setting style "4-prong"'] }]);
  assert.match(cut((N) => { N.metals[0].purities = N.metals[0].purities.filter((p) => p.k !== "18K"); })[0].gone[0], /Gold 18K/);
  assert.deepEqual(cut((N) => { N.stones.types = N.stones.types.filter((x) => x.id !== "lgd"); })[0].gone, ['stone "Lab-grown diamond"']);
  assert.match(cut((N) => { N.sizes.find((c) => c.id === "ring-us").sizes.splice(4, 1); })[0].gone[0], /size "6"/);
  assert.deepEqual(cut((N) => { N.stones.rows = []; })[0].gone, ["its price"]);
  assert.deepEqual(cut((N) => { N.stones.settings = N.stones.settings.filter((x) => x.name !== "Bezel"); N.making.complexity[0].pct = 5; }), []);
});
test("a set's components are renamed and checked too", () => {
  const M = priced(), set = { metals: spec().metals, stones: { offer: spec().stones.offer }, complexity: "Handmade", extras: [], components: [{ ...spec(), id: "c1" }] };
  assert.equal(renameInSpec(set, { settings: { "4-prong": "Claw" } }).components[0].stones.groups[0].setting, "Claw");
  assert.equal(renameInSpec(set, { settings: { Bezel: "X" } }), set);
  const N = clone(M); N.making.extras = [];
  assert.equal(brokenBy(M, N, [{ name: "Set", spec: set, set: true }])[0].gone[0], 'extra work "Filigree"');
});
