import { MODULE_ID, esc, fmt, purseText, getShop, isShop, rootEl, sellOffer, refreshShopPage } from "./utils.js";
import { requestPurchase, requestSale } from "./purchase.js";

const DialogV2 = () => foundry.applications.api.DialogV2;

/** Find the shop journal that contains an element (a journal page or a popped-out page). */
export function journalFromEl(el) {
  const pageEl = el.closest("[data-page-id]");
  if (pageEl) {
    const j = game.journal.find(j => j.pages.has(pageEl.dataset.pageId));
    if (isShop(j)) return j;
  }
  const appEl = el.closest(".application, .app");
  if (!appEl) return null;
  const app = foundry.applications.instances?.get(appEl.id) ?? ui.windows?.[appEl.dataset.appid];
  let doc = app?.document ?? app?.object;
  if (doc?.documentName === "JournalEntryPage") doc = doc.parent;
  return isShop(doc) ? doc : null;
}

/** If the page HTML lost its data attributes, work out the row from its first cell. */
function targetFromRow(el, shop) {
  const firstCell = el.closest("tr")?.querySelector("td");
  if (!firstCell) return null;
  const uuid = firstCell.querySelector("a[data-uuid]")?.dataset.uuid;
  const name = firstCell.textContent.trim();
  let i = uuid ? shop.stock.findIndex(s => s.uuid === uuid) : -1;
  if (i < 0) i = shop.stock.findIndex(s => s.name === name && s.qty > 0);
  if (i >= 0) return { kind: "good", i };
  i = shop.services.findIndex(s => s.name === name);
  return i >= 0 ? { kind: "service", i } : null;
}

/** Click handler for the Buy / Browse & buy links inside shop journals. */
export function onDocumentClick(event) {
  const link = event.target.closest?.("a.ss-buy, a.ss-browse, a.ss-sell, a.ss-adj");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
  const journal = journalFromEl(link);
  if (!journal) return ui.notifications.warn("Couldn't tell which shop this is.");
  if (link.classList.contains("ss-adj")) return adjustStock(journal, Number(link.dataset.index), Number(link.dataset.delta) * (event.shiftKey ? 10 : 1));
  if (link.classList.contains("ss-sell")) return openSell(journal);
  let target = null;
  if (link.classList.contains("ss-buy")) {
    const i = Number(link.dataset.index);
    target = (["good", "service"].includes(link.dataset.kind) && Number.isInteger(i))
      ? { kind: link.dataset.kind, i } : targetFromRow(link, getShop(journal));
  }
  openShop(journal, target);
}

function buyerChoices() {
  const actors = game.actors.filter(a => a.type === "character" && a.isOwner);
  const def = game.user.character?.isOwner ? game.user.character : actors[0];
  const field = actors.length < 2
    ? (def ? `<p><strong>${esc(def.name)}:</strong> ${esc(purseText(def.system.currency))}</p>` : "")
    : `<div class="form-group"><label>Buying as</label><select name="actor">${actors.map(a =>
        `<option value="${a.id}" ${a === def ? "selected" : ""}>${esc(a.name)} (${esc(purseText(a.system.currency))})</option>`).join("")}</select></div>`;
  const read = form => form.elements.actor ? game.actors.get(form.elements.actor.value) : def;
  return { actors, field, read };
}

/**
 * Open a shop for buying.
 * @param {JournalEntry} [journal]  The shop. If omitted, the user picks one.
 * @param {{kind: "good"|"service", i: number}} [target]  A single row to buy.
 */
export async function openShop(journal = null, target = null) {
  if (typeof journal === "string") journal = game.journal.get(journal) ?? game.journal.getName(journal);

  if (!journal) {
    const shops = game.journal.filter(j => isShop(j) && j.testUserPermission(game.user, "OBSERVER") && (getShop(j).open || game.user.isGM));
    if (!shops.length) return ui.notifications.warn("No shops are open right now.");
    journal = shops[0];
    if (shops.length > 1) {
      const id = await DialogV2().wait({
        window: { title: "Go Shopping" },
        content: `<div class="form-group"><label>Shop</label><select name="shop">${shops.map(j => `<option value="${j.id}">${esc(j.name)}</option>`).join("")}</select></div>`,
        rejectClose: false,
        buttons: [{ action: "go", label: "Enter", default: true, callback: (e, b) => b.form.elements.shop.value }]
      });
      if (!id || id === "go") return;
      journal = game.journal.get(id);
    }
  }

  const shop = getShop(journal);
  if (!shop) return;
  if (!shop.open && !game.user.isGM) return ui.notifications.warn(`${shop.name} is closed.`);
  const buyer = buyerChoices();
  if (!buyer.actors.length) return ui.notifications.warn("You don't own a character to shop with.");

  const order = target ? await quickBuy(shop, target, buyer) : await cart(shop, buyer);
  if (!order) return;
  return requestPurchase({ journalId: journal.id, ...order });
}

/** Buy one row. */
async function quickBuy(shop, target, buyer) {
  const s = target.kind === "good" ? shop.stock[target.i] : shop.services[target.i];
  if (!s) return null;
  const max = target.kind === "good" ? s.qty : 99;
  if (max < 1) { ui.notifications.warn(`${s.name} is sold out.`); return null; }

  const res = await DialogV2().wait({
    window: { title: `Buy: ${s.name}` },
    position: { width: 400 },
    content: `
      <p><strong>${esc(s.name)}</strong>${s.rarity ? ` <small>(${esc(s.rarity)})</small>` : ""}<br>
      ${fmt(s.price)} each${target.kind === "good" ? `, ${s.qty} in stock` : ""}</p>
      ${buyer.field}
      <div class="form-group"><label>Quantity</label><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="qty" value="1" min="1" max="${max}"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></div>`,
    rejectClose: false,
    buttons: [{
      action: "buy", label: "Buy", icon: "fa-solid fa-coins", default: true,
      callback: (e, b) => ({ actor: buyer.read(b.form), qty: Math.min(max, Math.max(1, Math.floor(Number(b.form.elements.qty.value) || 1))) })
    }, { action: "cancel", label: "Cancel" }]
  });
  if (!res || typeof res !== "object" || !res.actor) return null;
  const line = [{ i: target.i, qty: res.qty }];
  return { actorId: res.actor.id, goods: target.kind === "good" ? line : [], services: target.kind === "service" ? line : [] };
}

/** Full shopping cart. */
async function cart(shop, buyer) {
  const goods = shop.stock.map((s, i) => ({ ...s, i })).filter(s => s.qty > 0);
  const catOf = s => s?.cat || "Services";
  const goodsRows = goods.map(s => `<tr>
      <td>${esc(s.name)}${s.rarity ? ` <small>(${esc(s.rarity)})</small>` : ""}</td>
      <td style="text-align:center">${s.qty}</td><td>${fmt(s.price)}</td>
      <td><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="g${s.i}" data-price="${s.price}" value="0" min="0" max="${s.qty}"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></td></tr>`).join("");
  const serviceRows = shop.services.map((s, i) => `${
      i === 0 || catOf(s) !== catOf(shop.services[i - 1]) ? `<tr><th colspan="4">${esc(catOf(s))}</th></tr>` : ""}<tr>
      <td>${esc(s.name)}</td><td style="text-align:center">—</td><td>${fmt(s.price)}</td>
      <td><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="s${i}" data-price="${s.price}" value="0" min="0" max="99"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></td></tr>`).join("");

  const res = await DialogV2().wait({
    window: { title: shop.name },
    position: { width: 560 },
    content: `
      <p><em>${esc(shop.label)}, kept by ${esc(shop.keeper)}</em></p>
      ${buyer.field}
      <div class="ss-cart">
      <table>
        <thead><tr><th>Item</th><th>Stock</th><th>Price</th><th>Buy</th></tr></thead>
        <tbody>
          ${goods.length ? `<tr><th colspan="4">Goods</th></tr>${goodsRows}` : ""}
          ${serviceRows}
        </tbody>
      </table></div>
      <p><strong>Total: <span class="ss-total">0 cp</span></strong></p>`,
    rejectClose: false,
    render: (event, dialog) => {
      const el = rootEl(dialog);
      if (!el) return;
      const update = () => {
        let t = 0;
        el.querySelectorAll("input[data-price]").forEach(i => t += (Number(i.value) || 0) * Number(i.dataset.price));
        el.querySelector(".ss-total").textContent = fmt(t);
      };
      el.querySelectorAll("input[data-price]").forEach(i => i.addEventListener("input", update));
    },
    buttons: [{
      action: "buy", label: "Buy", icon: "fa-solid fa-coins", default: true,
      callback: (e, b) => {
        const f = b.form.elements;
        return {
          actor: buyer.read(b.form),
          goods: goods.map(s => ({ i: s.i, qty: Math.floor(Number(f[`g${s.i}`].value) || 0) })).filter(c => c.qty > 0),
          services: shop.services.map((s, i) => ({ i, qty: Math.floor(Number(f[`s${i}`].value) || 0) })).filter(c => c.qty > 0)
        };
      }
    }, { action: "leave", label: "Leave" }]
  });
  if (!res || typeof res !== "object" || !res.actor) return null;
  if (!res.goods.length && !res.services.length) { ui.notifications.info("You leave without buying anything."); return null; }
  return { actorId: res.actor.id, goods: res.goods, services: res.services };
}

/**
 * Sell items to a shop.
 * @param {JournalEntry|string} journal
 */
export async function openSell(journal) {
  if (typeof journal === "string") journal = game.journal.get(journal) ?? game.journal.getName(journal);
  const shop = getShop(journal);
  if (!shop) return;
  if (!shop.open && !game.user.isGM) return ui.notifications.warn(`${shop.name} is closed.`);
  if ((shop.buys ?? "none") === "none") return ui.notifications.warn(`${shop.name} isn't buying.`);

  const buyer = buyerChoices();
  if (!buyer.actors.length) return ui.notifications.warn("You don't own a character to sell from.");

  // One table per character; only the chosen character's table is shown.
  const tableFor = actor => {
    const rows = actor.items.contents
      .map(item => ({ item, res: sellOffer(shop, item) }))
      .filter(r => r.res.offer)
      .sort((a, b) => a.item.name.localeCompare(b.item.name))
      .map(({ item, res }) => {
        const have = Number(item.system.quantity) || 1;
        const equipped = item.system.equipped ? ` <small>(equipped)</small>` : "";
        return `<tr><td>${esc(item.name)}${equipped}</td><td style="text-align:center">${have}</td><td>${fmt(res.offer)}</td>
          <td><span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="i-${actor.id}-${item.id}" data-item="${item.id}" data-price="${res.offer}" value="0" min="0" max="${have}"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></td></tr>`;
      }).join("");
    return `<div class="ss-sell-actor" data-actor="${actor.id}">${rows
      ? `<table><thead><tr><th>Item</th><th>Have</th><th>Offer (each)</th><th>Sell</th></tr></thead><tbody>${rows}</tbody></table>`
      : `<p>${esc(actor.name)} has nothing this shop wants.</p>`}</div>`;
  };

  const res = await DialogV2().wait({
    window: { title: `Sell to ${shop.name}` },
    position: { width: 560 },
    content: `
      <p><em>Pays ${Number(shop.buyPct ?? 50)}% of an item's value.</em></p>
      ${buyer.field.replace("Buying as", "Selling as")}
      <div class="ss-cart">${buyer.actors.map(tableFor).join("")}</div>
      <p><strong>You receive: <span class="ss-total">0 cp</span></strong></p>`,
    rejectClose: false,
    render: (event, dialog) => {
      const el = rootEl(dialog);
      if (!el) return;
      const sel = el.querySelector('select[name="actor"]');
      const current = () => sel?.value ?? buyer.read({ elements: {} })?.id;
      const update = () => {
        el.querySelectorAll(".ss-sell-actor").forEach(d => d.style.display = d.dataset.actor === current() ? "" : "none");
        let t = 0;
        el.querySelectorAll(`.ss-sell-actor[data-actor="${current()}"] input[data-price]`)
          .forEach(i => t += (Number(i.value) || 0) * Number(i.dataset.price));
        el.querySelector(".ss-total").textContent = fmt(t);
      };
      sel?.addEventListener("change", update);
      el.querySelectorAll("input[data-price]").forEach(i => i.addEventListener("input", update));
      update();
    },
    buttons: [{
      action: "sell", label: "Sell", icon: "fa-solid fa-hand-holding-dollar", default: true,
      callback: (e, b) => {
        const actor = buyer.read(b.form);
        const items = [...b.form.querySelectorAll(`.ss-sell-actor[data-actor="${actor?.id}"] input[data-item]`)]
          .map(i => ({ id: i.dataset.item, qty: Math.floor(Number(i.value) || 0) })).filter(i => i.qty > 0);
        return { actor, items };
      }
    }, { action: "cancel", label: "Cancel" }]
  });
  if (!res || typeof res !== "object" || !res.actor) return;
  if (!res.items.length) return ui.notifications.info("You keep your things.");

  const equipped = res.items.map(i => res.actor.items.get(i.id)).filter(i => i?.system?.equipped);
  if (equipped.length) {
    const ok = await DialogV2().confirm({
      window: { title: "Sell equipped items?" },
      content: `<p>${equipped.map(i => esc(i.name)).join(", ")} ${equipped.length > 1 ? "are" : "is"} equipped. Sell anyway?</p>`,
      rejectClose: false
    });
    if (!ok) return;
  }
  return requestSale({ journalId: journal.id, actorId: res.actor.id, items: res.items });
}

/**
 * Sell one item (dropped from a character sheet) to a shop, after confirming the price.
 * @param {JournalEntry} journal
 * @param {Item} item  An item owned by a character.
 */
export async function quickSell(journal, item) {
  const shop = getShop(journal);
  const actor = item?.parent;
  if (!shop || !actor) return;
  if (!shop.open && !game.user.isGM) return ui.notifications.warn(`${shop.name} is closed.`);
  const res0 = sellOffer(shop, item);
  if (res0.reason) return ui.notifications.warn(`${shop.name}: ${res0.reason}`);

  const offer = res0.offer;
  const have = Number(item.system.quantity) || 1;
  const equipped = item.system.equipped
    ? `<p><i class="fa-solid fa-triangle-exclamation"></i> ${esc(actor.name)} has this equipped.</p>` : "";

  const qty = await DialogV2().wait({
    window: { title: `Sell: ${item.name}` },
    position: { width: 420 },
    content: `
      <p><strong>${esc(shop.keeper)}</strong> of <em>${esc(shop.name)}</em> offers
      <strong>${fmt(offer)}</strong> each for ${esc(actor.name)}'s <strong>${esc(item.name)}</strong>.</p>
      ${equipped}
      ${have > 1 ? `<div class="form-group"><label>How many? (you have ${have})</label>
        <span class="ss-qty"><button type="button" class="ss-step" data-step="-1" tabindex="-1" aria-label="Fewer">&minus;</button><input type="number" name="qty" data-price="${offer}" value="${have}" min="1" max="${have}"><button type="button" class="ss-step" data-step="1" tabindex="-1" aria-label="More">+</button></span></div>` : ""}
      <p><strong>You receive: <span class="ss-total">${fmt(offer * have)}</span></strong></p>`,
    rejectClose: false,
    render: (event, dialog) => {
      const el = rootEl(dialog);
      const input = el?.querySelector('input[name="qty"]');
      input?.addEventListener("input", () => {
        el.querySelector(".ss-total").textContent = fmt((Math.floor(Number(input.value)) || 0) * offer);
      });
    },
    buttons: [{
      action: "sell", label: "Sell", icon: "fa-solid fa-hand-holding-dollar", default: true,
      callback: (e, b) => {
        const q = b.form.elements.qty ? Math.floor(Number(b.form.elements.qty.value) || 0) : 1;
        return Math.min(have, Math.max(0, q));
      }
    }, { action: "cancel", label: "Keep it" }]
  });
  if (typeof qty !== "number" || qty < 1) return;
  return requestSale({ journalId: journal.id, actorId: actor.id, items: [{ id: item.id, qty }] });
}

/** GM: change a stocked item's quantity straight from the shop page. */
let adjusting = Promise.resolve();
export function adjustStock(journal, index, delta) {
  if (!game.user.isGM) return;
  // Queue clicks so fast clicking doesn't lose any.
  adjusting = adjusting.then(async () => {
    const shop = getShop(journal);
    const s = shop?.stock[index];
    if (!s || !Number.isInteger(index) || !delta) return;
    s.qty = Math.max(0, (Number(s.qty) || 0) + delta);
    await journal.setFlag(MODULE_ID, "shop", { ...shop, stock: shop.stock });
    await refreshShopPage(journal);
  }).catch(err => console.error(`${MODULE_ID} | stock change failed`, err));
  return adjusting;
}
