export const METAL_TYPES = [
  "Gold",
  "Silver",
  "Platinum",
  "Rose Gold",
  "White Gold",
  "Yellow Gold",
  "Steel",
  "Titanium",
  "Palladium",
  "Brass",
  "Copper",
];

export const METAL_KARATS = {
  Gold: ["24K", "22K", "18K", "14K", "10K"],
  Silver: ["999", "925", "900"],
  Platinum: ["950", "900", "850"],
  "Rose Gold": ["18K", "14K", "10K"],
  "White Gold": ["18K", "14K", "10K"],
  "Yellow Gold": ["22K", "18K", "14K", "10K"],
  Steel: ["316L", "304"],
  Titanium: ["Grade 5", "Grade 2"],
  Palladium: ["950"],
  Brass: ["Standard"],
  Copper: ["Standard"],
};

export const METAL_COLORS = [
  "Yellow Gold",
  "Rose Gold",
  "White Gold",
  "Silver",
  "Platinum White",
  "Black Rhodium",
  "Two Tone",
  "Tri-color",
];

export const METAL_FINISHES = [
  "High Polish",
  "Matte",
  "Satin",
  "Brushed",
  "Hammered",
  "Antique",
  "Rhodium Plated",
  "Gold Plated",
];

export const STONE_TYPES = [
  "Diamond",
  "Lab-Grown Diamond",
  "Moissanite",
  "Ruby",
  "Emerald",
  "Sapphire",
  "Pearl",
  "Amethyst",
  "Topaz",
  "Opal",
  "Aquamarine",
  "Citrine",
  "Tanzanite",
  "Cubic Zirconia",
  "None",
];

export const STONE_SHAPES = [
  "Round",
  "Brilliant",
  "Princess",
  "Oval",
  "Emerald Cut",
  "Pear",
  "Marquise",
  "Cushion",
  "Heart",
  "Asscher",
  "Radiant",
  "Baguette",
  "Trillion",
];

export const STONE_CUTS = ["Excellent", "Very Good", "Good", "Fair", "Poor"];

export const STONE_CLARITIES = [
  "FL",
  "IF",
  "VVS1",
  "VVS2",
  "VS1",
  "VS2",
  "SI1",
  "SI2",
  "I1",
  "AAA",
  "AA",
  "A",
];

export const STONE_COLOR_GRADES = [
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "Colorless",
  "Near Colorless",
  "Fancy",
];

export const STONE_SETTINGS = [
  "Prong",
  "Bezel",
  "Pavé",
  "Channel",
  "Tension",
  "Cluster",
  "Flush",
  "Invisible",
];

export const CERTIFICATIONS = [
  "IGI",
  "GIA",
  "HRD",
  "AGS",
  "SGL",
  "BIS",
  "None",
];

export const GENDERS = ["Women", "Men", "Unisex", "Kids"];

export const OCCASIONS = [
  "Wedding",
  "Bridal",
  "Engagement",
  "Anniversary",
  "Birthday",
  "Festive",
  "Daily Wear",
  "Party",
  "Casual",
];

export const MADE_IN_COUNTRIES = [
  "India",
  "Italy",
  "USA",
  "Thailand",
  "China",
  "UAE",
];

export const RING_SIZES = Array.from({ length: 25 }, (_, i) => {
  const size = 3 + i * 0.5;
  return size % 1 === 0 ? `${size}` : size.toFixed(1);
});

export const BRACELET_LENGTHS = [
  '6"',
  '6.5"',
  '7"',
  '7.5"',
  '8"',
  '8.5"',
  '9"',
];

export const CHAIN_LENGTHS = [
  '16"',
  '18"',
  '20"',
  '22"',
  '24"',
  '26"',
  '28"',
  '30"',
];
