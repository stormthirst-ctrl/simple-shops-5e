# Changelog

## 1.3.1
- Quantity boxes now have − and + buttons (Shift-click for 10 at a time), as well as typing a number. Applies to buying, the shopping cart, selling, adding stock, Manage Shop Stock and the generator's item count.

## 1.3.0
- Drag and drop: the GM can drag any item from the Items sidebar, a compendium or a character sheet onto a shop journal to stock it, choosing quantity and price. Dropping an item the shop already has adds to its stock.
- New **Manage Shop Stock** window: change quantities and prices, remove goods, and edit, add or remove services. Items can be dropped onto it too. Open it from the Journal sidebar or the shop journal's header menu.

## 1.2.0
- Shopkeepers now have an ancestry (human, dwarf, elf, halfling, gnome, half-orc, tiefling), each with its own name lists. Choose one in the generator or leave it on Random. The journal shows it, e.g. "kept by Brenna Granitebrow (dwarf)".
- Many more shop names, from several patterns: "Thorne's Alehouse", "The Rusty Anchor", "The Hammer & Tongs", "The Copper Moon Enchantments" and more, with words to suit each shop type.
- All names are original. Edit them in `scripts/config.js` (ANCESTRIES, SHOP_NAME_PATTERNS, SHOP_WORDS, SHOP_ADJECTIVES, SHOP_NOUNS).

## 1.1.0
- Selling: players can sell items to shops from the new **Sell items** button.
- Each shop has a **Buys from players** setting (not buying / items like those it sells / anything of value) and a **Pays (% of value)** setting, default 50%. Inns and service counters don't buy by default.
- Items sold to a shop go onto its shelves at the shop's normal markup.
- Regenerating a shop can now **keep its current stock** and only change its settings.
- Fixed: an item bought back from a shop could stack onto an unrelated item of the same type.

## 1.0.0
- First release.
- Shop Generator: Inn, Potion Shop, Weapons, General Store and more; regenerate existing shops; any Item compendium, world items or Items folder as sources; magic item controls.
- Buy straight from the shop journal, or with a shopping cart. Automatic payment with change, inventory and stock updates, receipts.
- Services (rooms, meals, drinks…) that cost money without touching inventories.
- Purchases are processed by the GM's game, so players don't need edit rights on shops (optional "no GM online" mode).
- Shops made with the earlier Shop Generator macro are converted automatically.
