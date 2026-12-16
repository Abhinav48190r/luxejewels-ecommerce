// client/src/config/masterConfigs.js

export const MASTER_CONFIGS = {
  // ============================================
  // 1. JEWELLERY TYPES
  // ============================================
  "jewellery-types": {
    key: "jewellery-types",
    serviceKey: "jewelleryTypes",
    title: "Jewellery Types",
    singular: "Jewellery Type",
    description: "Ring, Necklace, Earring, Bangle, Bracelet types",
    icon: "Gem",
    listColumns: [
      { key: "name", label: "Name", type: "text" },
      { key: "slug", label: "Slug", type: "code" },
      { key: "sortOrder", label: "Order", type: "number" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Name",
        type: "text",
        required: true,
        placeholder: "e.g. Ring",
      },
      {
        name: "slug",
        label: "Slug",
        type: "text",
        hint: "Auto-generated from name",
      },
      { name: "description", label: "Description", type: "textarea" },
      {
        name: "icon",
        label: "Icon Name",
        type: "text",
        placeholder: "circle, gem, crown",
      },
      { name: "image", label: "Image URL", type: "text" },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 2. METAL MASTER
  // ============================================
  metals: {
    key: "metals",
    serviceKey: "metals",
    title: "Metal Master",
    singular: "Metal Variant",
    description: "Market rates, purity, margin — drives live pricing",
    icon: "Coins",
    listColumns: [
      { key: "metalType", label: "Metal", type: "badge" },
      { key: "karat", label: "Karat", type: "badge" },
      { key: "purityLabel", label: "Purity", type: "text" },
      { key: "ratePerGram", label: "Rate/g", type: "currency" },
      { key: "marginPerGram", label: "Margin/g", type: "currency" },
      { key: "isVisibleOnPDP", label: "PDP", type: "boolean" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "metalType",
        label: "Metal Type",
        type: "select",
        required: true,
        options: [
          "Gold",
          "Silver",
          "Platinum",
          "Rose Gold",
          "White Gold",
          "Yellow Gold",
          "Steel",
          "Titanium",
        ],
      },
      {
        name: "karat",
        label: "Karat / Purity",
        type: "text",
        required: true,
        placeholder: "24K, 22K, 18K, 925, 950",
      },
      {
        name: "purityLabel",
        label: "Purity Label",
        type: "text",
        placeholder: "e.g. 750 Hallmarked",
      },
      {
        name: "purityFactor",
        label: "Purity Factor",
        type: "number",
        step: "0.001",
        default: 0.999,
        hint: "24K = 0.999, 22K = 0.916, 18K = 0.750",
      },
      {
        name: "ratePerGram",
        label: "Market Rate (₹/g)",
        type: "number",
        step: "0.01",
        required: true,
        hint: "Base 24K rate. Lower karats auto-scale via purity factor.",
      },
      {
        name: "marginPerGram",
        label: "Jeweller Margin (₹/g)",
        type: "number",
        step: "0.01",
        default: 0,
      },
      {
        name: "defaultWastage",
        label: "Default Wastage %",
        type: "number",
        step: "0.1",
        default: 8,
      },
      {
        name: "isVisibleOnPDP",
        label: "Show on Product Page",
        type: "boolean",
        default: true,
      },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 3. MATERIAL COLORS
  // ============================================
  "material-colors": {
    key: "material-colors",
    serviceKey: "materialColors",
    title: "Material Colors",
    singular: "Material Color",
    description: "Yellow Gold, Rose Gold, White Gold, Two-tone finishes",
    icon: "Palette",
    listColumns: [
      { key: "name", label: "Color", type: "text" },
      { key: "hexCode", label: "Hex", type: "color" },
      { key: "sortOrder", label: "Order", type: "number" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Color Name",
        type: "text",
        required: true,
        placeholder: "Rose Gold",
      },
      {
        name: "hexCode",
        label: "Hex Code",
        type: "color",
        placeholder: "#B76E79",
      },
      { name: "description", label: "Description", type: "textarea" },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 4. MAKING CHARGES
  // ============================================
  "making-charges": {
    key: "making-charges",
    serviceKey: "makingCharges",
    title: "Making Charge Master",
    singular: "Making Charge",
    description: "Per-gram rate applied to metal value during pricing",
    icon: "Hammer",
    listColumns: [
      { key: "name", label: "Name", type: "text" },
      { key: "appliesTo", label: "Applies To", type: "badge" },
      { key: "model", label: "Model", type: "code" },
      { key: "valuePerGram", label: "Rate", type: "currency" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Name",
        type: "text",
        required: true,
        placeholder: "e.g. Gold Standard",
      },
      {
        name: "appliesTo",
        label: "Applies To",
        type: "select",
        required: true,
        options: [
          "Gold",
          "Enamel Gold",
          "Silver",
          "Platinum",
          "Diamond Studded",
          "Default",
        ],
      },
      {
        name: "model",
        label: "Model",
        type: "select",
        options: [
          "FLAT_PER_GRAM",
          "PERCENT_OF_METAL",
          "PER_PRODUCT_TYPE",
          "MATRIX",
        ],
        default: "FLAT_PER_GRAM",
      },
      {
        name: "valuePerGram",
        label: "Value (₹ or %)",
        type: "number",
        step: "0.01",
        required: true,
      },
      {
        name: "minCharge",
        label: "Minimum Charge (₹)",
        type: "number",
        step: "0.01",
      },
      {
        name: "maxCharge",
        label: "Maximum Charge (₹)",
        type: "number",
        step: "0.01",
      },
      { name: "description", label: "Description", type: "textarea" },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 5. PRODUCT STYLES
  // ============================================
  "product-styles": {
    key: "product-styles",
    serviceKey: "productStyles",
    title: "Product Styles",
    singular: "Product Style",
    description: "Solitaire, Halo, Cluster, Antique, Temple, Kundan styles",
    icon: "Sparkles",
    listColumns: [
      { key: "name", label: "Name", type: "text" },
      { key: "slug", label: "Slug", type: "code" },
      { key: "sortOrder", label: "Order", type: "number" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Style Name",
        type: "text",
        required: true,
        placeholder: "Solitaire",
      },
      { name: "slug", label: "Slug", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "icon", label: "Icon", type: "text" },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 6. STONE MASTER ⭐
  // ============================================
  stones: {
    key: "stones",
    serviceKey: "stones",
    title: "Stone Master",
    singular: "Stone",
    description:
      "Diamond, Ruby, Emerald, Sapphire — rates, clarity, certifications",
    icon: "Diamond",
    listColumns: [
      { key: "name", label: "Stone", type: "text" },
      { key: "category", label: "Category", type: "badge" },
      { key: "origin", label: "Origin", type: "text" },
      { key: "defaultRatePerCarat", label: "Rate/ct", type: "currency" },
      { key: "certification", label: "Cert.", type: "text" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Stone Name",
        type: "text",
        required: true,
        placeholder: "e.g. Diamond",
      },
      { name: "slug", label: "Slug", type: "text" },
      {
        name: "category",
        label: "Category",
        type: "select",
        options: ["Natural", "Lab-Grown", "Synthetic", "Simulant", "Organic"],
      },
      {
        name: "origin",
        label: "Origin",
        type: "text",
        placeholder: "India, South Africa, Lab",
      },
      {
        name: "defaultRatePerCarat",
        label: "Default Rate (₹/ct)",
        type: "number",
        step: "0.01",
      },
      {
        name: "defaultClarity",
        label: "Default Clarity",
        type: "text",
        placeholder: "VVS1, VS1, SI1",
      },
      {
        name: "defaultColorGrade",
        label: "Default Color Grade",
        type: "text",
        placeholder: "D-F, G-H",
      },
      {
        name: "defaultShape",
        label: "Default Shape",
        type: "text",
        placeholder: "Round Brilliant",
      },
      {
        name: "certification",
        label: "Certification Body",
        type: "text",
        placeholder: "IGI, GIA, HRD",
      },
      { name: "description", label: "Description", type: "textarea" },
      { name: "image", label: "Image URL", type: "text" },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 7. STONE SHAPES
  // ============================================
  "stone-shapes": {
    key: "stone-shapes",
    serviceKey: "stoneShapes",
    title: "Stone Shapes",
    singular: "Stone Shape",
    description: "Round, Princess, Oval, Pear, Marquise cuts",
    icon: "Hexagon",
    listColumns: [
      { key: "name", label: "Shape", type: "text" },
      { key: "slug", label: "Slug", type: "code" },
      { key: "sortOrder", label: "Order", type: "number" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      { name: "name", label: "Shape Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text" },
      { name: "icon", label: "Icon", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 8. SIZE MASTER
  // ============================================
  sizes: {
    key: "sizes",
    serviceKey: "sizes",
    title: "Size Master",
    singular: "Size",
    description: "Ring sizes (1-25), chain lengths, bracelet sizes",
    icon: "Ruler",
    listColumns: [
      { key: "type", label: "Type", type: "badge" },
      { key: "value", label: "Value", type: "text" },
      { key: "displayValue", label: "Display", type: "text" },
      { key: "sortOrder", label: "Order", type: "number" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "type",
        label: "Size Type",
        type: "select",
        required: true,
        options: [
          "RING",
          "CHAIN",
          "BRACELET",
          "BANGLE",
          "ANKLET",
          "EARRING",
          "NECKLACE",
          "PENDANT",
        ],
      },
      {
        name: "value",
        label: "Value",
        type: "text",
        required: true,
        placeholder: "8 or 18 inches",
      },
      {
        name: "displayValue",
        label: "Display Value",
        type: "text",
        required: true,
        placeholder: 'Size 8 / 18"',
      },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 9. SIZE WEIGHT FACTORS
  // ============================================
  "size-weight-factors": {
    key: "size-weight-factors",
    serviceKey: "sizeWeightFactors",
    title: "Size-Weight Factorization",
    singular: "Size-Weight Factor",
    description: "Weight multiplier per size — size 8 = 1.15x of size 6",
    icon: "Scale",
    listColumns: [
      { key: "sizeType", label: "Size Type", type: "badge" },
      { key: "sizeValue", label: "Size", type: "text" },
      { key: "metalType", label: "Metal", type: "text" },
      { key: "weightFactor", label: "Factor", type: "text" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "sizeType",
        label: "Size Type",
        type: "select",
        required: true,
        options: ["RING", "CHAIN", "BRACELET", "BANGLE"],
      },
      {
        name: "sizeValue",
        label: "Size Value",
        type: "text",
        required: true,
        placeholder: "6, 7, 8",
      },
      {
        name: "metalType",
        label: "Metal Type",
        type: "text",
        required: true,
        placeholder: "Gold, Silver",
      },
      {
        name: "weightFactor",
        label: "Weight Factor",
        type: "number",
        step: "0.01",
        required: true,
        hint: "Multiplier: 1.0 = base, 1.15 = 15% heavier",
      },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 10. OCCASIONS
  // ============================================
  occasions: {
    key: "occasions",
    serviceKey: "occasions",
    title: "Occasions",
    singular: "Occasion",
    description: "Wedding, Bridal, Festive, Daily Wear, Anniversary",
    icon: "Gift",
    listColumns: [
      { key: "name", label: "Name", type: "text" },
      { key: "season", label: "Season", type: "text" },
      { key: "sortOrder", label: "Order", type: "number" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Occasion Name",
        type: "text",
        required: true,
        placeholder: "Wedding",
      },
      { name: "slug", label: "Slug", type: "text" },
      { name: "icon", label: "Icon", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      {
        name: "season",
        label: "Season / Festival",
        type: "text",
        placeholder: "Diwali, Winter",
      },
      { name: "sortOrder", label: "Sort Order", type: "number", default: 0 },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 11. RETURN POLICIES
  // ============================================
  "return-policies": {
    key: "return-policies",
    serviceKey: "returnPolicies",
    title: "Return Policies",
    singular: "Return Policy",
    description: "Return windows, refund types per category",
    icon: "RotateCcw",
    listColumns: [
      { key: "name", label: "Policy", type: "text" },
      { key: "returnDays", label: "Days", type: "number" },
      { key: "refundType", label: "Refund Type", type: "badge" },
      { key: "isDefault", label: "Default", type: "boolean" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      {
        name: "name",
        label: "Policy Name",
        type: "text",
        required: true,
        placeholder: "Standard 7-Day Return",
      },
      {
        name: "returnDays",
        label: "Return Window (days)",
        type: "number",
        required: true,
        default: 7,
      },
      {
        name: "refundType",
        label: "Refund Type",
        type: "select",
        options: ["FULL", "PARTIAL", "EXCHANGE_ONLY", "STORE_CREDIT", "NONE"],
        default: "FULL",
      },
      {
        name: "conditions",
        label: "Conditions",
        type: "textarea",
        placeholder: "Item must be unworn with tags intact...",
      },
      {
        name: "appliesTo",
        label: "Applies To",
        type: "text",
        placeholder: "All, Rings, Kits",
      },
      {
        name: "isDefault",
        label: "Default Policy",
        type: "boolean",
        default: false,
      },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },

  // ============================================
  // 12. KARIGAR
  // ============================================
  karigars: {
    key: "karigars",
    serviceKey: "karigars",
    title: "Karigar (Artisans)",
    singular: "Karigar",
    description: "Artisan tracking with specialization and commission",
    icon: "Users",
    listColumns: [
      { key: "name", label: "Name", type: "text" },
      { key: "phone", label: "Phone", type: "code" },
      { key: "location", label: "Location", type: "text" },
      { key: "expertise", label: "Expertise", type: "text" },
      { key: "commissionPercent", label: "Commission", type: "percent" },
      { key: "isActive", label: "Status", type: "boolean" },
    ],
    fields: [
      { name: "name", label: "Full Name", type: "text", required: true },
      { name: "email", label: "Email", type: "email" },
      {
        name: "phone",
        label: "Phone",
        type: "text",
        placeholder: "+91 9876543210",
      },
      {
        name: "location",
        label: "Location",
        type: "text",
        placeholder: "Jaipur, Rajasthan",
      },
      {
        name: "expertise",
        label: "Expertise",
        type: "text",
        placeholder: "Kundan, Meenakari, Diamond Setting",
      },
      {
        name: "commissionPercent",
        label: "Commission %",
        type: "number",
        step: "0.1",
        default: 0,
      },
      { name: "bio", label: "Bio / Notes", type: "textarea" },
      { name: "isActive", label: "Active", type: "boolean", default: true },
    ],
  },
};

// Ordered list for Hub page
export const MASTER_ORDER = [
  "jewellery-types",
  "metals",
  "material-colors",
  "making-charges",
  "product-styles",
  "stones",
  "stone-shapes",
  "sizes",
  "size-weight-factors",
  "occasions",
  "return-policies",
  "karigars",
];

export const getMasterConfig = (key) => MASTER_CONFIGS[key] || null;

// These lists are now managed in the Pricing Master (/admin/pricing) and no longer drive prices
export const PRICING_MASTERS = ["jewellery-types", "metals", "material-colors", "making-charges", "stones", "stone-shapes", "sizes", "size-weight-factors"];
// The lists still edited here ("Store lists")
export const STORE_LIST_ORDER = MASTER_ORDER.filter((k) => !PRICING_MASTERS.includes(k));
