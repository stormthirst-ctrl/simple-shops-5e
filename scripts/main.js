/**
 * Simple Shops 5e — random shops, inns and services for dnd5e; buy and sell straight from the journal.
 */
import { MODULE_ID, isShop, refreshShopPage, onStepClick } from "./utils.js";
import { openGenerator } from "./generator.js";
import { openShop, openSell, onDocumentClick } from "./ui.js";
import { registerSocket } from "./purchase.js";
import { openManager, addItemDialog, onDragOver, onDrop } from "./manage.js";
import { openLedger } from "./ledger.js";
import { registerPortraitSetting, createPortraitFolders, randomPortrait, fillMissingPortraits, checkPortraits } from "./portraits.js";

Hooks.once("init", () => {
  registerPortraitSetting();
  // Public API, e.g. for macros:  game.modules.get("simple-shops-5e").api.openGenerator()
  game.modules.get(MODULE_ID).api = { openGenerator, openShop, openSell, openManager, addItemDialog, createPortraitFolders, randomPortrait, fillMissingPortraits, checkPortraits, openLedger };
});

Hooks.once("ready", async () => {
  // Lets the stylesheet show GM-only controls (stock − / +, sold-out rows) to GMs only.
  if (game.user.isGM) document.body.classList.add("ss-gm");
  registerSocket();
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("click", onStepClick, true); // − / + quantity buttons
  // GM: drop items onto a shop journal (or the Manage Stock window) to stock them.
  document.addEventListener("dragover", onDragOver, true);
  document.addEventListener("drop", onDrop, true);
  if (game.users.activeGM?.isSelf) {
    await migrateAndRefresh();
    await fillMissingPortraits();
  }
});

/** Add "Shop Generator" and "Manage Shop Stock" buttons to the Journal sidebar (GM only). */
Hooks.on("renderJournalDirectory", (app, html) => {
  if (!game.user.isGM) return;
  const el = html instanceof HTMLElement ? html : html?.[0];
  if (!el || el.querySelector(".ss-open-generator")) return;
  const make = (cls, icon, label, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.innerHTML = `<i class="fa-solid ${icon}"></i> ${label}`;
    b.addEventListener("click", fn);
    return b;
  };
  const buttons = [
    make("ss-open-generator", "fa-store", "Shop Generator", () => openGenerator()),
    make("ss-open-manager", "fa-boxes-stacked", "Manage Shop Stock", () => openManager()),
    make("ss-open-ledger", "fa-book", "Shop Ledger", () => openLedger())
  ];
  const target = el.querySelector(".header-actions") ?? el.querySelector(".directory-header");
  if (target) target.append(...buttons);
  else el.prepend(...buttons);
});

/** Add "Manage Shop Stock" to a shop journal's header menu (GM only). */
Hooks.on("getHeaderControlsJournalEntrySheet", (app, controls) => {
  if (!game.user.isGM || !isShop(app.document)) return;
  const action = "ssManageStock";
  if (app.options?.actions && !app.options.actions[action]) app.options.actions[action] = () => openManager(app.document);
  controls.push({ icon: "fa-solid fa-boxes-stacked", label: "Manage Shop Stock", action, onClick: () => openManager(app.document) });
  const ledgerAction = "ssShopLedger";
  if (app.options?.actions && !app.options.actions[ledgerAction]) app.options.actions[ledgerAction] = () => openLedger(app.document);
  controls.push({ icon: "fa-solid fa-book", label: "Shop Ledger", action: ledgerAction, onClick: () => openLedger(app.document) });
});

/**
 * Bring older shops up to date:
 *  - shops made by the earlier "Shop Generator" macro (stored under flags.world.shop),
 *  - page layout changes between module versions (stock is never touched).
 */
async function migrateAndRefresh() {
  for (const j of game.journal) {
    const legacy = j.getFlag("world", "shop");
    if (legacy && !isShop(j)) {
      const { buyMacro, ...shop } = legacy;
      await j.update({ [`flags.${MODULE_ID}.shop`]: shop, "flags.world.-=shop": null });
      console.log(`${MODULE_ID} | migrated macro shop "${j.name}"`);
    }
    if (isShop(j)) await refreshShopPage(j);
  }
}
