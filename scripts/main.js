/**
 * Simple Shops 5e — random shops, inns and services for dnd5e; buy and sell straight from the journal.
 */
import { MODULE_ID, isShop, refreshShopPage } from "./utils.js";
import { openGenerator } from "./generator.js";
import { openShop, openSell, onDocumentClick } from "./ui.js";
import { registerSocket } from "./purchase.js";

Hooks.once("init", () => {
  // Public API, e.g. for macros:  game.modules.get("simple-shops-5e").api.openGenerator()
  game.modules.get(MODULE_ID).api = { openGenerator, openShop, openSell };
});

Hooks.once("ready", async () => {
  registerSocket();
  document.addEventListener("click", onDocumentClick, true);
  if (game.users.activeGM?.isSelf) await migrateAndRefresh();
});

/** Add a "Shop Generator" button to the Journal sidebar (GM only). */
Hooks.on("renderJournalDirectory", (app, html) => {
  if (!game.user.isGM) return;
  const el = html instanceof HTMLElement ? html : html?.[0];
  if (!el || el.querySelector(".ss-open-generator")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ss-open-generator";
  button.innerHTML = `<i class="fa-solid fa-store"></i> Shop Generator`;
  button.addEventListener("click", () => openGenerator());
  const target = el.querySelector(".header-actions") ?? el.querySelector(".directory-header");
  if (target) target.append(button);
  else el.prepend(button);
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
