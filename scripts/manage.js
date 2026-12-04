/**
 * GM stock management: drag items onto a shop to stock them, and the Manage Shop Stock window.
 */
import { RARITY_LABEL } from "./config.js";
import { MODULE_ID, esc, fmt, parsePrice, getShop, isShop, rootEl, itemValueCp, itemEntry, refreshShopPage } from "./utils.js";
import { journalFromEl, quickSell } from "./ui.js";
import { portraitField, wirePortraitField, randomPortrait } from "./portraits.js";

const DialogV2 = () => foundry.applications.api.DialogV2;
const TextEditorImpl = () => foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;

/** "12.5" (gp) or "1 gp 5 sp" → copper. */
const readPrice = str => {
  const t = String(str ?? "").trim();
  if (/^\d+(\.\d+)?$/.test(t)) return Math.round(Number(t) * 100);
  return parsePrice(t);
};
const gpText = cp => String(Math.round(cp) / 100);

/** The shop a drag is over: the Manage Stock window, or an open shop journal. */
function shopFromDropTarget(el) {
  if (!(el instanceof HTMLElement)) return null;
  const manager = el.closest(".ss-manager");
  if (manager) return game.journal.get(manager.dataset.journal) ?? null;
  return journalFromEl(el);
}

/* ---------------- drag and drop ---------------- */

export function onDragOver(event) {
  if (!shopFromDropTarget(event.target)) return;
  event.preventDefault(); // allow the drop (GM: stock items; players: sell items)
}

export async function onDrop(event) {
  const journal = shopFromDropTarget(event.target);
  if (!journal) return;

  let data;
  try { data = TextEditorImpl().getDragEventData(event); }
  catch { try { data = JSON.parse(event.dataTransfer.getData("text/plain")); } catch { data = null; } }
  if (data?.type !== "Item") return; // leave other drops (pages, links…) alone

  event.preventDefault();
  event.stopPropagation();
  const onManager = event.target.closest?.(".ss-manager")?.closest(".application");
  const item = await fromUuid(data.uuid).catch(() => null);
  if (!item) return ui.notifications.warn("Couldn't load that item.");
  const owner = item.parent?.documentName === "Actor" ? item.parent : null;

  // Players: dropping an item from their own sheet sells it.
  if (!game.user.isGM) {
    if (!owner || !owner.isOwner) return ui.notifications.warn("To sell, drag an item from your character sheet onto the shop.");
    return quickSell(journal, item);
  }

  // GM dropping from a character sheet: sell for that character, or just stock the shop?
  if (owner && !onManager) {
    const choice = await DialogV2().wait({
      window: { title: item.name },
      content: `<p><strong>${esc(item.name)}</strong> belongs to <strong>${esc(owner.name)}</strong>. What would you like to do?</p>`,
      rejectClose: false,
      buttons: [
        { action: "sell", label: `Sell it for ${owner.name}`, icon: "fa-solid fa-hand-holding-dollar", default: true },
        { action: "stock", label: "Just stock the shop", icon: "fa-solid fa-boxes-stacked" },
        { action: "cancel", label: "Cancel" }
      ]
    });
    if (choice === "sell") return quickSell(journal, item);
    if (choice !== "stock") return;
  }

  const added = await addItemDialog(journal, item);
  // If the drop was onto the Manage Stock window, reopen it so it shows the new row.
  if (added && onManager) {
    await foundry.applications.instances?.get(onManager.id)?.close();
    openManager(journal);
  }
}

/** Ask for quantity and price, then add an item to a shop's stock. */
export async function addItemDialog(journal, item) {
  const shop = getShop(journal);
  if (!shop) return false;
  if (!["weapon", "equipment", "consumable", "tool", "loot", "container"].includes(item.type))
    return ui.notifications.warn(`${item.name} isn't something a shop can sell.`), false;

  const owned = !!item.parent; // dragged from a character sheet
  const uuid = owned ? (item._stats?.compendiumSource ?? item.getFlag("core", "sourceId") ?? null) : item.uuid;
  const existing = shop.stock.find(s => s.name === item.name && (s.uuid ?? null) === (uuid ?? null));
  const markup = Number(shop.settings?.markup) || 1;
  const book = itemValueCp(item);
  const suggested = existing?.price ?? Math.max(1, Math.round(book * markup));

  const res = await DialogV2().wait({
    window: { title: `Stock: ${item.name}` },
    position: { width: 400 },
    content: `
      <p><strong>${esc(item.name)}</strong> → <em>${esc(shop.name)}</em><br>
      Book price ${book ? fmt(book) : "none"}${existing ? `. Already in stock: ${existing.qty}` : ""}</p>
      <div class="form-group"><label>${existing ? "Add quantity" : "Quantity"}</label><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="qty" value="1" min="1"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></div>
      <div class="form-group"><label>Price each (gp)</label><input type="text" name="price" value="${gpText(suggested)}"></div>
      <p class="hint ss-hint">Price in gp (e.g. 2.5), or written out (e.g. 2 gp 5 sp).</p>`,
    rejectClose: false,
    buttons: [{
      action: "add", label: existing ? "Add to stock" : "Stock it", icon: "fa-solid fa-boxes-stacked", default: true,
      callback: (e, b) => ({ qty: Math.max(1, Math.floor(Number(b.form.elements.qty.value) || 1)), price: readPrice(b.form.elements.price.value) })
    }, { action: "cancel", label: "Cancel" }]
  });
  if (!res || typeof res !== "object") return false;
  if (res.price < 1) return ui.notifications.warn("Give it a price above zero."), false;

  if (existing) {
    existing.qty += res.qty;
    existing.price = res.price;
  } else {
    const data = item.pack ? game.items.fromCompendium(item) : item.toObject();
    for (const k of ["_id", "folder", "sort", "ownership"]) delete data[k];
    if (owned) {
      foundry.utils.setProperty(data, "system.quantity", 1);
      for (const [k, v] of [["system.equipped", false], ["system.attuned", false], ["system.container", null]])
        if (foundry.utils.hasProperty(data, k)) foundry.utils.setProperty(data, k, v);
    }
    if (uuid) foundry.utils.setProperty(data, "_stats.compendiumSource", uuid);
    const e = itemEntry(item);
    shop.stock.push({ uuid, name: item.name, rarity: e.magic ? (RARITY_LABEL[e.rarity] ?? "") : "", qty: res.qty, price: res.price, data });
  }

  await journal.setFlag(MODULE_ID, "shop", { ...shop, stock: shop.stock });
  await refreshShopPage(journal);
  ui.notifications.info(`${shop.name}: ${item.name} ×${res.qty} stocked at ${fmt(res.price)}.`);
  return true;
}

/* ---------------- Manage Shop Stock window ---------------- */

/**
 * Edit a shop's goods and services (GM only).
 * @param {JournalEntry|string} [journal]  The shop, or omit to pick one.
 */
export async function openManager(journal = null) {
  if (!game.user.isGM) return ui.notifications.warn("Only the GM can manage shop stock.");
  if (typeof journal === "string") journal = game.journal.get(journal) ?? game.journal.getName(journal);

  if (!journal) {
    const shops = game.journal.filter(isShop).sort((a, b) => a.name.localeCompare(b.name));
    if (!shops.length) return ui.notifications.warn("There are no shops yet. Make one with the Shop Generator.");
    const id = await DialogV2().wait({
      window: { title: "Manage Shop Stock" },
      content: `<div class="form-group"><label>Shop</label><select name="shop">${shops.map(j => `<option value="${j.id}">${esc(j.name)}</option>`).join("")}</select></div>`,
      rejectClose: false,
      buttons: [{ action: "go", label: "Open", default: true, callback: (e, b) => b.form.elements.shop.value }]
    });
    if (!id || id === "go") return;
    journal = game.journal.get(id);
  }
  const shop = getShop(journal);
  if (!shop) return;

  const goodsRows = shop.stock.map((s, i) => `<tr>
      <td>${esc(s.name)}${s.rarity ? ` <small>(${esc(s.rarity)})</small>` : ""}</td>
      <td><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="q${i}" value="${s.qty}" min="0"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></td>
      <td><input type="text" name="p${i}" value="${gpText(s.price)}" style="width:6em"></td>
      <td style="text-align:center"><input type="checkbox" name="r${i}"></td></tr>`).join("");
  const serviceRows = shop.services.map((s, i) => `<tr>
      <td><input type="text" name="sn${i}" value="${esc(s.name)}"></td>
      <td><input type="text" name="sp${i}" value="${gpText(s.price)}" style="width:6em"></td>
      <td><input type="text" name="sc${i}" value="${esc(s.cat || "Services")}" style="width:7em"></td>
      <td style="text-align:center"><input type="checkbox" name="sr${i}"></td></tr>`).join("");

  const res = await DialogV2().wait({
    window: { title: `Manage stock: ${shop.name}` },
    position: { width: 600 },
    content: `
      <div class="ss-manager" data-journal="${journal.id}">
        ${portraitField(shop.portrait ?? "", !!shop.noPortrait)}
        <p class="ss-dropzone"><i class="fa-solid fa-hand-pointer"></i> Drag items here, or onto the shop journal, from the Items sidebar, a compendium or a character sheet to add them.</p>
        <div class="ss-cart">
          <h3>Goods</h3>
          ${shop.stock.length ? `<table><thead><tr><th>Item</th><th>Qty</th><th>Price (gp)</th><th>Remove</th></tr></thead><tbody>${goodsRows}</tbody></table>` : "<p>No goods.</p>"}
          <h3>Services</h3>
          ${shop.services.length ? `<table><thead><tr><th>Service</th><th>Price (gp)</th><th>Heading</th><th>Remove</th></tr></thead><tbody>${serviceRows}</tbody></table>` : "<p>No services.</p>"}
        </div>
        <div class="form-group stacked"><label>Add services (one per line: Name | price | heading)</label>
          <textarea name="newServices" rows="2" placeholder="Hot bath | 3 cp | Lodging&#10;Sharpen a blade | 1 sp"></textarea></div>
        <p class="hint ss-hint">Prices: gp (e.g. 0.4) or written out (e.g. 4 sp). Quantity 0 hides an item until restocked.</p>
      </div>`,
    rejectClose: false,
    render: (event, dialog) => wirePortraitField(rootEl(dialog)),
    buttons: [{
      action: "save", label: "Save", icon: "fa-solid fa-floppy-disk", default: true,
      callback: (e, b) => {
        const f = b.form.elements;
        const stock = shop.stock.map((s, i) => f[`r${i}`].checked ? null : {
          ...s,
          qty: Math.max(0, Math.floor(Number(f[`q${i}`].value) || 0)),
          price: Math.max(1, readPrice(f[`p${i}`].value) || s.price)
        }).filter(Boolean);
        const services = shop.services.map((s, i) => f[`sr${i}`].checked ? null : {
          ...s,
          name: f[`sn${i}`].value.trim() || s.name,
          price: Math.max(1, readPrice(f[`sp${i}`].value) || s.price),
          cat: f[`sc${i}`].value.trim() || "Services"
        }).filter(Boolean);
        for (const line of f.newServices.value.split("\n")) {
          const [name, price, cat] = line.split("|").map(x => x?.trim());
          if (name && price && parsePrice(price) > 0) services.push({ name, price: parsePrice(price), cat: cat || "Services" });
        }
        // Keep services with the same heading together.
        const order = [...new Set(services.map(s => s.cat))];
        services.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat));
        return { stock, services, portrait: f.portrait.value.trim(), noPortrait: f.noPortrait.checked };
      }
    }, { action: "cancel", label: "Cancel" }]
  });
  if (!res || typeof res !== "object") return;

  const current = getShop(journal);
  const portrait = res.noPortrait ? null
    : (res.portrait || await randomPortrait(current.keeperAncestry, current.settings?.shop ?? null));
  await journal.setFlag(MODULE_ID, "shop", { ...current, stock: res.stock, services: res.services, portrait, noPortrait: !!res.noPortrait });
  await refreshShopPage(journal);
  ui.notifications.info(`${shop.name}: stock saved.`);
}
