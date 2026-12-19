// ============================================================
// Default Master Panel data for the pricing engine.
// Ported from the "Jewellery Admin Panel" reference design.
// Sample prices are illustrative; admins replace them in the Master Panel.
// ============================================================

export const CLAR = ["FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1", "I2", "I3"];
export const COLR = ["D", "E", "F", "G", "H", "I", "J", "K", "L", "M"];

// BIS hallmark grades: [label, fineness, pure %, density g/cm3]
export const BIS = {
  gold: [["24K", 999, 99.9, 19.32], ["23K", 958, 95.8, 18.6], ["22K", 916, 91.6, 17.8], ["20K", 833, 83.3, 16.6], ["18K", 750, 75, 15.6], ["14K", 585, 58.5, 13.4], ["9K", 375, 37.5, 11.3]],
  silver: [["999", 999, 99.9, 10.49], ["990", 990, 99, 10.48], ["970", 970, 97, 10.45], ["958", 958, 95.8, 10.43], ["925", 925, 92.5, 10.36], ["900", 900, 90, 10.3], ["835", 835, 83.5, 10.2], ["800", 800, 80, 10.1]],
  platinum: [["950", 950, 95, 20.7], ["900", 900, 90, 20.2]],
};

export const UNIT = { g: 1, "10g": 10, kg: 1000 };
export const UNIT_L = { g: "per g", "10g": "per 10 g", kg: "per kg" };
export const FAM_L = { diamond: "Diamond", simulant: "Diamond simulant", gemstone: "Gemstone" };
export const NAT_L = { natural: "Natural", lab: "Laboratory-grown / created", imitation: "Imitation" };
export const ROLE_L = { centre: "Centre", side: "Side", accent: "Accent" };

const BANNED = "lab grown, lab-grown diamond, lab created, lab diamond, LGD, cultured, nature's, earth-friendly, pure, conflict-free, mined diamond, earth-mined";

const clone = (o) => JSON.parse(JSON.stringify(o));

const STEP_NAT = { cl: { FL: 150, IF: 140, VVS1: 125, VVS2: 115, VS1: 100, VS2: 92, SI1: 80, SI2: 68, I1: 45, I2: 35, I3: 25 }, co: { D: 130, E: 122, F: 112, G: 100, H: 90, I: 80, J: 70, K: 60, L: 52, M: 45 } };
const STEP_LAB = { cl: { FL: 120, IF: 116, VVS1: 112, VVS2: 106, VS1: 100, VS2: 95, SI1: 88, SI2: 80, I1: 60, I2: 50, I3: 40 }, co: { D: 115, E: 110, F: 105, G: 100, H: 94, I: 88, J: 82, K: 75, L: 70, M: 65 } };

const pos = (o) => ({ role: "accent", fams: ["diamond", "simulant"], setting: "Pavé", shape: "Round", mm: 1.3, pcs: 1, choose: false, required: false, max: 50, follows: false, pcsStep: 0, slot: "", where: "", ...o });
const cat = (o) => ({ parent: "", prefix: "NW", chart: "", sizeLabel: "", sold: "single", rule: "", gst: "gst3", floor: "", display: "price", wastageWeb: "default", discountable: true, extraLabel: "", extraOptions: [], subs: [], positions: [], ...o });

export const DEF = {
  v: 1,
  settings: {
    biz: "", rounding: "exact", weightDp: 3, ratti: 0.91, priceLock: 15, marginFloor: 8,
    wastage: 2, realLoss: 1, wastageWeb: "hide", discMaxPct: 100,
    hallmarkFee: 45, hallmarkIn: "cost", gemstones: true, banned: BANNED,
  },
  rates: { source: "manual", premium: 1, costBelow: 1, exchBelow: 2, buyBelow: 4, alertPct: 3, staleAfter: "13:00", pending: null },
  metals: [
    { id: "gold", name: "Gold", code: "AU", unit: "10g", huid: true, paused: false, base: "24K", rate: 141000, updated: "",
      purities: [
        { k: "24K", fine: 999, pct: 99.9, dens: 19.32, use: "coins", adj: 0 },
        { k: "22K", fine: 916, pct: 91.6, dens: 17.8, use: "jewellery", adj: 0 },
        { k: "18K", fine: 750, pct: 75, dens: 15.6, use: "jewellery", adj: 0 },
        { k: "14K", fine: 585, pct: 58.5, dens: 13.4, use: "jewellery", adj: 0 },
        { k: "9K", fine: 375, pct: 37.5, dens: 11.3, use: "jewellery", adj: 0 },
      ],
      colours: ["Yellow", "White", "Rose"], plating: [] },
    { id: "silver", name: "Silver", code: "AG", unit: "kg", huid: false, paused: false, base: "999", rate: 181863, updated: "",
      purities: [
        { k: "999", fine: 999, pct: 99.9, dens: 10.49, use: "coins", adj: 0 },
        { k: "925", fine: 925, pct: 92.5, dens: 10.36, use: "jewellery", adj: 0 },
      ],
      colours: ["Silver", "Gold plated", "Rose gold plated"],
      plating: [{ colour: "Gold plated", method: "perG", value: 60, cost: 25 }, { colour: "Rose gold plated", method: "perG", value: 60, cost: 25 }] },
    { id: "platinum", name: "Platinum", code: "PT", unit: "g", huid: false, paused: false, base: "950", rate: 3600, updated: "",
      purities: [{ k: "950", fine: 950, pct: 95, dens: 20.7, use: "jewellery", adj: 0 }],
      colours: ["White"], plating: [] },
  ],
  colourHex: { Yellow: "#d9b35c", White: "#d6d6d6", Rose: "#e0a48f", Silver: "#c9c9c9", "Gold plated": "#e0bd62", "Rose gold plated": "#e5ab98" },
  stones: {
    shapes: [
      { name: "Round", code: "RD", pct: 100 }, { name: "Princess", code: "PR", pct: 90 }, { name: "Oval", code: "OV", pct: 105 },
      { name: "Cushion", code: "CU", pct: 95 }, { name: "Pear", code: "PS", pct: 100 }, { name: "Marquise", code: "MQ", pct: 95 },
      { name: "Emerald", code: "EM", pct: 90 }, { name: "Radiant", code: "RA", pct: 95 }, { name: "Asscher", code: "AS", pct: 90 },
      { name: "Heart", code: "HS", pct: 100 },
    ],
    parcel: ["VVS-EF", "VS-GH", "SI-GH", "SI-IJ"],
    grades: ["AAA", "AA", "A"],
    groups: {
      diamond: [
        { id: "d1", from: 0, melee: true }, { id: "d2", from: 0.03, melee: true }, { id: "d3", from: 0.08, melee: true },
        { id: "d4", from: 0.18, melee: false }, { id: "d5", from: 0.3, melee: false }, { id: "d6", from: 0.5, melee: false },
        { id: "d7", from: 0.7, melee: false }, { id: "d8", from: 0.9, melee: false }, { id: "d9", from: 1.0, melee: false },
        { id: "d10", from: 1.5, melee: false }, { id: "d11", from: 2.0, melee: false },
      ],
      gemstone: [
        { id: "g1", from: 0, melee: true }, { id: "g2", from: 0.1, melee: false }, { id: "g3", from: 0.5, melee: false },
        { id: "g4", from: 1.0, melee: false }, { id: "g5", from: 3.0, melee: false },
      ],
    },
    mm: [[0.8, 0.003], [1.0, 0.005], [1.1, 0.006], [1.2, 0.008], [1.3, 0.01], [1.4, 0.012], [1.5, 0.015], [1.7, 0.02], [1.8, 0.025], [2.0, 0.03], [2.2, 0.04], [2.4, 0.05], [2.5, 0.06], [2.7, 0.07], [3.0, 0.1], [3.3, 0.14], [3.5, 0.16], [3.8, 0.2], [4.1, 0.25], [4.5, 0.33], [5.0, 0.45], [5.2, 0.5], [5.4, 0.6], [5.8, 0.66], [6.0, 0.8], [6.5, 1.0], [7.0, 1.25], [7.4, 1.5], [8.2, 2.0]]
      .map(([mm, ct]) => ({ shape: "Round", mm, ct })),
    types: [
      { id: "lgd", name: "Lab-grown diamond", pub: "Laboratory-grown diamond", family: "diamond", nature: "lab", per: "ct", markup: 35, certFrom: "", clarity: ["VVS1", "VVS2", "VS1", "VS2", "SI1"], colour: ["D", "E", "F", "G", "H"], parcel: ["VVS-EF", "VS-GH"], grades: [], origins: [], treat: [], steps: clone(STEP_LAB), on: true },
      { id: "nd", name: "Natural diamond", pub: "Natural diamond", family: "diamond", nature: "natural", per: "ct", markup: 25, certFrom: 1, clarity: ["VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2"], colour: ["D", "E", "F", "G", "H", "I", "J"], parcel: ["VS-GH", "SI-GH", "SI-IJ"], grades: [], origins: [], treat: [], steps: clone(STEP_NAT), on: true },
      { id: "moi", name: "Moissanite", pub: "Laboratory-created moissanite", family: "simulant", nature: "lab", per: "ct", markup: 60, certFrom: "", clarity: ["VVS1"], colour: ["D", "E", "F"], parcel: ["VVS-EF"], grades: [], origins: [], treat: [], steps: { cl: { VVS1: 100 }, co: { D: 100, E: 96, F: 92 } }, on: true },
      { id: "ruby", name: "Ruby", pub: "Natural ruby", family: "gemstone", nature: "natural", per: "ct", markup: 40, certFrom: 1, clarity: [], colour: [], parcel: [], grades: ["AAA", "AA", "A"], origins: [{ name: "Mozambique", pct: 100 }, { name: "Burma (Myanmar)", pct: 160 }], treat: [{ name: "Heated", pct: 100 }, { name: "Unheated", pct: 140 }], steps: { cl: {}, co: {} }, on: true },
      { id: "bsap", name: "Blue sapphire", pub: "Natural blue sapphire", family: "gemstone", nature: "natural", per: "ct", markup: 40, certFrom: 1, clarity: [], colour: [], parcel: [], grades: ["AAA", "AA", "A"], origins: [{ name: "Sri Lanka", pct: 100 }, { name: "Madagascar", pct: 85 }], treat: [{ name: "Heated", pct: 100 }, { name: "Unheated", pct: 135 }], steps: { cl: {}, co: {} }, on: true },
      { id: "emer", name: "Emerald", pub: "Natural emerald", family: "gemstone", nature: "natural", per: "ct", markup: 40, certFrom: 1, clarity: [], colour: [], parcel: [], grades: ["AAA", "AA", "A"], origins: [{ name: "Zambia", pct: 100 }, { name: "Colombia", pct: 150 }], treat: [{ name: "Minor oil", pct: 100 }, { name: "No oil", pct: 130 }], steps: { cl: {}, co: {} }, on: true },
    ],
    settings: [
      { name: "4-prong", per: "stone", desc: "Four metal claws hold the stone high; most light, classic solitaire.", bands: [{ to: 0.1, charge: 60, cost: 40 }, { to: 0.49, charge: 250, cost: 150 }, { to: 99, charge: 600, cost: 350 }] },
      { name: "6-prong", per: "stone", desc: "Six claws; more secure for larger centre stones.", bands: [{ to: 0.49, charge: 300, cost: 180 }, { to: 99, charge: 750, cost: 450 }] },
      { name: "Bezel", per: "stone", desc: "A metal rim wraps the stone edge; most secure, sleek look.", bands: [{ to: 0.1, charge: 150, cost: 90 }, { to: 0.49, charge: 400, cost: 250 }, { to: 99, charge: 900, cost: 550 }] },
      { name: "Half-bezel", per: "stone", desc: "Rim on two sides only; open sides let in light.", bands: [{ to: 0.49, charge: 350, cost: 220 }, { to: 99, charge: 800, cost: 500 }] },
      { name: "Pavé", per: "stone", desc: "Small stones set close together, held by tiny metal beads.", bands: [{ to: 0.03, charge: 35, cost: 20 }, { to: 99, charge: 60, cost: 35 }] },
      { name: "Micro-pavé", per: "stone", desc: "Pavé with very small stones (about 1 mm); used for halos and bands.", bands: [{ to: 0.02, charge: 45, cost: 28 }, { to: 99, charge: 70, cost: 40 }] },
      { name: "Channel", per: "stone", desc: "Stones sit in a groove between two metal walls; no prongs to snag.", bands: [{ to: 0.1, charge: 70, cost: 45 }, { to: 99, charge: 120, cost: 80 }] },
      { name: "Shared prong", per: "stone", desc: "Neighbouring stones share claws; more sparkle, less metal.", bands: [{ to: 0.1, charge: 55, cost: 35 }, { to: 99, charge: 110, cost: 70 }] },
      { name: "Bar", per: "stone", desc: "Thin metal bars between stones; open sides.", bands: [{ to: 99, charge: 90, cost: 60 }] },
      { name: "Flush (gypsy)", per: "stone", desc: "Stone sunk into the metal surface; for men's rings and accents.", bands: [{ to: 0.1, charge: 80, cost: 50 }, { to: 99, charge: 200, cost: 130 }] },
      { name: "Tension", per: "stone", desc: "Stone held by the pressure of the band ends.", bands: [{ to: 99, charge: 1200, cost: 800 }] },
      { name: "Invisible", per: "stone", desc: "Square stones locked in a hidden grid; no metal visible on top.", bands: [{ to: 99, charge: 180, cost: 120 }] },
      { name: "Cluster", per: "stone", desc: "Several small stones grouped to look like one larger stone.", bands: [{ to: 99, charge: 65, cost: 40 }] },
    ],
    labs: [
      { name: "IGI", charge: 1200, fams: ["diamond", "simulant"] }, { name: "GIA", charge: 3500, fams: ["diamond"] },
      { name: "SGL", charge: 600, fams: ["diamond", "gemstone"] }, { name: "GII", charge: 800, fams: ["gemstone"] },
    ],
    rows: [],
  },
  making: {
    rules: [
      { id: "mk1", name: "Gold — all jewellery", metals: ["gold"], purities: [], types: [], method: "slab", slabs: [{ upto: 2, rate: 1800 }, { upto: 5, rate: 1400 }, { upto: 10, rate: 1100 }, { upto: 9999, rate: 900 }], perG: 1200, pct: 12, flat: 2000, min: 1500, wastage: "", labour: 55, tie: 0, on: true },
      { id: "mk2", name: "Gold 22K — chains and bangles", metals: ["gold"], purities: ["gold:22K"], types: ["chain", "bangle"], method: "pct", slabs: [], perG: 0, pct: 8, flat: 0, min: 1000, wastage: 3, labour: 60, tie: 0, on: true },
      { id: "mk6", name: "Gold — set components (hathphool, small parts)", metals: ["gold"], purities: [], types: ["medallion", "maangtikka"], method: "perG", slabs: [], perG: 1300, pct: 0, flat: 0, min: 800, wastage: "", labour: 55, tie: 0, on: true },
      { id: "mk3", name: "Silver 925", metals: ["silver"], purities: [], types: [], method: "perG", slabs: [], perG: 120, pct: 0, flat: 0, min: 300, wastage: 0, labour: 50, tie: 0, on: true },
      { id: "mk5", name: "Coins and bars", metals: [], purities: [], types: ["coins"], method: "perG", slabs: [], perG: 150, pct: 0, flat: 0, min: 100, wastage: 0, labour: 60, tie: 5, on: true },
      { id: "mk4", name: "Platinum", metals: ["platinum"], purities: [], types: [], method: "perG", slabs: [], perG: 2200, pct: 0, flat: 0, min: 3000, wastage: "", labour: 55, tie: 0, on: true },
    ],
    complexity: [{ name: "Standard", pct: 0 }, { name: "Handmade", pct: 15 }, { name: "Antique", pct: 25 }, { name: "Extra complex", pct: 50 }],
    extras: [{ name: "Enamel / meenakari", type: "pct", value: 20, cost: 50 }, { name: "Filigree", type: "pct", value: 25, cost: 55 }, { name: "Antique finish", type: "flat", value: 800, cost: 400 }],
    addons: [{ name: "Name engraving", price: 500, cost: 100, days: 1 }, { name: "Premium gift box", price: 0, cost: 60, days: 0 }],
  },
  sizes: [
    { id: "ring-us", name: "Ring sizes (US)", base: "6", mode: "grams", step: 0.25,
      sizes: [["4", 14.9], ["4.5", 15.3], ["5", 15.7], ["5.5", 16.1], ["6", 16.5], ["6.5", 16.9], ["7", 17.3], ["7.5", 17.7], ["8", 18.1], ["8.5", 18.5], ["9", 18.9], ["9.5", 19.4], ["10", 19.8], ["10.5", 20.2], ["11", 20.6]].map(([l, mm]) => ({ l, mm, alt: "" })),
      guide: "Measure the inside diameter of a ring that fits, or wrap a paper strip around the finger and divide the length by 3.14." },
    { id: "bangle", name: "Bangle sizes", base: "2.6", mode: "pct", step: 4,
      sizes: [["2.2", 54], ["2.4", 57.2], ["2.6", 60.3], ["2.8", 63.5], ["2.10", 66.7]].map(([l, mm]) => ({ l, mm, alt: "" })),
      guide: "Inside diameter of a bangle that slips over the hand." },
    { id: "chain", name: "Chain lengths (inches)", base: "18", mode: "length", step: 0,
      sizes: ["14", "16", "18", "20", "22", "24", "30"].map((l) => ({ l, mm: Math.round(Number(l) * 25.4), alt: "" })),
      guide: "Chain length end to end, clasp included." },
    { id: "bracelet", name: "Bracelet lengths (inches)", base: "7", mode: "length", step: 0,
      sizes: ["6", "6.5", "7", "7.5", "8"].map((l) => ({ l, mm: Math.round(Number(l) * 25.4), alt: "" })),
      guide: "Wrist size plus about half an inch for comfort." },
    { id: "anklet", name: "Anklet lengths (inches)", base: "10", mode: "length", step: 0,
      sizes: ["9", "9.5", "10", "10.5", "11"].map((l) => ({ l, mm: Math.round(Number(l) * 25.4), alt: "" })),
      guide: "Ankle size plus about half an inch." },
    { id: "hp-chain", name: "Hathphool finger chains (inches)", base: "3", mode: "length", step: 0,
      sizes: ["2.5", "3", "3.5", "4"].map((l) => ({ l, mm: Math.round(Number(l) * 25.4), alt: "" })),
      guide: "Length of the chain from the medallion to the ring." },
  ],
  cats: [
    cat({ id: "ring", name: "Rings", prefix: "RG", chart: "ring-us", sizeLabel: "Ring size", subs: ["Solitaire", "Halo", "Three-stone", "Band", "Eternity", "Cocktail", "Couple", "Men's"], positions: [
      pos({ name: "Centre stone", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "4-prong", mm: 5.2, pcs: 1, choose: true, max: 1, slot: "centre", where: "On top of the ring, held above the band" }),
      pos({ name: "Halo", role: "side", setting: "Micro-pavé", mm: 1.1, pcs: 24, max: 72, slot: "halo", where: "A ring of small stones around the centre stone" }),
      pos({ name: "Side accents", role: "accent", setting: "4-prong", mm: 3.0, pcs: 2, max: 6, slot: "sideaccent", where: "One stone each side of the centre" }),
      pos({ name: "Shoulders", role: "side", setting: "Pavé", mm: 1.3, pcs: 16, max: 48, slot: "shoulder", where: "Down both sides of the band next to the centre" }),
      pos({ name: "Band (eternity)", role: "side", setting: "Channel", mm: 2.0, pcs: 20, max: 60, follows: true, pcsStep: 1, slot: "band", where: "All around the band; count grows with ring size" }),
    ] }),
    cat({ id: "earrings", name: "Earrings", prefix: "ER", sold: "pair", extraLabel: "Back type", extraOptions: ["Screw back", "Push back", "Lever back", "Huggie", "Hook"], subs: ["Studs", "Hoops", "Huggies", "Drops", "Jhumkas", "Ear cuffs"], positions: [
      pos({ name: "Centre stone (each earring)", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "4-prong", mm: 4.1, pcs: 1, choose: true, max: 1, slot: "centre", where: "Front of each stud; pieces are per earring" }),
      pos({ name: "Halo", role: "side", setting: "Micro-pavé", mm: 1.1, pcs: 17, max: 51, slot: "halo", where: "Around each centre stone" }),
      pos({ name: "Drop stone", role: "accent", fams: ["diamond", "simulant", "gemstone"], setting: "Bezel", shape: "Pear", mm: 4.0, pcs: 1, max: 3, slot: "drop", where: "Hangs below each stud" }),
    ] }),
    cat({ id: "pendant", name: "Pendants", prefix: "PD", extraLabel: "Chain included", extraOptions: ["No", "Yes"], subs: ["Solitaire", "Halo", "Initial", "Heart", "Religious"], positions: [
      pos({ name: "Centre stone", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "4-prong", mm: 5.2, pcs: 1, choose: true, max: 1, slot: "centre", where: "Middle of the pendant" }),
      pos({ name: "Halo", role: "side", setting: "Micro-pavé", mm: 1.1, pcs: 16, max: 48, slot: "halo", where: "Around the centre stone" }),
    ] }),
    cat({ id: "necklace", name: "Necklaces", prefix: "NK", chart: "chain", sizeLabel: "Length", extraLabel: "Clasp", extraOptions: ["Lobster", "Spring ring", "S-hook", "Screw clasp"], subs: ["Diamond line", "Choker", "Layered", "Statement"], positions: [
      pos({ name: "Focal stone", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "6-prong", mm: 6.5, pcs: 1, choose: true, max: 1, slot: "focal", where: "Lowest point at the front" }),
      pos({ name: "Line stones (front)", role: "side", fams: ["diamond", "simulant", "gemstone"], setting: "Shared prong", mm: 2.4, pcs: 25, choose: true, max: 75, slot: "line", where: "Across the front section" }),
    ] }),
    cat({ id: "chain", name: "Chains", prefix: "CH", chart: "chain", sizeLabel: "Length", extraLabel: "Clasp", extraOptions: ["Lobster", "Spring ring", "S-hook"], subs: ["Rope", "Box", "Cable", "Figaro", "Curb"] }),
    cat({ id: "mangalsutra", name: "Mangalsutra", prefix: "MS", chart: "chain", sizeLabel: "Length", extraLabel: "Clasp", extraOptions: ["Lobster", "Hook"], subs: ["Short", "Long"], positions: [
      pos({ name: "Pendant stones", role: "accent", setting: "4-prong", mm: 1.3, pcs: 12, max: 36, slot: "focal", where: "On the mangalsutra pendant" }),
    ] }),
    cat({ id: "bracelet", name: "Bracelets", prefix: "BR", chart: "bracelet", sizeLabel: "Wrist length", extraLabel: "Clasp", extraOptions: ["Box clasp", "Lobster"], subs: ["Tennis", "Chain", "Charm", "Cuff"], positions: [
      pos({ name: "Line stones", role: "side", fams: ["diamond", "simulant", "gemstone"], setting: "Shared prong", mm: 2.4, pcs: 46, choose: true, max: 138, follows: true, pcsStep: 3, slot: "line", where: "All around the bracelet; count grows with length" }),
    ] }),
    cat({ id: "bangle", name: "Bangles", prefix: "BG", chart: "bangle", sizeLabel: "Bangle size", floor: 4, extraLabel: "Opening", extraOptions: ["Closed", "Openable (screw)", "Hinged"], subs: ["Plain", "Studded", "Kada", "Openable"], positions: [
      pos({ name: "Front stones", role: "side", fams: ["diamond", "simulant", "gemstone"], setting: "Shared prong", mm: 2.5, pcs: 21, choose: true, max: 63, slot: "front", where: "Across the top third of the bangle" }),
    ] }),
    cat({ id: "anklet", name: "Anklets", prefix: "AK", chart: "anklet", sizeLabel: "Length", extraLabel: "Clasp", extraOptions: ["Lobster", "S-hook"], subs: ["Payal", "Chain", "Charm"] }),
    cat({ id: "nosepin", name: "Nose pins", prefix: "NP", extraLabel: "Back type", extraOptions: ["Screw", "Bend", "L-shape"], subs: ["Stud", "Ring"], positions: [
      pos({ name: "Stone", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "4-prong", mm: 2.0, pcs: 1, choose: true, max: 1, slot: "centre", where: "Front of the nose pin" }),
    ] }),
    // ---- set components (used inside sets such as hathphool / bridal sets) ----
    cat({ id: "medallion", name: "Medallion / centrepiece", prefix: "MD", subs: ["Hathphool centre", "Round", "Floral"], positions: [
      pos({ name: "Centre stone", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "Bezel", mm: 4.1, pcs: 1, choose: true, max: 1, slot: "centre", where: "Middle of the medallion" }),
      pos({ name: "Petal stones", role: "side", setting: "Pavé", mm: 1.3, pcs: 12, max: 48, slot: "halo", where: "Around the centre" }),
    ] }),
    cat({ id: "fingerchain", name: "Finger chain (hathphool)", prefix: "FC", chart: "hp-chain", sizeLabel: "Chain length", subs: ["Plain", "Studded"] }),
    cat({ id: "maangtikka", name: "Maang tikka", prefix: "MT", subs: ["Classic", "Borla", "Matha patti"], positions: [
      pos({ name: "Centre stone", role: "centre", fams: ["diamond", "simulant", "gemstone"], setting: "Bezel", mm: 4.1, pcs: 1, choose: true, max: 1, slot: "centre", where: "Middle of the tikka" }),
    ] }),
    cat({ id: "coins", name: "Coins", prefix: "CN", floor: 0, discountable: false, subs: ["Gold coin", "Silver coin", "Bar"] }),
  ],
  lists: {
    collections: ["Bridal", "Everyday", "Festive", "Gifting", "Office wear", "Men", "Kids"],
    sections: ["Best sellers", "New arrivals", "Trending", "Gifts under ₹25,000", "Bridal edit", "Back in stock", "Ready to ship"],
    occasions: ["Engagement", "Wedding", "Anniversary", "Birthday", "Daily wear", "Party", "Festive"],
    genders: ["Women", "Men", "Unisex", "Kids"],
    styles: ["Classic", "Minimal", "Traditional", "Contemporary"],
  },
  tax: [
    { id: "gst3", name: "Jewellery GST", rate: 3, hsn: "7113", from: "2017-07-01" },
    { id: "job5", name: "Job work on customer's gold", rate: 5, hsn: "9988", from: "2017-07-01" },
  ],
};

// Seed the stone rate list (cost ₹ per ct, Round) — illustrative figures.
(function seedRows() {
  const R = DEF.stones.rows;
  const add = (st, g, q, cost) => R.push({ id: "r" + R.length, st, shape: "Round", q, g, cost: Math.round(cost / 100) * 100, mk: "" });
  const T = (id) => DEF.stones.types.find((t) => t.id === id);
  const fillDia = (id, melee, single) => {
    const t = T(id);
    for (const g in melee) for (const q in melee[g]) add(id, g, q, melee[g][q]);
    for (const g in single)
      for (const c of t.clarity)
        for (const co of t.colour)
          add(id, g, `${c}-${co}`, (((single[g] * (t.steps.cl[c] || 100)) / (t.steps.cl.VS1 || 100)) * (t.steps.co[co] || 100)) / (t.steps.co.G || 100));
  };
  fillDia("lgd", { d1: { "VVS-EF": 12000, "VS-GH": 9000 }, d2: { "VVS-EF": 12600, "VS-GH": 9500 }, d3: { "VVS-EF": 13500, "VS-GH": 10000 } }, { d4: 16000, d5: 20000, d6: 24000, d7: 26000, d8: 28000, d9: 30000, d10: 34000, d11: 38000 });
  fillDia("nd", { d1: { "VS-GH": 45000, "SI-GH": 36000, "SI-IJ": 30000 }, d2: { "VS-GH": 50000, "SI-GH": 40000, "SI-IJ": 33000 }, d3: { "VS-GH": 56000, "SI-GH": 45000, "SI-IJ": 37000 } }, { d4: 55000, d5: 85000, d6: 140000, d7: 170000, d8: 210000, d9: 260000, d10: 380000, d11: 520000 });
  const moi = T("moi");
  for (const g of ["d1", "d2", "d3"]) add("moi", g, "VVS-EF", 3000);
  for (const g of ["d4", "d5", "d6", "d7", "d8", "d9", "d10", "d11"]) for (const co of moi.colour) add("moi", g, `VVS1-${co}`, (4000 * moi.steps.co[co]) / 100);
  const gem = { ruby: 1, bsap: 1.2, emer: 1.1 }, gf = { g1: 0.7, g2: 1, g3: 1.6, g4: 2.5, g5: 4 }, gq = { AAA: 8000, AA: 4000, A: 1500 };
  for (const id in gem) for (const g in gf) for (const q in gq) add(id, g, q, gq[q] * gf[g] * gem[id]);
})();

export const defaultMaster = () => clone(DEF);
