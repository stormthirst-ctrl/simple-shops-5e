/**
 * Simple Shops 5e — configuration.
 * Edit this file to add shop types, change services, prices or random names.
 */

// Shop types shown in the dropdown, in this order.
export const MENU = ["inn", "potions", "weapons", "general"];
// Also list the other shop types under "More shop types" (false = hide them).
export const SHOW_MORE_TYPES = true;

// Item compendium(s) ticked the first time the generator is opened.
// dnd5e.items = 2014 (legacy) SRD equipment. 2024 users can tick their own; choices are remembered.
export const DEFAULT_PACKS = ["dnd5e.items"];

// Shop types. Each filter receives { type, sub, rarity, name, magic }.
// services: purchases that never add or remove items. Each entry is
//   [name, price, heading, chance]  — heading groups them in the journal;
//   chance (0–1, default 1) is how likely it is to appear on this shop's menu.
// magicPct (optional): overrides the dialog's magic item chance for this shop type.
export const SHOPS = {
  general: {
    label: "General Store",
    filter: e => !e.magic && (
      ["loot", "container", "tool"].includes(e.type) ||
      (e.type === "consumable" && ["food", "ammo", "trinket", ""].includes(e.sub)) ||
      (e.type === "equipment" && ["clothing", "trinket"].includes(e.sub))
    ) && !["gem", "art"].includes(e.sub),
    services: []
  },
  // Services only: nothing here ever goes into an inventory.
  inn: {
    label: "Tavern / Inn",
    servicesOnly: true,
    defaultCount: 18, // menu size suggested when you pick this type
    filter: () => false,
    services: [
      // Drinks — core (2014 PHB prices)
      ["Mug of ale", "4 cp", "Drinks"], ["Gallon of ale", "2 sp", "Drinks"],
      ["Pitcher of common wine", "2 sp", "Drinks"],
      // Drinks — specialties: a random selection appears at each inn
      ["Small beer", "2 cp", "Drinks", 0.5], ["Mug of cider", "3 cp", "Drinks", 0.6],
      ["Mug of dark stout", "6 cp", "Drinks", 0.5], ["Horn of mead", "5 cp", "Drinks", 0.5],
      ["Cup of mulled wine", "1 sp", "Drinks", 0.5], ["Cup of spiced rum", "2 sp", "Drinks", 0.4],
      ["Dwarven firebrandy (a dram)", "5 sp", "Drinks", 0.3], ["Glass of fortified wine", "4 sp", "Drinks", 0.3],
      ["Glass of fine brandy", "1 gp", "Drinks", 0.3], ["Bottle of fine wine", "10 gp", "Drinks", 0.4],
      ["Glass of rare elven wine", "3 gp", "Drinks", 0.15], ["Hot tea or cocoa", "1 cp", "Drinks", 0.5],
      // Food (2014 PHB prices)
      ["Bowl of stew and bread", "1 sp", "Food"], ["Hunk of cheese", "1 sp", "Food", 0.6],
      ["Chunk of roast meat", "3 sp", "Food", 0.7],
      ["Meals for a day — Poor", "6 cp", "Food"], ["Meals for a day — Modest", "3 sp", "Food"],
      ["Meals for a day — Comfortable", "5 sp", "Food"], ["Meals for a day — Wealthy", "8 sp", "Food", 0.6],
      ["Banquet (per person)", "10 gp", "Food", 0.3],
      // Lodging (2014 PHB prices)
      ["Night's stay — Squalid (common room floor)", "7 cp", "Lodging", 0.6],
      ["Night's stay — Poor (shared room)", "1 sp", "Lodging"],
      ["Night's stay — Modest (private room)", "5 sp", "Lodging"],
      ["Night's stay — Comfortable", "8 sp", "Lodging"],
      ["Night's stay — Wealthy", "2 gp", "Lodging", 0.4],
      ["Hot bath", "3 cp", "Lodging", 0.6], ["Stabling (per night)", "5 sp", "Lodging", 0.8]
    ]
  },
  weapons: {
    label: "Weapons",
    filter: e => e.type === "weapon" || (e.type === "consumable" && e.sub === "ammo"),
    services: []
  },
  potions: {
    label: "Potion Shop",
    filter: e => e.type === "consumable" && e.sub === "potion",
    magicPct: 90, // potions are mostly magic items; still respects Allow magic & Highest rarity
    services: []
  },
  hire: {
    label: "Hire & Transport Office",
    servicesOnly: true,
    filter: () => false,
    services: [
      ["Coach cab, within the city", "1 cp"], ["Coach cab, between towns (per mile)", "3 cp"],
      ["Messenger (per mile)", "2 cp"], ["Ship's passage (per mile)", "1 sp"],
      ["Hireling, untrained (per day)", "2 sp"], ["Hireling, skilled (per day)", "2 gp"]
    ]
  },
  blacksmith: {
    label: "Blacksmith / Armourer",
    filter: e => (e.type === "weapon" && /M$/.test(e.sub)) ||
                 (e.type === "equipment" && ["light", "medium", "heavy", "shield"].includes(e.sub)),
    services: []
  },
  fletcher: {
    label: "Bowyer / Fletcher",
    filter: e => (e.type === "weapon" && /R$/.test(e.sub)) || (e.type === "consumable" && e.sub === "ammo"),
    services: []
  },
  alchemist: {
    label: "Alchemist / Apothecary",
    filter: e => (e.type === "consumable" && ["potion", "poison"].includes(e.sub)) ||
                 /acid|alchemist|antitoxin|healer|herbalism|holy water|oil|perfume|poisoner/i.test(e.name),
    services: []
  },
  scribe: {
    label: "Scribe / Bookseller",
    filter: e => (e.type === "consumable" && e.sub === "scroll") ||
                 /book|ink|paper|parchment|map|calligrapher|sealing wax|spellbook/i.test(e.name),
    services: []
  },
  tailor: {
    label: "Tailor / Outfitter",
    filter: e => (e.type === "equipment" && e.sub === "clothing") ||
                 /clothes|robe|cloak|boots|gloves|weaver|leatherworker|backpack|pouch/i.test(e.name),
    services: []
  },
  jeweller: {
    label: "Jeweller",
    filter: e => (e.type === "equipment" && ["ring", "trinket"].includes(e.sub) && e.magic) ||
                 (e.type === "loot" && ["gem", "art"].includes(e.sub)) ||
                 /jewel|amulet|necklace|ring|brooch|circlet|crown/i.test(e.name),
    services: []
  },
  tools: { label: "Tinker / Tool Merchant", filter: e => e.type === "tool", services: [] },
  magic: { label: "Magic Emporium", filter: e => e.magic, services: [] },
  anything: { label: "Pawn Shop / Curiosities (anything)", filter: () => true, services: [] }
};

export const RARITIES = ["common", "uncommon", "rare", "veryRare", "legendary", "artifact"];
export const RARITY_LABEL = { common: "Common", uncommon: "Uncommon", rare: "Rare", veryRare: "Very Rare", legendary: "Legendary", artifact: "Artifact" };
export const RARITY_WEIGHT = { common: 50, uncommon: 30, rare: 12, veryRare: 5, legendary: 2, artifact: 0.5 };
// Fallback prices (gp) for magic items with no compendium price (2014 DMG-ish ranges).
export const RARITY_PRICE = { common: 100, uncommon: 400, rare: 4000, veryRare: 40000, legendary: 200000, artifact: 1000000 };

export const PHYSICAL_TYPES = ["weapon", "equipment", "consumable", "tool", "loot", "container"];
export const CP = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };

export const FIRST = ["Aldric", "Brenna", "Corwin", "Dagny", "Elsbeth", "Fenwick", "Garrow", "Hesta", "Ivo", "Jorunn",
  "Kellan", "Lisbet", "Marten", "Nessa", "Osric", "Petra", "Quill", "Rurik", "Sabine", "Tobin", "Ulla", "Varis", "Wendel", "Yrsa"];
export const LAST = ["Ashdown", "Blackwater", "Coldbrook", "Dunmere", "Fairweather", "Greystone", "Hallow", "Ironfoot",
  "Moorcroft", "Northwind", "Oakhart", "Redfern", "Saltmarsh", "Thorne", "Underbough", "Whitlock"];
export const SHOP_WORDS = {
  general: ["Provisions", "Sundries", "Trading Post", "Goods"], inn: ["Rest", "Tankard", "Hearth", "Lantern"],
  potions: ["Phials", "Elixirs", "Potion Parlour", "Bubbling Cauldron"],
  weapons: ["Armoury", "Blades & Bows", "Arms", "Edge & Point"],
  hire: ["Coaching House", "Hiring Hall", "Couriers"], blacksmith: ["Forge", "Anvil", "Smithy", "Steelworks"],
  fletcher: ["Fletchery", "Bow & Quiver", "Arrowsmith"], alchemist: ["Apothecary", "Remedies", "Tinctures", "Still"],
  scribe: ["Quill & Ink", "Scriptorium", "Bindery"], tailor: ["Threads", "Outfitters", "Needle & Bolt"],
  jeweller: ["Gems", "Facets", "Goldwork"], tools: ["Tinkery", "Workshop", "Gearworks"],
  magic: ["Curios Arcane", "Wonders", "Enchantments"], anything: ["Curiosities", "Pawn & Trade", "Oddments"]
};

