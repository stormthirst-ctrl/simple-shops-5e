/**
 * Shop Ledger: a record of every purchase and sale, kept on each shop journal.
 */
import { MODULE_ID, esc, fmt, isShop, rootEl } from "./utils.js";

const DialogV2 = () => foundry.applications.api.DialogV2;
/** Entries kept per shop; the oldest are dropped past this. */
const MAX_ENTRIES = 1000;

/**
 * Record a transaction on a shop. Never throws: a logging problem must not spoil a sale.
 * @param {JournalEntry} journal
 * @param {{type: "buy"|"sell", actor: Actor, user: User, lines: {name: string, qty: number, cost: number, kind?: string}[], total: number}} t
 */
export async function logTransaction(journal, { type, actor, user, lines, total }) {
  try {
    const log = foundry.utils.deepClone(journal.getFlag(MODULE_ID, "ledger") ?? []);
    log.push({
      t: Date.now(),
      type,
      actorId: actor.id,
      actor: actor.name,
      user: user?.name ?? "",
      lines: lines.map(l => ({ name: l.name, qty: l.qty, cost: l.cost, service: l.kind === "service" })),
      total
    });
    if (log.length > MAX_ENTRIES) log.splice(0, log.length - MAX_ENTRIES);
    await journal.setFlag(MODULE_ID, "ledger", log);
  } catch (err) {
    console.warn(`${MODULE_ID} | couldn't write to the shop ledger`, err);
  }
}

const when = t => new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/**
 * Open the Shop Ledger (GM only).
 * @param {JournalEntry|string} [journal]  Start filtered to this shop.
 */
export async function openLedger(journal = null) {
  if (!game.user.isGM) return ui.notifications.warn("Only the GM can view the shop ledger.");
  if (typeof journal === "string") journal = game.journal.get(journal) ?? game.journal.getName(journal);

  const shops = game.journal.filter(isShop).sort((a, b) => a.name.localeCompare(b.name));
  const entries = shops.flatMap(j => (j.getFlag(MODULE_ID, "ledger") ?? []).map(e => ({ ...e, shopId: j.id, shop: j.name })))
    .sort((a, b) => b.t - a.t);
  if (!entries.length) return ui.notifications.info("The ledger is empty: nobody has bought or sold anything yet.");

  const characters = [...new Set(entries.map(e => e.actor))].sort();
  const rows = entries.map(e => `<tr class="ss-ledger-row" data-shop="${e.shopId}" data-actor="${esc(e.actor)}" data-type="${e.type}" data-total="${e.total}">
      <td>${esc(when(e.t))}</td>
      <td>${esc(e.shop)}</td>
      <td>${esc(e.actor)}${e.user ? `<br><small>${esc(e.user)}</small>` : ""}</td>
      <td>${e.type === "buy" ? "Bought" : "Sold"}</td>
      <td>${e.lines.map(l => `${l.qty} × ${esc(l.name)}${l.service ? " <small>(service)</small>" : ""}`).join("<br>")}</td>
      <td style="text-align:right">${e.type === "buy" ? "" : "+"}${fmt(e.total)}</td></tr>`).join("");

  const res = await DialogV2().wait({
    window: { title: "Shop Ledger", resizable: true },
    position: { width: 820 },
    content: `
      <div class="ss-ledger">
        <div class="form-group"><label>Shop</label><select name="shop"><option value="">All shops</option>${
          shops.map(j => `<option value="${j.id}" ${journal?.id === j.id ? "selected" : ""}>${esc(j.name)}</option>`).join("")}</select></div>
        <div class="form-group"><label>Character</label><select name="actor"><option value="">Everyone</option>${
          characters.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
        <div class="form-group"><label>Show</label><select name="type">
          <option value="">Purchases and sales</option><option value="buy">Purchases only</option><option value="sell">Sales only</option></select></div>
        <p><strong>Showing <span class="ss-ledger-count"></span>.</strong> Spent: <span class="ss-ledger-spent"></span>. Received from sales: <span class="ss-ledger-earned"></span>.</p>
        <div class="ss-cart" style="max-height:55vh">
          <table><thead><tr><th>When</th><th>Shop</th><th>Character</th><th></th><th>Items</th><th>Total</th></tr></thead>
          <tbody>${rows}</tbody></table>
        </div>
      </div>`,
    rejectClose: false,
    render: (event, dialog) => {
      const el = rootEl(dialog);
      if (!el) return;
      const f = el.querySelector('select[name="shop"]').form.elements;
      const update = () => {
        let n = 0, spent = 0, earned = 0;
        el.querySelectorAll(".ss-ledger-row").forEach(r => {
          const show = (!f.shop.value || r.dataset.shop === f.shop.value)
            && (!f.actor.value || r.dataset.actor === f.actor.value)
            && (!f.type.value || r.dataset.type === f.type.value);
          r.style.display = show ? "" : "none";
          if (!show) return;
          n++;
          if (r.dataset.type === "buy") spent += Number(r.dataset.total); else earned += Number(r.dataset.total);
        });
        el.querySelector(".ss-ledger-count").textContent = `${n} transaction${n === 1 ? "" : "s"}`;
        el.querySelector(".ss-ledger-spent").textContent = fmt(spent);
        el.querySelector(".ss-ledger-earned").textContent = fmt(earned);
      };
      [f.shop, f.actor, f.type].forEach(s => s.addEventListener("change", update));
      update();
    },
    buttons: [
      { action: "close", label: "Close", default: true },
      { action: "clear", label: "Clear this shop's ledger…", icon: "fa-solid fa-eraser", callback: (e, b) => b.form.elements.shop.value || "none" }
    ]
  });

  if (!res || res === "close") return;
  if (res === "none") return ui.notifications.info("Pick a shop in the Shop filter first, then clear its ledger.");
  const target = game.journal.get(res);
  if (!target) return;
  const ok = await DialogV2().confirm({
    window: { title: "Clear ledger?" },
    content: `<p>Delete every ledger entry for <strong>${esc(target.name)}</strong>? This can't be undone.</p>`,
    rejectClose: false
  });
  if (!ok) return openLedger(target);
  await target.unsetFlag(MODULE_ID, "ledger");
  ui.notifications.info(`${target.name}: ledger cleared.`);
}
