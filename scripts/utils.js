import { CP, SHOPS, RARITIES, RARITY_PRICE, PHYSICAL_TYPES, ANCESTRIES, SHOP_NAME_PATTERNS, SHOP_WORDS, SHOP_ADJECTIVES, SHOP_NOUNS } from "./config.js";

export const MODULE_ID = "simple-shops-5e";
export const SOCKET = `module.${MODULE_ID}`;
export const ORDER = ["cp", "sp", "ep", "gp", "pp"];

export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const rint = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const shuffle = arr => arr.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
export const weightedPick = (items, w) => {
  const total = items.reduce((t, i) => t + w(i), 0);
  let roll = Math.random() * total;
  for (const i of items) { roll -= w(i); if (roll <= 0) return i; }
  return items[items.length - 1];
};

/** Format a copper amount as "1 gp 2 sp 3 cp". */
export const fmt = cp => {
  cp = Math.max(0, Math.round(cp));
  const g = Math.floor(cp / 100), s = Math.floor((cp % 100) / 10), c = cp % 10;
  return [g && `${g.toLocaleString()} gp`, s && `${s} sp`, c && `${c} cp`].filter(Boolean).join(" ") || "0 cp";
};

/** Parse "1 gp 5 sp" into copper. */
export const parsePrice = str => {
  let cp = 0;
  for (const m of String(str).matchAll(/(\d+(?:\.\d+)?)\s*(pp|gp|ep|sp|cp)/gi)) cp += Number(m[1]) * CP[m[2].toLowerCase()];
  return Math.round(cp);
};

export const purseCp = cur => ORDER.reduce((t, d) => t + (Number(cur?.[d]) || 0) * CP[d], 0);
export const purseText = cur => ORDER.slice().reverse().filter(d => cur?.[d]).map(d => `${cur[d]} ${d}`).join(", ") || "empty purse";

/**
 * Pay `cost` (cp) from a dnd5e currency object. Spends small coins first, breaks a
 * larger coin when needed and gives change in gp/sp/cp. Returns the new purse or null.
 */
export const pay = (currency, cost) => {
  const cur = Object.fromEntries(ORDER.map(d => [d, Number(currency?.[d]) || 0]));
  if (purseCp(cur) < cost) return null;
  let owed = cost;
  for (const d of ORDER) {
    const use = Math.min(cur[d], Math.floor(owed / CP[d]));
    cur[d] -= use; owed -= use * CP[d];
  }
  while (owed > 0) {
    const big = ORDER.find(d => cur[d] > 0 && CP[d] >= owed);
    if (big) {
      cur[big]--;
      let change = CP[big] - owed; owed = 0;
      for (const d of ["gp", "sp", "cp"]) {
        if (CP[d] >= CP[big]) continue;
        const n = Math.floor(change / CP[d]); cur[d] += n; change -= n * CP[d];
      }
    } else {
      const d = ORDER.slice().reverse().find(d => cur[d] > 0);
      if (!d) return null;
      cur[d]--; owed -= CP[d];
    }
  }
  return cur;
};

export const getShop = journal => journal?.getFlag?.(MODULE_ID, "shop") ?? null;
export const isShop = journal => journal?.documentName === "JournalEntry" && !!getShop(journal);

/** The DOM element of a DialogV2 (handles v12/v13 render-callback shapes). */
export const rootEl = dialog => {
  const root = dialog?.element ?? dialog;
  return root instanceof HTMLElement ? root : root?.[0];
};

/* ---------------- names ---------------- */

/**
 * A random shopkeeper.
 * @param {string} [ancestry]  A key of ANCESTRIES, or "" / "random".
 * @returns {{first: string, last: string, name: string, ancestry: string}}
 */
export function randomKeeper(ancestry = "") {
  const keys = Object.keys(ANCESTRIES);
  const key = ANCESTRIES[ancestry] ? ancestry : weightedPick(keys, k => ANCESTRIES[k].weight ?? 1);
  const a = ANCESTRIES[key];
  const first = pick(a.first);
  const last = a.last?.length ? pick(a.last) : "";
  return { first, last, name: [first, last].filter(Boolean).join(" "), ancestry: key };
}

/** A random shop name for a shop type and keeper. */
export function randomShopName(type, keeper) {
  const words = SHOP_WORDS[type] ?? ["Shop"];
  const nouns = SHOP_NOUNS[type]?.length ? SHOP_NOUNS[type] : SHOP_NOUNS._default;
  const noun = pick(nouns);
  const noun2 = pick(nouns.filter(n => n !== noun).length ? nouns.filter(n => n !== noun) : nouns);
  const first = keeper?.first || "Someone";
  const surname = keeper?.last || first;
  const [pattern] = weightedPick(SHOP_NAME_PATTERNS, p => p[1]);
  return pattern
    .replace("{surname}", surname).replace("{first}", first)
    .replace("{word}", pick(words)).replace("{adj}", pick(SHOP_ADJECTIVES))
    .replace("{noun2}", noun2).replace("{noun}", noun);
}

/* ---------------- selling ---------------- */

/** What a shop buys from players: "none", "matching" (items like those it sells) or "anything". */
export const BUY_POLICIES = {
  none: "Not buying",
  matching: "Items like those it sells",
  anything: "Anything of value"
};

/** Default buy policy for a shop type. */
export const defaultBuyPolicy = type => {
  const def = SHOPS[type];
  if (!def || def.servicesOnly) return "none";
  return def.buys ?? (type === "anything" ? "anything" : "matching");
};

/** An item's rarity. dnd5e 6.x saves a list called "rarities"; older items have a single "rarity". */
export const rarityOf = item => item.system?.rarity || [...(item.system?.rarities ?? [])][0] || "";

/** The shop-type filter description of an item (or item data, or a compendium index entry). */
export const itemEntry = item => {
  const rarity = rarityOf(item);
  return {
    type: item.type, sub: item.system?.type?.value ?? "", rarity, name: item.name, magic: RARITIES.includes(rarity),
    brewed: !!item.flags?.["simple-alchemy-5e"]?.recipe // made by, or for, the Simple Alchemy module
  };
};

/** Value of one unit of an item in copper (magic items without a price use their rarity). */
export const itemValueCp = item => {
  const e = itemEntry(item);
  let cp = (Number(item.system?.price?.value) || 0) * (CP[item.system?.price?.denomination] ?? 100);
  if (!cp && e.magic) cp = (RARITY_PRICE[e.rarity] ?? 0) * 100;
  return Math.round(cp);
};

/**
 * Will this shop buy this item? Returns the offer per unit in copper, or a reason string.
 * @returns {{offer: number}|{reason: string}}
 */
export function sellOffer(shop, item) {
  const policy = shop.buys ?? "none";
  if (policy === "none") return { reason: "This shop isn't buying." };
  if (!PHYSICAL_TYPES.includes(item.type)) return { reason: "Not something you can sell." };
  if (item.type === "container" && item.contents?.size) return { reason: "Empty it first." };
  const e = itemEntry(item);
  if (policy === "matching") {
    const type = shop.settings?.shop ?? Object.keys(SHOPS).find(k => SHOPS[k].label === shop.label);
    const def = SHOPS[type];
    if (!def || !def.filter(e)) return { reason: "They don't deal in that." };
    if (e.magic && shop.settings?.allowMagic === false) return { reason: "They don't deal in magic items." };
  }
  const offer = Math.floor(itemValueCp(item) * (Number(shop.buyPct ?? 50) / 100));
  if (offer < 1) return { reason: "Worthless to them." };
  return { offer };
}

/** Add copper to a dnd5e currency object as gp/sp/cp. */
export const receive = (currency, cp) => {
  const cur = Object.fromEntries(ORDER.map(d => [d, Number(currency?.[d]) || 0]));
  cur.gp += Math.floor(cp / 100);
  cur.sp += Math.floor((cp % 100) / 10);
  cur.cp += cp % 10;
  return cur;
};

/** Build the journal page HTML for a shop. Kept deliberately simple. */
export function renderShop(shop) {
  const e = esc;
  const buy = (kind, i) => shop.open
    ? `<a class="ss-buy" data-kind="${kind}" data-index="${i}"><i class="fa-solid fa-coins"></i> Buy</a>` : "";
  const stock = shop.stock.map((s, i) => ({ s, i }));
  const inStock = stock.filter(({ s }) => s.qty > 0);
  // GM-only − / + stock buttons (hidden from players by the module's CSS).
  const adj = i => `<span class="ss-gm-only"><a class="ss-adj" data-index="${i}" data-delta="-1" title="One fewer (Shift: 10)"><i class="fa-solid fa-minus"></i></a>`
    + `<a class="ss-adj" data-index="${i}" data-delta="1" title="One more (Shift: 10)"><i class="fa-solid fa-plus"></i></a></span>`;

  const who = shop.keeperAncestry && ANCESTRIES[shop.keeperAncestry]
    ? `${e(shop.keeper)} (${e(ANCESTRIES[shop.keeperAncestry].label.toLowerCase())})` : e(shop.keeper);
  let html = shop.portrait ? `<p><img class="ss-portrait" src="${e(shop.portrait)}" alt="${e(shop.keeper)}"></p>\n` : "";
  html += `<h2>${e(shop.name)}</h2>\n<p><em>${e(shop.label)}, kept by ${who}</em></p>\n`;
  const buying = (shop.buys ?? "none") !== "none";
  if (!shop.open) html += `<p><strong>Closed.</strong></p>\n`;
  else {
    html += `<p><a class="ss-browse"><i class="fa-solid fa-basket-shopping"></i> Browse &amp; buy</a>`;
    if (buying) html += ` &nbsp; <a class="ss-sell"><i class="fa-solid fa-hand-holding-dollar"></i> Sell items</a>`;
    html += `</p>\n`;
    html += buying
      ? `<p><em>${shop.buys === "anything" ? "Buys almost anything of value" : "Buys goods like those it sells"}, paying ${Number(shop.buyPct ?? 50)}% of their value.</em></p>\n`
      : `<p><em>Not buying from customers.</em></p>\n`;
  }

  if (stock.length) html += `<div class="${inStock.length ? "" : "ss-gm-only-block"}"><h3>Goods</h3>\n<table>\n<thead><tr><th>Item</th><th>Rarity</th><th>In stock</th><th>Price (each)</th><th></th></tr></thead>\n<tbody>\n${
    stock.map(({ s, i }) => `<tr${s.qty > 0 ? "" : ` class="ss-soldout"`}><td>${s.uuid ? `@UUID[${s.uuid}]{${e(s.name)}}` : e(s.name)}</td><td>${e(s.rarity)}</td><td>${s.qty > 0 ? s.qty : "Sold out"} ${adj(i)}</td><td>${fmt(s.price)}</td><td>${s.qty > 0 ? buy("good", i) : ""}</td></tr>`).join("\n")
  }\n</tbody>\n</table></div>\n`;
  if (!inStock.length && !shop.services.length) html += `<p>The shelves are bare.</p>\n`;

  const cats = [...new Set(shop.services.map(s => s.cat || "Services"))];
  for (const cat of cats) {
    const rows = shop.services.map((s, i) => ({ s, i })).filter(({ s }) => (s.cat || "Services") === cat);
    html += `<h3>${e(cat)}</h3>\n<table>\n<thead><tr><th>${cat === "Services" ? "Service" : "On offer"}</th><th>Price</th><th></th></tr></thead>\n<tbody>\n${
      rows.map(({ s, i }) => `<tr><td>${e(s.name)}</td><td>${fmt(s.price)}</td><td>${buy("service", i)}</td></tr>`).join("\n")
    }\n</tbody>\n</table>\n`;
  }
  return html;
}

/** Rewrite a shop journal's page from its stored data. */
export async function refreshShopPage(journal) {
  const shop = getShop(journal);
  const page = journal?.pages.contents[0];
  if (!shop || !page) return;
  const html = renderShop(shop);
  if (page.text?.content !== html) await page.update({ "text.content": html });
}

/**
 * Click handler for the − / + buttons beside quantity boxes.
 * Shift-click steps by 10. Respects the box's min and max.
 */
export function onStepClick(event) {
  const btn = event.target.closest?.(".ss-step");
  if (!btn) return;
  event.preventDefault();
  event.stopPropagation();
  const input = btn.parentElement?.querySelector("input[type=number]");
  if (!input) return;
  const step = Number(btn.dataset.step) * (event.shiftKey ? 10 : 1);
  let v = (Math.floor(Number(input.value)) || 0) + step;
  if (input.min !== "") v = Math.max(Number(input.min), v);
  if (input.max !== "") v = Math.min(Number(input.max), v);
  input.value = v;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
