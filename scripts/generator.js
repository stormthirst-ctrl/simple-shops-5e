import {
  MENU, SHOW_MORE_TYPES, DEFAULT_PACKS, SHOPS, RARITIES, RARITY_LABEL, RARITY_WEIGHT, RARITY_PRICE,
  PHYSICAL_TYPES, CP, ANCESTRIES
} from "./config.js";
import { portraitField, wirePortraitField, randomPortrait, createPortraitFolders } from "./portraits.js";
import { MODULE_ID, esc, pick, rint, shuffle, weightedPick, parsePrice, getShop, isShop, rootEl, renderShop, BUY_POLICIES, defaultBuyPolicy, randomKeeper, randomShopName } from "./utils.js";

/**
 * Open the Shop Generator (GM only). Creates a new shop journal or restocks an existing one.
 * @returns {Promise<JournalEntry|undefined>}
 */
export async function openGenerator() {
  if (!game.user.isGM) return ui.notifications.warn("Only the GM can generate shops.");

  // Last-used settings are remembered per GM user.
  const last = game.user.getFlag(MODULE_ID, "generatorLast") ?? {};
  const val = (k, d) => last[k] ?? d;
  const chk = (k, d) => (last[k] ?? d) ? "checked" : "";

  // Item sources: world items (all, or one sidebar folder) + every Item compendium.
  const sources = [{ id: "world", label: "World items (whole Items sidebar)" }];
  for (const f of game.folders.filter(f => f.type === "Item").sort((a, b) => a.name.localeCompare(b.name)))
    sources.push({ id: `folder:${f.id}`, label: `Items folder: ${f.name}` });
  for (const p of game.packs.filter(p => p.documentName === "Item"))
    sources.push({ id: `pack:${p.collection}`, label: `${p.title}`, note: p.collection });
  const ticked = last.sources ?? DEFAULT_PACKS.map(p => `pack:${p}`);
  const sourceBoxes = sources.map(s =>
    `<label style="display:block"><input type="checkbox" name="source" value="${esc(s.id)}" ${ticked.includes(s.id) ? "checked" : ""}> ${esc(s.label)}${s.note ? ` <small>(${esc(s.note)})</small>` : ""}</label>`
  ).join("");

  const opt = k => `<option value="${k}" ${val("shop", MENU[0]) === k ? "selected" : ""}>${SHOPS[k].label}</option>`;
  const more = Object.keys(SHOPS).filter(k => !MENU.includes(k));
  const shopOptions = MENU.filter(k => SHOPS[k]).map(opt).join("") +
    (SHOW_MORE_TYPES && more.length ? `<optgroup label="More shop types">${more.map(opt).join("")}</optgroup>` : "");
  const rarityOptions = RARITIES.map(r => `<option value="${r}" ${val("maxRarity", "uncommon") === r ? "selected" : ""}>${RARITY_LABEL[r]}</option>`).join("");

  // Existing shops that can be regenerated.
  const existingShops = game.journal.filter(j => isShop(j)).sort((a, b) => a.name.localeCompare(b.name));
  const existingOptions = `<option value="">New shop</option>` +
    existingShops.map(j => `<option value="${j.id}">Regenerate: ${esc(j.name)}</option>`).join("");

  const firstType = val("shop", MENU[0]);
  const buyOptions = Object.entries(BUY_POLICIES)
    .map(([k, v]) => `<option value="${k}" ${defaultBuyPolicy(firstType) === k ? "selected" : ""}>${v}</option>`).join("");

  const ancestryOptions = `<option value="">Random</option>` +
    Object.entries(ANCESTRIES).map(([k, a]) => `<option value="${k}">${esc(a.label)}</option>`).join("");

  const content = `
    <div style="max-height:65vh;overflow-y:auto;padding-right:6px">
    <div class="form-group"><label><strong>Shop</strong></label><select name="existing">${existingOptions}</select></div>
    <div class="form-group keep-opt" style="display:none"><label>Keep current stock (only change settings)</label><input type="checkbox" name="keepStock"></div>
    <div class="form-group"><label><strong>Shop type</strong></label><select name="shop">${shopOptions}</select></div>
    <div class="form-group"><label class="count-label"><strong>Number of things offered</strong></label><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="count" value="${val("count", 12)}" min="0" max="100"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></div>
    <div class="form-group"><label>Shop name</label><input type="text" name="name" placeholder="Leave blank for random"></div>
    <div class="form-group"><label>Shopkeeper</label><input type="text" name="keeper" placeholder="Leave blank for random"></div>
    <div class="form-group"><label>Shopkeeper ancestry</label><select name="ancestry">${ancestryOptions}</select></div>
    ${portraitField()}
    <p class="hint ss-hint"><a class="ss-make-folders"><i class="fa-solid fa-folder-tree"></i> Create portrait folders</a> (one per ancestry and shop type) to fill with your own images.</p>
    <div class="form-group"><label>Price markup (%)</label><input type="number" name="markup" value="${Math.round(val("markup", 1) * 100)}" min="1" max="1000"></div>
    <div class="form-group"><label>Open for business</label><input type="checkbox" name="open" ${chk("open", true)}></div>
    <div class="form-group"><label>Players can buy without a GM online</label><input type="checkbox" name="noGM" ${chk("noGM", false)}></div>
    <p class="hint ss-hint">Gives players Owner permission on the shop journal, so they could also edit it.</p>
    <div class="form-group"><label>Buys from players</label><select name="buys">${buyOptions}</select></div>
    <div class="form-group"><label>Pays (% of value)</label><input type="number" name="buyPct" value="${val("buyPct", 50)}" min="1" max="200"></div>
    <div class="form-group item-opt"><label>Allow magic items</label><input type="checkbox" name="allowMagic" ${chk("allowMagic", true)}></div>
    <div class="form-group item-opt"><label>Magic item chance (%)</label><input type="number" name="magicPct" value="${val("magicPct", 10)}" min="0" max="100"></div>
    <div class="form-group item-opt"><label>Highest rarity</label><select name="maxRarity">${rarityOptions}</select></div>
    <div class="form-group item-opt"><label>Include unpriced items</label><input type="checkbox" name="unpriced" ${chk("unpriced", false)}></div>
    <div class="form-group"><label>Include standard services</label><input type="checkbox" name="stdServices" ${chk("stdServices", true)}></div>
    <div class="form-group stacked"><label>Extra services (one per line: Name | price | heading)</label>
      <textarea name="custom" rows="2" placeholder="Glass of rotgut | 2 cp | Drinks&#10;Sharpen a blade | 1 sp"></textarea></div>
    <fieldset class="item-opt"><legend>Item sources (tick as many as you like)</legend><div style="max-height:120px;overflow-y:auto">${sourceBoxes}</div></fieldset>
    </div>`;

  const opts = await foundry.applications.api.DialogV2.wait({
    window: { title: "Shop Generator" },
    position: { width: 480 },
    content,
    rejectClose: false,
    render: (event, dialog) => {
      try {
        const el = rootEl(dialog);
        wirePortraitField(el);
        el.querySelector(".ss-make-folders")?.addEventListener("click", ev => { ev.preventDefault(); createPortraitFolders(); });
        const f = el.querySelector('select[name="shop"]').form.elements;
        const countLabel = el.querySelector(".count-label strong");

        // Services-only shops (Inn): relabel the count and hide item settings.
        const syncType = () => {
          const svc = SHOPS[f.shop.value]?.servicesOnly;
          countLabel.textContent = svc ? "Number of things on the menu" : "Number of items on the shelves";
          el.querySelectorAll(".item-opt").forEach(r => r.style.display = svc ? "none" : "");
        };
        f.shop.addEventListener("change", () => {
          if (!f.count.dataset.touched) f.count.value = SHOPS[f.shop.value]?.defaultCount ?? 12;
          if (!f.buys.dataset.touched) f.buys.value = defaultBuyPolicy(f.shop.value);
          syncType();
        });
        f.count.addEventListener("input", () => f.count.dataset.touched = "1");
        f.buys.addEventListener("change", () => f.buys.dataset.touched = "1");

        // Picking an existing shop pre-fills the form with its settings.
        f.existing.addEventListener("change", () => {
          const j = game.journal.get(f.existing.value);
          const s = getShop(j);
          el.querySelector(".keep-opt").style.display = s ? "" : "none";
          if (!s) { f.name.value = ""; f.keeper.value = ""; f.keepStock.checked = false; return; }
          const set = s.settings ?? {};
          const type = set.shop ?? Object.keys(SHOPS).find(k => SHOPS[k].label === s.label);
          if (type) f.shop.value = type;
          f.name.value = j.name;
          f.keeper.value = s.keeper ?? "";
          f.ancestry.value = s.keeperAncestry ?? "";
          f.portrait.value = s.portrait ?? "";
          f.noPortrait.checked = !!s.noPortrait;
          f.count.value = set.count ?? (s.stock.length || s.services.length || 12);
          f.count.dataset.touched = "1";
          if (set.markup) f.markup.value = Math.round(set.markup * 100);
          f.open.checked = s.open ?? true;
          if ("noGM" in set) f.noGM.checked = set.noGM;
          f.buys.value = s.buys ?? "none";
          f.buys.dataset.touched = "1";
          f.buyPct.value = s.buyPct ?? 50;
          for (const k of ["allowMagic", "unpriced", "stdServices"]) if (k in set) f[k].checked = set[k];
          for (const k of ["magicPct", "maxRarity", "custom"]) if (k in set) f[k].value = set[k];
          if (set.sources) el.querySelectorAll('input[name="source"]').forEach(b => b.checked = set.sources.includes(b.value));
          syncType();
        });
        syncType();
      } catch (err) { console.warn("Shop Generator | dialog helpers unavailable", err); }
    },
    buttons: [{
      action: "go", label: "Generate", default: true,
      callback: (event, button) => {
        const f = button.form.elements;
        return {
          existing: f.existing.value,
          shop: f.shop.value, name: f.name.value.trim(), keeper: f.keeper.value.trim(), ancestry: f.ancestry.value,
          portrait: f.portrait.value.trim(), noPortrait: f.noPortrait.checked,
          count: Math.max(0, Number(f.count.value) || 0),
          allowMagic: f.allowMagic.checked, magicPct: Number(f.magicPct.value) || 0,
          maxRarity: f.maxRarity.value, markup: (Number(f.markup.value) || 100) / 100,
          unpriced: f.unpriced.checked, stdServices: f.stdServices.checked, custom: f.custom.value,
          open: f.open.checked, noGM: f.noGM.checked,
          keepStock: f.keepStock.checked, buys: f.buys.value, buyPct: Math.max(1, Number(f.buyPct.value) || 50),
          sources: [...button.form.querySelectorAll('input[name="source"]:checked')].map(i => i.value)
        };
      }
    }, { action: "cancel", label: "Cancel" }]
  });
  if (!opts || opts === "cancel") return;
  const { existing: _e, name: _n, keeper: _k, ancestry: _a, portrait: _p, noPortrait: _np, custom: _c, keepStock: _s, buys: _b, ...remember } = opts;
  await game.user.setFlag(MODULE_ID, "generatorLast", remember);
  const { existing: _x, name: _y, keeper: _z, ancestry: _v, portrait: _q, noPortrait: _nq, keepStock: _w, ...settings } = opts; // saved with the shop for regenerating
  // "Keep current stock": reuse the existing goods and services, only apply the new settings.
  const kept = opts.keepStock && opts.existing ? getShop(game.journal.get(opts.existing)) : null;

  /* ---------------- gather candidates ---------------- */
  const shopDef = SHOPS[opts.shop];
  const maxRarityIdx = RARITIES.indexOf(opts.maxRarity);
  const seen = new Set();
  const mundane = [], magic = [];

  // Returns lightweight entries { name, type, system, uuid } for one source.
  const readSource = async id => {
    if (id === "world") return game.items.contents.map(i => ({ name: i.name, type: i.type, system: i.system, uuid: i.uuid }));
    if (id.startsWith("folder:")) {
      const folder = game.folders.get(id.slice(7));
      if (!folder) return [];
      const folders = [folder, ...folder.getSubfolders(true)];
      return folders.flatMap(f => f.contents).map(i => ({ name: i.name, type: i.type, system: i.system, uuid: i.uuid }));
    }
    const pack = game.packs.get(id.slice(5));
    if (!pack) return [];
    const index = await pack.getIndex({ fields: ["system.rarity", "system.price", "system.type"] });
    return index.map(i => ({ name: i.name, type: i.type, system: i.system, uuid: i.uuid ?? `Compendium.${pack.collection}.Item.${i._id}` }));
  };

  const itemCount = (shopDef.servicesOnly || kept) ? 0 : opts.count;
  if (itemCount > 0) {
    if (!opts.sources.length) return ui.notifications.warn("Pick at least one item source (or set Number of items to 0).");
    for (const id of opts.sources) {
      for (const i of await readSource(id)) {
        if (!PHYSICAL_TYPES.includes(i.type)) continue;
        const key = i.name.toLowerCase();
        if (seen.has(key)) continue; // same-named items: first ticked source wins
        const rarity = i.system?.rarity || "";
        const isMagic = RARITIES.includes(rarity);
        if (isMagic && !opts.allowMagic) continue;
        const e = { type: i.type, sub: i.system?.type?.value ?? "", rarity, name: i.name, magic: isMagic };
        if (["natural", "siege", "vehicle"].includes(e.sub)) continue;
        if (!shopDef.filter(e)) continue;
        if (isMagic && RARITIES.indexOf(rarity) > maxRarityIdx) continue;
        let cp = (Number(i.system?.price?.value) || 0) * (CP[i.system?.price?.denomination] ?? 100);
        if (!cp && (isMagic || opts.unpriced)) cp = isMagic ? RARITY_PRICE[rarity] * 100 : 100;
        if (!cp) continue;
        seen.add(key);
        (isMagic ? magic : mundane).push({ ...e, cp, uuid: i.uuid });
      }
    }
    if (opts.shop === "magic" && !opts.allowMagic) ui.notifications.warn("Magic Emporium with magic items turned off: services only.");
    if (opts.shop === "potions" && !opts.allowMagic) ui.notifications.warn("Magic items are off, so the Potion Shop can only stock non-magical potions (very few exist).");
  }

  /* ---------------- roll stock ---------------- */
  const stock = new Map();
  const target = Math.min(itemCount, mundane.length + magic.length);
  let guard = 0;
  while (stock.size < target && guard++ < target * 50) {
    const wantMagic = magic.length && (!mundane.length || Math.random() * 100 < (shopDef.magicPct ?? opts.magicPct));
    const item = wantMagic ? weightedPick(magic, m => RARITY_WEIGHT[m.rarity] ?? 1) : pick(mundane);
    if (stock.has(item.uuid)) continue;
    let qty;
    if (item.magic) qty = (item.type === "consumable" && ["common", "uncommon"].includes(item.rarity)) ? rint(1, 3) : 1;
    else if (item.cp < 100) qty = rint(5, 20);
    else if (item.cp < 2500) qty = rint(1, 6);
    else qty = rint(1, 2);
    const price = Math.max(1, Math.round(item.cp * opts.markup * (0.9 + Math.random() * 0.2)));
    stock.set(item.uuid, { uuid: item.uuid, name: item.name, rarity: item.magic ? RARITY_LABEL[item.rarity] : "", qty, price });
  }

  // Snapshot each stocked item's data into the shop, so players can buy it even if
  // the source compendium or world item is hidden from them.
  for (const s of stock.values()) {
    const doc = await fromUuid(s.uuid);
    if (!doc) continue;
    const data = doc.pack ? game.items.fromCompendium(doc) : doc.toObject();
    for (const k of ["_id", "folder", "sort", "ownership"]) delete data[k];
    foundry.utils.setProperty(data, "_stats.compendiumSource", s.uuid);
    s.data = data;
  }

  /* ---------------- services ---------------- */
  const services = [];
  if (opts.stdServices) {
    const list = shopDef.services.map(([name, price, cat = "Services", chance = 1]) => ({ name, price, cat, chance }));
    let chosen;
    if (shopDef.servicesOnly) {
      // "Number of things offered" sets the menu size: core entries first, then specialties.
      const core = list.filter(s => s.chance >= 1), extra = list.filter(s => s.chance < 1);
      if (opts.count <= core.length) chosen = shuffle(core).slice(0, opts.count);
      else {
        chosen = [...core];
        const pool = [...extra];
        while (chosen.length < opts.count && pool.length) {
          const s = weightedPick(pool, s => s.chance);
          chosen.push(s); pool.splice(pool.indexOf(s), 1);
        }
      }
      chosen.sort((a, b) => list.indexOf(a) - list.indexOf(b)); // keep the config order on the menu
    } else chosen = list.filter(s => Math.random() < s.chance);
    for (const s of chosen) services.push({ name: s.name, cat: s.cat, price: Math.max(1, Math.round(parsePrice(s.price) * opts.markup)) });
  }
  for (const line of opts.custom.split("\n")) {
    const [name, price, cat] = line.split("|").map(s => s?.trim());
    if (name && price && parsePrice(price) > 0) services.push({ name, cat: cat || "Services", price: parsePrice(price) });
  }
  // Keep each heading's services together, in the order headings first appear.
  const catOrder = [...new Set(services.map(s => s.cat))];
  services.sort((a, b) => catOrder.indexOf(a.cat) - catOrder.indexOf(b.cat));

  if (!kept && !stock.size && !services.length) return ui.notifications.warn("Nothing to sell: no matching items and no services.");

  /* ---------------- save ---------------- */
  let journal = opts.existing ? game.journal.get(opts.existing) : null;
  // A typed shopkeeper keeps the chosen ancestry (or none if "Random"); a blank one is generated.
  const rolled = randomKeeper(opts.ancestry);
  const typed = opts.keeper ? { first: opts.keeper.split(" ")[0], last: opts.keeper.split(" ").slice(1).join(" "), name: opts.keeper } : null;
  const keeperInfo = typed ?? rolled;
  const keeper = keeperInfo.name;
  const keeperAncestry = typed ? (opts.ancestry || "") : rolled.ancestry;
  const name = opts.name || journal?.name || randomShopName(opts.shop, keeperInfo);
  const portrait = opts.noPortrait ? null : (opts.portrait || await randomPortrait(keeperAncestry, opts.shop));

  const shop = {
    name, keeper, keeperAncestry, portrait, noPortrait: !!opts.noPortrait, label: shopDef.label, open: opts.open, settings,
    buys: opts.buys, buyPct: opts.buyPct,
    stock: kept ? kept.stock : [...stock.values()].sort((a, b) => (!!a.rarity - !!b.rarity) || a.name.localeCompare(b.name)),
    services: kept ? kept.services : services
  };

  // Players see open shops. With "no GM" mode they also own it, so their own game can update the stock.
  const OWN = CONST.DOCUMENT_OWNERSHIP_LEVELS;
  const ownership = { default: !opts.open ? OWN.NONE : opts.noGM ? OWN.OWNER : OWN.OBSERVER };
  const page = { name: "Stock", type: "text", text: { content: renderShop(shop), format: CONST.JOURNAL_ENTRY_PAGE_FORMATS.HTML } };

  if (journal) {
    // Regenerate in place: same journal, links and folder; fresh stock.
    await journal.deleteEmbeddedDocuments("JournalEntryPage", journal.pages.map(p => p.id));
    await journal.createEmbeddedDocuments("JournalEntryPage", [page]);
    await journal.unsetFlag(MODULE_ID, "shop");
    await journal.update({ name, ownership, [`flags.${MODULE_ID}.shop`]: shop });
  } else {
    let folder = game.folders.find(f => f.type === "JournalEntry" && f.name === "Shops");
    if (!folder) folder = await Folder.create({ name: "Shops", type: "JournalEntry" });
    journal = await JournalEntry.create({ name, folder: folder.id, ownership, pages: [page], flags: { [MODULE_ID]: { shop } } });
  }

  journal.sheet.render(true);
  ui.notifications.info(kept ? `${name}: settings updated, stock kept.` : `${name}: ${shop.stock.length} items and ${services.length} services.`);
  return journal;
}
