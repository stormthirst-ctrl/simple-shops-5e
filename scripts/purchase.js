import { logTransaction } from "./ledger.js";
import { MODULE_ID, SOCKET, esc, fmt, pay, receive, sellOffer, itemValueCp, rarityOf, getShop, refreshShopPage } from "./utils.js";

const STACKABLE = ["consumable", "loot"];
const pending = new Map();
let gmQueue = Promise.resolve();

/**
 * Carry out a purchase. Runs on whichever client has permission to change the
 * shop and the buyer: the buyer themselves (if they own the shop journal) or the GM.
 * @param {{journalId: string, actorId: string, goods: {i:number, qty:number}[], services: {i:number, qty:number}[]}} order
 * @param {User} user  The user who is buying.
 * @returns {Promise<{ok: boolean, message: string}>}
 */
export async function processPurchase(order, user = game.user) {
  const journal = game.journal.get(order.journalId);
  const actor = game.actors.get(order.actorId);
  const shop = getShop(journal);
  if (!shop || !actor) return { ok: false, message: "That shop or character no longer exists." };

  // Permission checks (matter when the GM is buying on a player's behalf).
  if (!user.isGM) {
    if (!journal.testUserPermission(user, "OBSERVER")) return { ok: false, message: "You can't see that shop." };
    if (!actor.testUserPermission(user, "OWNER")) return { ok: false, message: `You don't own ${actor.name}.` };
    if (!shop.open) return { ok: false, message: `${shop.name} is closed.` };
  }

  // Work out the bill against the latest stock.
  const lines = [];
  let total = 0;
  for (const c of order.goods ?? []) {
    const s = shop.stock[c.i];
    const qty = Math.floor(Number(c.qty) || 0);
    if (!s || qty < 1) continue;
    if (s.qty < qty) return { ok: false, message: `Only ${s.qty} × ${s.name} left. Please try again.` };
    lines.push({ kind: "good", s, qty, cost: s.price * qty });
    total += s.price * qty;
  }
  for (const c of order.services ?? []) {
    const s = shop.services[c.i];
    const qty = Math.floor(Number(c.qty) || 0);
    if (!s || qty < 1) continue;
    lines.push({ kind: "service", s, qty, cost: s.price * qty });
    total += s.price * qty;
  }
  if (!lines.length) return { ok: false, message: "Nothing was selected." };

  // Resolve every item before any money changes hands.
  for (const l of lines.filter(l => l.kind === "good")) {
    let data = l.s.data ? foundry.utils.deepClone(l.s.data) : null;
    if (!data) {
      const src = await fromUuid(l.s.uuid).catch(() => null);
      if (src) data = src.pack ? game.items.fromCompendium(src) : src.toObject();
    }
    if (!data) return { ok: false, message: `Couldn't find ${l.s.name}. Nothing was charged.` };
    l.data = data;
  }

  const newPurse = pay(actor.system.currency, total);
  if (!newPurse) return { ok: false, message: `${actor.name} can't afford that (${fmt(total)}).` };

  // Take payment.
  await actor.update({ "system.currency": newPurse });

  // Hand over goods (services never touch inventories).
  const toCreate = [];
  for (const l of lines.filter(l => l.kind === "good")) {
    const data = l.data;
    const baseQty = Number(data.system?.quantity) || 1;
    const existing = STACKABLE.includes(data.type) && actor.items.find(i =>
      i.type === data.type && ((l.s.uuid && (i._stats?.compendiumSource === l.s.uuid || i.getFlag("core", "sourceId") === l.s.uuid)) || i.name === data.name));
    if (existing) await existing.update({ "system.quantity": (Number(existing.system.quantity) || 0) + baseQty * l.qty });
    else {
      delete data._id;
      foundry.utils.setProperty(data, "system.quantity", baseQty * l.qty);
      if (l.s.uuid) foundry.utils.setProperty(data, "_stats.compendiumSource", l.s.uuid);
      toCreate.push(data);
    }
    l.s.qty -= l.qty;
  }
  if (toCreate.length) await actor.createEmbeddedDocuments("Item", toCreate);

  // Update the shop.
  if (lines.some(l => l.kind === "good")) {
    await journal.setFlag(MODULE_ID, "shop", { ...shop, stock: shop.stock });
    await refreshShopPage(journal);
  }

  // Receipt to the GM(s) and the buyer.
  const receipt = `<p><strong>${esc(actor.name)}</strong> paid <strong>${fmt(total)}</strong> at <em>${esc(shop.name)}</em>:</p>
<ul>${lines.map(l => `<li>${l.qty} × ${esc(l.s.name)}${l.kind === "service" ? " (service)" : ""}: ${fmt(l.cost)}</li>`).join("")}</ul>`;
  await ChatMessage.create({
    content: receipt,
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: [...new Set([...game.users.filter(u => u.isGM).map(u => u.id), user.id])]
  });

  await logTransaction(journal, { type: "buy", actor, user, total,
    lines: lines.map(l => ({ name: l.s.name, qty: l.qty, cost: l.cost, kind: l.kind })) });

  return { ok: true, message: `${actor.name} paid ${fmt(total)}.` };
}

/**
 * Sell items from a character to a shop.
 * @param {{journalId: string, actorId: string, items: {id: string, qty: number}[]}} order
 * @param {User} user
 * @returns {Promise<{ok: boolean, message: string}>}
 */
export async function processSale(order, user = game.user) {
  const journal = game.journal.get(order.journalId);
  const actor = game.actors.get(order.actorId);
  const shop = getShop(journal);
  if (!shop || !actor) return { ok: false, message: "That shop or character no longer exists." };
  if (!user.isGM) {
    if (!journal.testUserPermission(user, "OBSERVER")) return { ok: false, message: "You can't see that shop." };
    if (!actor.testUserPermission(user, "OWNER")) return { ok: false, message: `You don't own ${actor.name}.` };
    if (!shop.open) return { ok: false, message: `${shop.name} is closed.` };
  }

  // Check everything before changing anything.
  const lines = [];
  let total = 0;
  for (const c of order.items ?? []) {
    const item = actor.items.get(c.id);
    const qty = Math.floor(Number(c.qty) || 0);
    if (!item || qty < 1) continue;
    const have = Number(item.system.quantity) || 1;
    if (qty > have) return { ok: false, message: `${actor.name} only has ${have} × ${item.name}.` };
    const res = sellOffer(shop, item);
    if (res.reason) return { ok: false, message: `${item.name}: ${res.reason}` };
    lines.push({ item, qty, have, offer: res.offer, cost: res.offer * qty });
    total += res.offer * qty;
  }
  if (!lines.length) return { ok: false, message: "Nothing was selected." };

  // Sold goods go on the shop's shelves at its normal markup.
  const markup = Number(shop.settings?.markup) || 1;
  for (const l of lines) {
    const data = l.item.toObject();
    for (const k of ["_id", "folder", "sort", "ownership"]) delete data[k];
    foundry.utils.setProperty(data, "system.quantity", 1);
    for (const [k, v] of [["system.equipped", false], ["system.attuned", false], ["system.container", null]])
      if (foundry.utils.hasProperty(data, k)) foundry.utils.setProperty(data, k, v);
    const uuid = l.item._stats?.compendiumSource ?? l.item.getFlag("core", "sourceId") ?? null;
    const existing = shop.stock.find(s => s.name === l.item.name && (s.uuid ?? null) === uuid);
    if (existing) existing.qty += l.qty;
    else shop.stock.push({
      uuid, name: l.item.name, data, qty: l.qty,
      rarity: itemEntryRarity(l.item),
      price: Math.max(1, Math.round(itemValueCp(l.item) * markup))
    });
  }

  // Take the items, pay the seller.
  const toDelete = [], toUpdate = [];
  for (const l of lines) {
    if (l.qty >= l.have) toDelete.push(l.item.id);
    else toUpdate.push({ _id: l.item.id, "system.quantity": l.have - l.qty });
  }
  if (toUpdate.length) await actor.updateEmbeddedDocuments("Item", toUpdate);
  if (toDelete.length) await actor.deleteEmbeddedDocuments("Item", toDelete);
  await actor.update({ "system.currency": receive(actor.system.currency, total) });

  await journal.setFlag(MODULE_ID, "shop", { ...shop, stock: shop.stock });
  await refreshShopPage(journal);

  const receipt = `<p><strong>${esc(actor.name)}</strong> sold goods to <em>${esc(shop.name)}</em> for <strong>${fmt(total)}</strong>:</p>
<ul>${lines.map(l => `<li>${l.qty} × ${esc(l.item.name)}: ${fmt(l.cost)}</li>`).join("")}</ul>`;
  await ChatMessage.create({
    content: receipt,
    speaker: ChatMessage.getSpeaker({ actor }),
    whisper: [...new Set([...game.users.filter(u => u.isGM).map(u => u.id), user.id])]
  });
  await logTransaction(journal, { type: "sell", actor, user, total,
    lines: lines.map(l => ({ name: l.item.name, qty: l.qty, cost: l.cost })) });
  return { ok: true, message: `${actor.name} received ${fmt(total)}.` };
}

const RARITY_NAMES = { common: "Common", uncommon: "Uncommon", rare: "Rare", veryRare: "Very Rare", legendary: "Legendary", artifact: "Artifact" };
const itemEntryRarity = item => RARITY_NAMES[rarityOf(item)] ?? "";

const HANDLERS = { buy: processPurchase, sell: processSale };

/** Sell, either directly or via the active GM's client. */
export const requestSale = order => requestTrade("sell", order);

/** Buy, either directly or by asking the active GM's client to do it. */
export const requestPurchase = order => requestTrade("buy", order);

async function requestTrade(kind, order) {
  const journal = game.journal.get(order.journalId);
  const actor = game.actors.get(order.actorId);
  let result;

  if (journal?.isOwner && actor?.isOwner) result = await HANDLERS[kind](order, game.user);
  else if (game.users.activeGM) {
    result = await new Promise(resolve => {
      const requestId = foundry.utils.randomID();
      const timer = setTimeout(() => {
        pending.delete(requestId);
        resolve({ ok: false, message: "The GM's game didn't respond. Please try again." });
      }, 20000);
      pending.set(requestId, r => { clearTimeout(timer); resolve(r); });
      game.socket.emit(SOCKET, { action: "trade", kind, requestId, userId: game.user.id, order });
    });
  } else result = { ok: false, message: "A GM needs to be online to buy from this shop." };

  ui.notifications[result.ok ? "info" : "warn"](result.message);
  return result;
}

/** Listen for purchase requests (GM) and replies (players). */
export function registerSocket() {
  game.socket.on(SOCKET, msg => {
    if (msg?.action === "trade") {
      if (!game.users.activeGM?.isSelf) return;
      const user = game.users.get(msg.userId);
      if (!user) return;
      // One trade at a time, so simultaneous buyers can't oversell stock.
      gmQueue = gmQueue.then(async () => {
        let result;
        try {
          const handler = HANDLERS[msg.kind];
          result = handler ? await handler(msg.order, user) : { ok: false, message: "Unknown request." };
        }
        catch (err) {
          console.error(`${MODULE_ID} | ${msg.kind} failed`, err);
          result = { ok: false, message: "Something went wrong. The GM can check the console (F12)." };
        }
        game.socket.emit(SOCKET, { action: "result", requestId: msg.requestId, userId: msg.userId, ...result });
      });
    } else if (msg?.action === "result" && msg.userId === game.user.id) {
      pending.get(msg.requestId)?.(msg);
      pending.delete(msg.requestId);
    }
  });
}
