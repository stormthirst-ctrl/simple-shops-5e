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

// Shop types. Each filter receives { type, sub, rarity, name, magic, brewed }.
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
    filter: e => (e.type === "consumable" && e.sub === "potion") || e.brewed,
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
    filter: e => (e.type === "consumable" && ["potion", "poison"].includes(e.sub)) || e.brewed ||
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

/* =====================================================================
 * SHOPKEEPER NAMES
 * One entry per ancestry. weight = how often it's picked when "Random" is chosen.
 * A shopkeeper is a random first name + a random surname (if the list has any).
 * ===================================================================== */
export const ANCESTRIES = {
  human: {
    label: "Human", weight: 50,
    first: ["Aldric", "Brenna", "Corwin", "Dagny", "Elsbeth", "Fenwick", "Garrow", "Hesta", "Ivo", "Jorunn",
      "Kellan", "Lisbet", "Marten", "Nessa", "Osric", "Petra", "Quill", "Rurik", "Sabine", "Tobin", "Ulla",
      "Vesna", "Wendel", "Yrsa", "Agnes", "Bertram", "Cressida", "Desmond", "Edda", "Florian", "Greta",
      "Hamish", "Imelda", "Jasper", "Katrin", "Leofric", "Maude", "Niall", "Odette", "Percival", "Rosalind",
      "Silas", "Tamsin", "Ulric", "Verity", "Walter", "Ysolde", "Bram", "Clemence", "Godric", "Mirela", "Tybalt"],
    last: ["Ashdown", "Blackwater", "Coldbrook", "Dunmere", "Fairweather", "Greystone", "Hallow", "Ironfoot",
      "Moorcroft", "Northwind", "Oakhart", "Redfern", "Saltmarsh", "Thorne", "Underwood", "Whitlock",
      "Barrowman", "Cobble", "Draycott", "Fennick", "Gilchrist", "Harrowgate", "Kettleby", "Lockwood",
      "Marlowe", "Netherby", "Pennywhistle", "Quarrel", "Rookwood", "Shawcross", "Tallow", "Vance", "Wexley", "Yarrow"]
  },
  dwarf: {
    label: "Dwarf", weight: 12,
    first: ["Agna", "Borin", "Dagra", "Durgan", "Ebba", "Falkrin", "Grenna", "Hadrik", "Ilsa", "Korgan",
      "Magda", "Norvik", "Orsa", "Brannoc", "Sigrun", "Thorvald", "Hallvard", "Svala", "Brunhild", "Gorm",
      "Helga", "Kazrik", "Thyra", "Dunmar"],
    last: ["Anvilheart", "Bronzebeard", "Coppervein", "Deepdelver", "Emberforge", "Flintfist", "Granitebrow",
      "Hammerfall", "Ironhide", "Mithrilmane", "Boulderback", "Rockseeker", "Stonebraid", "Thunderkeg", "Coalbrow"]
  },
  elf: {
    label: "Elf", weight: 10,
    first: ["Aelindra", "Caelith", "Elowen", "Faerith", "Ilyndra", "Liathe", "Myrrin", "Nimeth", "Siriveth",
      "Thessaly", "Vaelis", "Ysmera", "Aerowyn", "Calathir", "Elandor", "Galinor", "Isilmae", "Laerith",
      "Saelwyn", "Tamarael"],
    last: ["Amberleaf", "Dawnwhisper", "Eventide", "Moonfall", "Nightbloom", "Silverbough", "Starglade",
      "Sunshadow", "Thornwillow", "Windsong", "Mistwalker", "Riverlight"]
  },
  halfling: {
    label: "Halfling", weight: 10,
    first: ["Bessa", "Corliss", "Dimple", "Elric", "Fennel", "Hob", "Juniper", "Kip", "Lettice", "Mungo", "Nettle",
      "Olly", "Pip", "Posy", "Rollo", "Tansy", "Wilbur", "Bramble", "Clover", "Wren"],
    last: ["Applebrook", "Bramblewick", "Buttercrust", "Goodmeadow", "Hillbottle", "Kettlewhistle", "Longhollow",
      "Puddlefoot", "Quickfoot", "Teacosy", "Thistledown", "Burrowes", "Warmhearth"]
  },
  gnome: {
    label: "Gnome", weight: 8,
    first: ["Bimble", "Dabbin", "Fizzlewick", "Gubbin", "Jebbeth", "Lilibet", "Nim", "Ozzle", "Pockle",
      "Quibble", "Sprocket", "Tinka", "Wizzle", "Zibbet"],
    last: ["Cogsworth", "Fiddlegear", "Gizmotop", "Nibbleton", "Sparkspindle", "Tinkertop", "Whistlebolt",
      "Brasskettle", "Copperpot", "Springheel"]
  },
  halfOrc: {
    label: "Half-orc", weight: 6,
    first: ["Brakka", "Dorga", "Garth", "Grisha", "Hruk", "Kerra", "Morg", "Ruta", "Shagga", "Torva", "Ulga", "Varg", "Yeva", "Zhar"],
    last: ["Bonecrusher", "Broadtusk", "Ironjaw", "Redhand", "Skullsplitter", "Stoneback", "Grimtooth", "Ashfang"]
  },
  tiefling: {
    label: "Tiefling", weight: 4,
    first: ["Azkeli", "Belis", "Corvexa", "Draxis", "Ilvara", "Maelis", "Nyxara", "Seketh", "Vorrin",
      "Xanthe", "Zethra", "Mercy", "Patience", "Solace", "Temperance", "Vigil", "Wander", "Ember", "Penance"],
    last: []
  }
};

/* =====================================================================
 * SHOP NAMES
 * A pattern is picked (by weight), then its {tokens} are filled in:
 *   {surname} shopkeeper's surname (or first name if they have none)
 *   {first}   shopkeeper's first name
 *   {word}    a word for this shop type, from SHOP_WORDS
 *   {adj}     an adjective from SHOP_ADJECTIVES
 *   {noun} / {noun2}  two different nouns for this shop type, from SHOP_NOUNS
 * ===================================================================== */
export const SHOP_NAME_PATTERNS = [
  ["{surname}'s {word}", 3],
  ["The {adj} {noun}", 4],
  ["The {noun} & {noun2}", 2],
  ["{first}'s {word}", 1],
  ["The {adj} {noun} {word}", 1]
];

export const SHOP_WORDS = {
  general: ["Provisions", "Sundries", "Trading Post", "Goods", "Supply", "Emporium", "Mercantile"],
  inn: ["Rest", "Tavern", "Inn", "Taproom", "Alehouse", "Lodge"],
  potions: ["Phials", "Elixirs", "Potion Parlour", "Brews", "Draughts", "Tonics"],
  weapons: ["Armoury", "Arms", "Blades", "Weaponsmith", "Arsenal"],
  hire: ["Coaching House", "Hiring Hall", "Couriers", "Waystation"],
  blacksmith: ["Forge", "Smithy", "Steelworks", "Ironworks"],
  fletcher: ["Fletchery", "Bowyer", "Arrowsmith", "Archery"],
  alchemist: ["Apothecary", "Remedies", "Tinctures", "Laboratory"],
  scribe: ["Scriptorium", "Bindery", "Books", "Scrolls"],
  tailor: ["Threads", "Outfitters", "Tailoring", "Haberdashery"],
  jeweller: ["Gems", "Facets", "Goldwork", "Jewellers"],
  tools: ["Tinkery", "Workshop", "Gearworks", "Tool Shop"],
  magic: ["Curios Arcane", "Wonders", "Enchantments", "Arcanum"],
  anything: ["Curiosities", "Pawn & Trade", "Oddments", "Bric-a-Brac"]
};

export const SHOP_ADJECTIVES = ["Rusty", "Silver", "Gilded", "Golden", "Copper", "Laughing", "Sleeping", "Crooked",
  "Merry", "Black", "Red", "Wandering", "Weary", "Lucky", "Salty", "Broken", "Jolly", "Green", "Howling",
  "Drunken", "Wise", "Hungry", "Painted", "Iron", "Blue", "Twisted", "Hidden", "Old", "Brass", "Thirsty"];

export const SHOP_NOUNS = {
  _default: ["Lantern", "Barrel", "Key", "Scale", "Wagon", "Bell", "Crown", "Coin", "Raven", "Fox"],
  general: ["Barrel", "Lantern", "Scale", "Wagon", "Crate", "Bell", "Rope", "Satchel", "Candle", "Ledger", "Mule"],
  inn: ["Anchor", "Flagon", "Goose", "Stag", "Lantern", "Barrel", "Hound", "Crown", "Kettle", "Wyvern", "Boar",
    "Mermaid", "Fiddler", "Wheel", "Ox", "Tankard", "Griffin", "Hearth", "Cockerel", "Dragon", "Pig", "Owl"],
  potions: ["Phial", "Cauldron", "Mortar", "Toad", "Moon", "Mandrake", "Alembic", "Owl", "Serpent", "Flask", "Newt", "Willow"],
  weapons: ["Blade", "Anvil", "Shield", "Arrow", "Hammer", "Spear", "Axe", "Gauntlet", "Sword", "Helm", "Mace", "Bow"],
  blacksmith: ["Anvil", "Hammer", "Tongs", "Bellows", "Horseshoe", "Gauntlet", "Ingot", "Helm", "Furnace"],
  fletcher: ["Arrow", "Bow", "Quiver", "Feather", "Hawk", "Target", "Yew", "Bolt"],
  alchemist: ["Mortar", "Pestle", "Alembic", "Phial", "Salamander", "Toad", "Mandrake", "Retort", "Crucible"],
  scribe: ["Quill", "Inkwell", "Scroll", "Candle", "Owl", "Page", "Seal", "Lectern"],
  tailor: ["Needle", "Thimble", "Spindle", "Bolt", "Button", "Loom", "Cloak", "Ribbon"],
  jeweller: ["Ring", "Gem", "Crown", "Pearl", "Locket", "Diamond", "Chalice", "Magpie"],
  tools: ["Cog", "Spanner", "Hammer", "Gear", "Spring", "Lever", "Wheel", "Chisel"],
  magic: ["Star", "Moon", "Orb", "Wand", "Comet", "Eye", "Rune", "Familiar", "Mirror"],
  anything: ["Magpie", "Jackdaw", "Trinket", "Chest", "Key", "Lamp", "Bottle", "Box"],
  hire: ["Wheel", "Horse", "Road", "Wagon", "Milestone", "Horn", "Signpost"]
};
