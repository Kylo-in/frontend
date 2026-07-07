// src/features/catalog/catalogData.js
//
// UI-ONLY mock data for the workspace Catalog page. No backend yet — shapes
// mirror the planned API (catalog → fields[] → items[] → cardSlots{}) so the
// page can be wired to real endpoints later without restructuring.
//
// Field system: a field = name + type. Five types cover every vertical:
//   text · range · choice · image · link
// plus two per-field toggles — `filterable` ("agent can filter by this",
// drives the skill's qualifying questions) and `showOnCard`.
// Templates are just presets over this system; "custom" starts blank.

export const FIELD_TYPE_META = {
  text:   { label: "text",   color: "var(--ink-500)",  tint: "var(--surface-sunk)" },
  range:  { label: "range",  color: "#7C3AED", tint: "rgba(124,58,237,0.12)" },
  choice: { label: "choice", color: "#16A34A", tint: "rgba(22,163,74,0.12)" },
  image:  { label: "image",  color: "#B45309", tint: "rgba(217,119,6,0.14)" },
  link:   { label: "link",   color: "#4F46E5", tint: "rgba(79,70,229,0.12)" },
};

// Fixed card anatomy — users map fields to slots, never design layouts.
// `accepts` restricts which field types a slot can take.
export const CARD_SLOTS = [
  { id: "image",    label: "Image",       hint: "image type field", accepts: ["image"] },
  { id: "title",    label: "Title",       hint: "main heading",     accepts: ["text"] },
  { id: "subtitle", label: "Subtitle",    hint: "secondary line",   accepts: ["text"] },
  { id: "price",    label: "Price line",  hint: "range type field", accepts: ["range", "text"] },
  { id: "chip1",    label: "Chip 1",      hint: "choice field",     accepts: ["choice", "text"] },
  { id: "chip2",    label: "Chip 2",      hint: "choice or text",   accepts: ["choice", "text"] },
  { id: "chip3",    label: "Chip 3",      hint: "optional",         accepts: ["choice", "text"] },
  { id: "link",     label: "Link button", hint: "link type field",  accepts: ["link"] },
];

const RE_FIELDS = [
  { id: "image",      name: "Image",        desc: "Project photo",        type: "image",  filterable: false, showOnCard: true },
  { id: "name",       name: "Project name", desc: "Card title",           type: "text",   filterable: false, showOnCard: true },
  { id: "developer",  name: "Developer",    desc: "Card subtitle",        type: "text",   filterable: false, showOnCard: true },
  { id: "price",      name: "Price",        desc: "₹ min / max",          type: "range",  filterable: true,  showOnCard: true },
  { id: "bhk",        name: "BHK",          desc: "Chip field",           type: "choice", filterable: true,  showOnCard: true, options: ["1 BHK", "2 BHK", "3 BHK", "4 BHK"] },
  { id: "locality",   name: "Locality",     desc: "Chip field",           type: "choice", filterable: true,  showOnCard: true, options: ["Panathur", "Whitefield", "Bagalur", "Sarjapur", "Devanahalli"] },
  { id: "possession", name: "Possession",   desc: "Chip field",           type: "text",   filterable: false, showOnCard: true },
  { id: "url",        name: "Project URL",  desc: "“View project” button", type: "link", filterable: false, showOnCard: true },
];

const RE_ITEMS = [
  { id: "re1", color: "#6366F1", active: true,  values: { name: "Sobha Dream Acres",          developer: "Sobha Ltd",           price: { min: "₹38L", max: "₹52L" },   bhk: ["2 BHK", "3 BHK"],          locality: ["Panathur"],    possession: "Dec 2026", url: "https://example.com/sobha" } },
  { id: "re2", color: "#22C55E", active: true,  values: { name: "Prestige Lakeside Habitat",   developer: "Prestige Group",      price: { min: "₹65L", max: "₹98L" },   bhk: ["2 BHK", "3 BHK", "4 BHK"], locality: ["Whitefield"],  possession: "Mar 2027", url: "https://example.com/prestige" } },
  { id: "re3", color: "#8B5CF6", active: true,  values: { name: "Brigade Cornerstone Utopia",  developer: "Brigade Group",       price: { min: "₹72L", max: "₹1.1Cr" }, bhk: ["3 BHK", "4 BHK"],          locality: ["Whitefield"],  possession: "Jun 2027", url: "https://example.com/brigade" } },
  { id: "re4", color: "#14B8A6", active: false, values: { name: "Godrej Park Greens",          developer: "Godrej Properties",   price: { min: "₹42L", max: "₹68L" },   bhk: ["2 BHK", "3 BHK"],          locality: ["Bagalur"],     possession: "Sep 2026", url: "https://example.com/godrej" } },
  { id: "re5", color: "#3B82F6", active: true,  values: { name: "Assetz Earth & Essence",      developer: "Assetz Property",     price: { min: "₹55L", max: "₹82L" },   bhk: ["2 BHK", "3 BHK", "4 BHK"], locality: ["Sarjapur"],    possession: "Dec 2027", url: "https://example.com/assetz" } },
  { id: "re6", color: "#F59E0B", active: true,  values: { name: "Tata One Bangalore",          developer: "Tata Housing",        price: { min: "₹32L", max: "₹48L" },   bhk: ["2 BHK", "3 BHK"],          locality: ["Devanahalli"], possession: "Mar 2028", url: "https://example.com/tata" } },
];

const JW_FIELDS = [
  { id: "image",    name: "Image",        desc: "Product photo",      type: "image",  filterable: false, showOnCard: true },
  { id: "name",     name: "Product name", desc: "Card title",         type: "text",   filterable: false, showOnCard: true },
  { id: "brand",    name: "Brand",        desc: "Card subtitle",      type: "text",   filterable: false, showOnCard: true },
  { id: "price",    name: "Price",        desc: "₹ min / max",        type: "range",  filterable: true,  showOnCard: true },
  { id: "metal",    name: "Metal",        desc: "Chip field",         type: "choice", filterable: true,  showOnCard: true, options: ["Gold", "Silver", "Diamond", "Platinum"] },
  { id: "category", name: "Category",     desc: "Chip field",         type: "choice", filterable: true,  showOnCard: true, options: ["Ring", "Necklace", "Earrings", "Bangle"] },
  { id: "occasion", name: "Occasion",     desc: "Chip field",         type: "choice", filterable: true,  showOnCard: true, options: ["Daily wear", "Wedding", "Festive"] },
  { id: "url",      name: "Product URL",  desc: "“View product” button", type: "link", filterable: false, showOnCard: true },
];

const JW_ITEMS = [
  { id: "jw1", color: "#EC4899", active: true, values: { name: "Aria Diamond Ring",       brand: "Kalyan",   price: { min: "₹45K", max: "₹80K" },  metal: ["Diamond", "Gold"], category: ["Ring"],     occasion: ["Wedding"],    url: "https://example.com/aria" } },
  { id: "jw2", color: "#F59E0B", active: true, values: { name: "Meera Gold Necklace",     brand: "Tanishq",  price: { min: "₹1.2L", max: "₹2.4L" }, metal: ["Gold"],            category: ["Necklace"], occasion: ["Festive"],    url: "https://example.com/meera" } },
  { id: "jw3", color: "#8B5CF6", active: true, values: { name: "Ivy Silver Earrings",     brand: "Giva",     price: { min: "₹2K", max: "₹6K" },     metal: ["Silver"],          category: ["Earrings"], occasion: ["Daily wear"], url: "https://example.com/ivy" } },
  { id: "jw4", color: "#14B8A6", active: true, values: { name: "Noor Platinum Bangle",    brand: "Kalyan",   price: { min: "₹90K", max: "₹1.6L" },  metal: ["Platinum"],        category: ["Bangle"],   occasion: ["Wedding"],    url: "https://example.com/noor" } },
];

export const TEMPLATES = {
  real_estate: {
    id: "real_estate",
    label: "Real estate",
    catalogName: "Kylo Projects",
    itemNoun: ["project", "projects"],
    fields: RE_FIELDS,
    items: RE_ITEMS,
    cardSlots: { image: "image", title: "name", subtitle: "developer", price: "price", chip1: "bhk", chip2: "locality", chip3: "possession", link: "url" },
    linkLabel: "View project",
  },
  jewellery: {
    id: "jewellery",
    label: "Jewellery",
    catalogName: "Kylo Collection",
    itemNoun: ["item", "items"],
    fields: JW_FIELDS,
    items: JW_ITEMS,
    cardSlots: { image: "image", title: "name", subtitle: "brand", price: "price", chip1: "metal", chip2: "category", chip3: "occasion", link: "url" },
    linkLabel: "View product",
  },
  automobiles: {
    id: "automobiles",
    label: "Automobiles",
    catalogName: "Kylo Motors",
    itemNoun: ["vehicle", "vehicles"],
    fields: [
      { id: "image",        name: "Image",        desc: "Vehicle photo",           type: "image",  filterable: false, showOnCard: true },
      { id: "name",         name: "Model name",   desc: "Card title",              type: "text",   filterable: false, showOnCard: true },
      { id: "brand",        name: "Brand",        desc: "Card subtitle",           type: "text",   filterable: false, showOnCard: true },
      { id: "price",        name: "Price",        desc: "₹ min / max",             type: "range",  filterable: true,  showOnCard: true },
      { id: "fuel",         name: "Fuel type",    desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"] },
      { id: "body",         name: "Body type",    desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: ["Hatchback", "Sedan", "SUV", "MUV"] },
      { id: "transmission", name: "Transmission", desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: ["Manual", "Automatic"] },
      { id: "url",          name: "Vehicle URL",  desc: "“View vehicle” button",   type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: "brand", price: "price", chip1: "fuel", chip2: "body", chip3: "transmission", link: "url" },
    linkLabel: "View vehicle",
  },
  courses: {
    id: "courses",
    label: "Courses & coaching",
    catalogName: "Kylo Courses",
    itemNoun: ["course", "courses"],
    fields: [
      { id: "image",     name: "Image",       desc: "Course banner",         type: "image",  filterable: false, showOnCard: true },
      { id: "name",      name: "Course name", desc: "Card title",            type: "text",   filterable: false, showOnCard: true },
      { id: "institute", name: "Institute",   desc: "Card subtitle",         type: "text",   filterable: false, showOnCard: true },
      { id: "price",     name: "Fee",         desc: "₹ min / max",           type: "range",  filterable: true,  showOnCard: true },
      { id: "mode",      name: "Mode",        desc: "Chip field",            type: "choice", filterable: true,  showOnCard: true, options: ["Online", "Offline", "Hybrid"] },
      { id: "level",     name: "Level",       desc: "Chip field",            type: "choice", filterable: true,  showOnCard: true, options: ["Beginner", "Intermediate", "Advanced"] },
      { id: "duration",  name: "Duration",    desc: "Chip field",            type: "text",   filterable: false, showOnCard: true },
      { id: "url",       name: "Course URL",  desc: "“View course” button",  type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: "institute", price: "price", chip1: "mode", chip2: "level", chip3: "duration", link: "url" },
    linkLabel: "View course",
  },
  travel: {
    id: "travel",
    label: "Travel packages",
    catalogName: "Kylo Trips",
    itemNoun: ["package", "packages"],
    fields: [
      { id: "image",       name: "Image",        desc: "Destination photo",       type: "image",  filterable: false, showOnCard: true },
      { id: "name",        name: "Package name", desc: "Card title",              type: "text",   filterable: false, showOnCard: true },
      { id: "operator",    name: "Operator",     desc: "Card subtitle",           type: "text",   filterable: false, showOnCard: true },
      { id: "price",       name: "Price",        desc: "₹ min / max per person",  type: "range",  filterable: true,  showOnCard: true },
      { id: "destination", name: "Destination",  desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: [] },
      { id: "type",        name: "Trip type",    desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: ["Family", "Honeymoon", "Adventure", "Group"] },
      { id: "duration",    name: "Duration",     desc: "Chip field, e.g. 5D/4N",  type: "text",   filterable: false, showOnCard: true },
      { id: "url",         name: "Package URL",  desc: "“View package” button",   type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: "operator", price: "price", chip1: "destination", chip2: "type", chip3: "duration", link: "url" },
    linkLabel: "View package",
  },
  services: {
    id: "services",
    label: "Services",
    catalogName: "Kylo Services",
    itemNoun: ["service", "services"],
    fields: [
      { id: "image",        name: "Image",        desc: "Service photo",     type: "image",  filterable: false, showOnCard: true },
      { id: "name",         name: "Service name", desc: "Card title",        type: "text",   filterable: false, showOnCard: true },
      { id: "price",        name: "Price",        desc: "₹ min / max",       type: "range",  filterable: true,  showOnCard: true },
      { id: "category",     name: "Category",     desc: "Chip field",        type: "choice", filterable: true,  showOnCard: true, options: [] },
      { id: "availability", name: "Availability", desc: "Chip field",        type: "choice", filterable: true,  showOnCard: true, options: ["Walk-in", "By appointment"] },
      { id: "duration",     name: "Duration",     desc: "Chip field",        type: "text",   filterable: false, showOnCard: true },
      { id: "url",          name: "Booking URL",  desc: "“Book now” button", type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: null, price: "price", chip1: "category", chip2: "availability", chip3: "duration", link: "url" },
    linkLabel: "Book now",
  },
  restaurant: {
    id: "restaurant",
    label: "Restaurant menu",
    catalogName: "Kylo Kitchen",
    itemNoun: ["dish", "dishes"],
    fields: [
      { id: "image",   name: "Image",       desc: "Dish photo",          type: "image",  filterable: false, showOnCard: true },
      { id: "name",    name: "Dish name",   desc: "Card title",          type: "text",   filterable: false, showOnCard: true },
      { id: "price",   name: "Price",       desc: "₹ min / max",         type: "range",  filterable: true,  showOnCard: true },
      { id: "cuisine", name: "Cuisine",     desc: "Chip field",          type: "choice", filterable: true,  showOnCard: true, options: [] },
      { id: "diet",    name: "Diet",        desc: "Chip field",          type: "choice", filterable: true,  showOnCard: true, options: ["Veg", "Non-veg", "Vegan"] },
      { id: "spice",   name: "Spice level", desc: "Chip field",          type: "choice", filterable: true,  showOnCard: true, options: ["Mild", "Medium", "Spicy"] },
      { id: "url",     name: "Order URL",   desc: "“Order now” button",  type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: null, price: "price", chip1: "cuisine", chip2: "diet", chip3: "spice", link: "url" },
    linkLabel: "Order now",
  },
  products: {
    id: "products",
    label: "Products",
    catalogName: "Kylo Store",
    itemNoun: ["product", "products"],
    fields: [
      { id: "image",        name: "Image",        desc: "Product photo",          type: "image",  filterable: false, showOnCard: true },
      { id: "name",         name: "Product name", desc: "Card title",             type: "text",   filterable: false, showOnCard: true },
      { id: "brand",        name: "Brand",        desc: "Card subtitle",          type: "text",   filterable: false, showOnCard: true },
      { id: "price",        name: "Price",        desc: "₹ min / max",            type: "range",  filterable: true,  showOnCard: true },
      { id: "category",     name: "Category",     desc: "Chip field",             type: "choice", filterable: true,  showOnCard: true, options: [] },
      { id: "availability", name: "Availability", desc: "Chip field",             type: "choice", filterable: true,  showOnCard: true, options: ["In stock", "Pre-order"] },
      { id: "url",          name: "Product URL",  desc: "“View product” button",  type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: "brand", price: "price", chip1: "category", chip2: "availability", chip3: null, link: "url" },
    linkLabel: "View product",
  },
  rentals: {
    id: "rentals",
    label: "Rentals",
    catalogName: "Kylo Rentals",
    itemNoun: ["property", "properties"],
    fields: [
      { id: "image",      name: "Image",          desc: "Property photo",          type: "image",  filterable: false, showOnCard: true },
      { id: "name",       name: "Property name",  desc: "Card title",              type: "text",   filterable: false, showOnCard: true },
      { id: "price",      name: "Rent",           desc: "₹ min / max per month",   type: "range",  filterable: true,  showOnCard: true },
      { id: "bhk",        name: "BHK",            desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: ["1 RK", "1 BHK", "2 BHK", "3 BHK", "4 BHK"] },
      { id: "locality",   name: "Locality",       desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: [] },
      { id: "furnishing", name: "Furnishing",     desc: "Chip field",              type: "choice", filterable: true,  showOnCard: true, options: ["Unfurnished", "Semi-furnished", "Fully furnished"] },
      { id: "available",  name: "Available from", desc: "Chip field",              type: "text",   filterable: false, showOnCard: true },
      { id: "url",        name: "Property URL",   desc: "“View property” button",  type: "link",   filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: null, price: "price", chip1: "bhk", chip2: "locality", chip3: "furnishing", link: "url" },
    linkLabel: "View property",
  },
  custom: {
    id: "custom",
    label: "Custom",
    catalogName: "My Catalog",
    itemNoun: ["item", "items"],
    fields: [
      { id: "image", name: "Image",     desc: "Item photo",     type: "image", filterable: false, showOnCard: true },
      { id: "name",  name: "Item name", desc: "Card title",     type: "text",  filterable: false, showOnCard: true },
      { id: "price", name: "Price",     desc: "min / max",      type: "range", filterable: true,  showOnCard: true },
      { id: "url",   name: "Item URL",  desc: "Card button",    type: "link",  filterable: false, showOnCard: true },
    ],
    items: [],
    cardSlots: { image: "image", title: "name", subtitle: null, price: "price", chip1: null, chip2: null, chip3: null, link: "url" },
    linkLabel: "View item",
  },
};

// One half of a range value with the field's unit applied. Purely numeric
// values get digit grouping + the symbol ("18500" → "₹18,500"); textual
// values ("78 lakhs") pass through untouched — mirrors the backend's
// format_range_half so widget, preview and table always agree.
const formatRangeHalf = (field, half) => {
  const s = String(half ?? "").trim();
  if (!s) return s;
  const sym = String(field.unit?.symbol || "").trim();
  const position = field.unit?.position || "prefix";
  // Value already carries the symbol ("₹2Cr") → owner formatted it.
  if (sym && s.toLowerCase().includes(sym.toLowerCase())) return s;
  const n = Number(s.replace(/,/g, ""));
  if (!Number.isFinite(n)) {
    // Semi-numeric ("6 cr", "95 Lakh Onwards") still gets a PREFIX symbol;
    // suffix units only fit pure numbers; "Price on request" stays as-is.
    if (sym && /^\d/.test(s) && position === "prefix") return `${sym}${s}`;
    return s;
  }
  const num = n.toLocaleString("en-IN");
  if (!sym) return num;
  return position === "suffix" ? `${num} ${sym}` : `${sym}${num}`;
};

// Display helper — one place that knows how each field type renders as text.
export const formatValue = (field, v) => {
  if (v == null || v === "") return "—";
  if (field.type === "range") {
    return `${formatRangeHalf(field, v.min)} – ${formatRangeHalf(field, v.max)}`.replace(/^ – | – $/, "");
  }
  if (field.type === "choice") return Array.isArray(v) ? v.join(", ") : String(v);
  return String(v);
};

// A workspace holds MANY catalogs — each is a template instance the user
// renamed and edited. `usedBy` is mock agent-attachment data for the chips.
let seq = 0;
export const makeCatalog = (name, templateId, usedBy = 0) => {
  const t = TEMPLATES[templateId];
  return {
    id: `cat_${templateId}_${seq++}`,
    name,
    templateId,
    usedBy,
    fields: t.fields.map((f) => ({ ...f })),
    items: t.items.map((i) => ({ ...i, values: { ...i.values } })),
    slots: { ...t.cardSlots },
  };
};

export const INITIAL_CATALOGS = [
  makeCatalog("Kylo Projects", "real_estate", 2),
  makeCatalog("Kylo Collection", "jewellery", 1),
];

// Options consumed by the "Suggest from catalog" skill card (UI preview).
// Later this comes from GET /catalogs/ — keep the shape identical.
export const CATALOG_SKILL_OPTIONS = INITIAL_CATALOGS.map((c) => ({
  id: c.id,
  name: c.name,
  itemCount: c.items.length,
  templateLabel: TEMPLATES[c.templateId].label,
  filterableFields: c.fields.filter((f) => f.filterable).map((f) => ({ id: f.id, name: f.name, type: f.type })),
}));
