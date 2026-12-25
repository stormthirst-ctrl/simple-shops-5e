# Changelog

## 1.8.1
- Fixed: items created or edited in dnd5e 6.x were treated as non-magical when stocking a shop from a compendium, so **Highest rarity** and **Allow magic items** ignored them.
- Potion Shops and Alchemists can stock and buy everything made with Simple Alchemy 5e, including salves, oils and bombs.

## 1.8.0
- New **Shop Ledger** (GM only): a record of every purchase and sale, including services, with date and time, shop, character, player, items and totals. Filter by shop, character, or purchases/sales, with running totals. Open it from the Journal sidebar or a shop journal's header menu. Each shop keeps its last 1,000 entries; a shop's ledger can be cleared.

## 1.7.1
- README and module description now state that the module was made with generative AI (so it isn't on Foundry's official listing) and that it's provided as-is: use at your own discretion.

## 1.7.0
- GM-only − / + buttons beside each item's stock on the shop page: one click changes the quantity (Shift-click: 10). Players don't see them.
- Sold-out items stay visible to the GM (faded, marked "Sold out") so they can be restocked from the page. Players still don't see them.

## 1.6.2
- Fixed: shops generated before any portrait images existed were treated as "No portrait" and never got one. "No portrait" is now stored separately.
- When the GM loads the world, shops without a portrait (and not set to "No portrait") get one from the portrait folders.
- New check: `game.modules.get("simple-shops-5e").api.checkPortraits()` lists the portrait folders Foundry can see and how many images are in each.

## 1.6.1
- Portrait folders now include ancestry + shop type subfolders (e.g. `dwarf/inn`) for the four main shop types, both in the module's defaults and in "Create portrait folders".

## 1.6.0
- Default shopkeeper portraits ship with the module (in `portraits/`, same folder layout) and are used when your own portrait folders have nothing suitable.
- New setting: "Use the module's default portraits" (on by default).

## 1.5.0
- Shopkeeper portraits at the top of each shop page.
- Random portraits from your own image folders, matched to the shopkeeper's ancestry and the shop type (most specific folder first: `dwarf/inn`, then `dwarf`, then `inn`, then the main folder).
- "Create portrait folders" link in the Shop Generator sets up one folder per ancestry and shop type.
- Choose any image with the file browser, or tick "No portrait", in the generator or Manage Shop Stock.
- New world setting: Shopkeeper portrait folder (default `shop-portraits`; blank turns random portraits off).

## 1.4.0
- Drag to sell: players can drag an item from their character sheet onto a shop journal. A confirmation shows the shop's offer, lets them choose how many, and shows the total before selling. Items the shop won't buy are refused with the reason.
- When the GM drags an item from a character sheet onto a shop, they choose between selling it for that character or just stocking the shop.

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
