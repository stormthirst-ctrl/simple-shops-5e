# Simple Shops 5e

Random shops, inns and service counters for **D&D 5e** in Foundry VTT, with buying built into the shop journal.

> **AI-generated module: use at your own discretion.**
> This module's code, text and default portraits were made with the help of generative AI. Because of that, it is not eligible for Foundry VTT's official package listing under Foundry's [AI Content Policy](https://foundryvtt.com/article/ai-policy), and it is shared here instead, free, for anyone who wants it. It was built for my own games and is provided as-is, with no guarantee it will work in yours. Please try it in a test world or back up your world before using it in a live game.

- Players click **Buy** next to anything in a shop journal (or **Browse & buy** for a full shopping cart).
- Coins come off their sheet automatically, with change given. Items go into their inventory, and the shop's stock goes down.
- **Services** like a night at the inn, a meal or a round of drinks cost money but never add or remove items.
- Players can **sell** unwanted loot to shops that are buying, at a percentage of its value you choose (50% by default).
- A receipt is whispered to the GM and the buyer.
- Free, no dependencies, no other modules required.

## Requirements

- Foundry VTT v13 or v14
- dnd5e system 5.x or 6.x (built and tested with the 2014 "legacy" rules; works with any Item compendium)

## Installing

In Foundry: **Add-on Modules > Install Module**, paste this manifest URL and click Install:

```
https://github.com/stormthirst-ctrl/simple-shops-5e/releases/latest/download/module.json
```

Then enable **Simple Shops 5e** in your world.

## Making a shop (GM)

Open the **Journal** sidebar and click **Shop Generator**. Choose:

| Setting | What it does |
| --- | --- |
| Shop | **New shop**, or **Regenerate** an existing one (restocks it in place; its settings are pre-filled) |
| Keep current stock | When regenerating, keep the goods and services and only change the settings |
| Shop type | Inn, Potions, Weapons, General Store, plus more types (Blacksmith, Alchemist, Magic Emporium…) |
| Number of things offered | Items on the shelves, or for the Inn, things on the menu |
| Shop name / Shopkeeper | Leave blank for random |
| Shopkeeper ancestry | Random (weighted, mostly human) or a specific ancestry, shown in the shop journal |
| Shopkeeper portrait | Blank for a random one from your portrait folders, or pick an image; or tick No portrait |
| Price markup | 100% = book price. Each item also varies by up to ±10% |
| Open for business | Closed shops are hidden from players |
| Players can buy without a GM online | See *How buying works* below |
| Buys from players | **Not buying**, **Items like those it sells** (a weapon shop buys weapons, a potion shop buys potions) or **Anything of value**. Inns and service counters default to not buying |
| Pays (% of value) | What the shop pays for items players sell. Default 50% |
| Allow magic items / chance / highest rarity | Control magic stock (the Potion Shop always favours potions) |
| Include unpriced items | Homebrew items with no price get a price by rarity, or 1 gp |
| Extra services | One per line: `Name \| price \| heading`, e.g. `Hot bath \| 3 cp \| Lodging` |
| Item sources | Any Item compendium, your whole Items sidebar, or a single Items folder. Choices are remembered |

Shops are saved as journal entries in a **Shops** folder. Show them to players like any other journal.

## Shopkeeper portraits

Each shop can show a portrait of its shopkeeper at the top of the page. The module comes with a set of default portraits, and you can add your own. Your images are always used first; the defaults fill in when your folders have nothing suitable (turn this off in the settings).

1. In the Shop Generator, click **Create portrait folders**. This makes `shop-portraits/` in your Foundry Data folder, with a subfolder for each ancestry (`human`, `dwarf`, `elf`, `halfling`, `gnome`, `half-orc`, `tiefling`) and each shop type (`inn`, `potions`, `weapons`, `general`…).
2. Put images in them. Each ancestry folder also has subfolders for the main shop types (`dwarf/inn/`, `dwarf/potions/` …) for the best match; add others the same way if you like.
3. New shops pick a random portrait from the most specific folder that has images: `<ancestry>/<type>`, then `<ancestry>`, then `<type>`, then `shop-portraits/` itself.

You can also choose any image with the file browser (generator or Manage Shop Stock), or tick **No portrait**. The folder is set in **Configure Settings → Simple Shops 5e**; leave it blank to turn random portraits off.

### About the default portraits

The default portraits in the `portraits/` folder were generated with Co-Pilot and ChatGPT, and Stable Diffusion.

To the extent that any copyright or similar rights exist in them, the author dedicates them to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). You may use, copy, modify and share them for any purpose, commercial or not, without asking permission or giving credit. This applies to the portraits only; the module's code is under the MIT licence.

## Adding and editing stock (GM)

- **Drag and drop:** drag any item from the Items sidebar or a compendium onto an open shop journal. (Dragging from a character sheet asks whether to sell it for that character or just stock the shop.) Choose a quantity and price (pre-filled with the book price times the shop's markup). If the shop already stocks it, the quantity is added.
- **On the shop page:** GMs see − / + buttons beside each item's stock (Shift-click for 10). Sold-out items stay visible to GMs, faded, so they can be restocked. Players see none of this.
- **Manage Shop Stock:** from the Journal sidebar button or the shop journal's header menu. Edit quantities and prices, remove goods, and edit, add or remove services. You can drop items onto this window too.

## Shop Ledger (GM)

Every purchase and sale is recorded, including services like rooms and drinks: when, which shop, which character (and player), what, how many and the total. Open **Shop Ledger** from the Journal sidebar or a shop journal's header menu, filter by shop, character, or purchases/sales, and see the totals spent and received. Each shop keeps its most recent 1,000 entries. Pick a shop in the filter to clear its ledger.

## Selling

**Drag to sell:** drag an item from your character sheet onto a shop journal. You'll see the shop's offer and choose how many to sell before anything happens.

Shops that are buying also show a **Sell items** button. Players pick a character, see every item that shop will take with its offer, choose quantities and sell. Coins go straight onto their sheet, and the items go onto the shop's shelves at its normal markup. Magic items with no listed price are valued by rarity. Equipped items can be sold, after a confirmation.

## How buying and selling work

By default players get **Observer** permission on a shop. When they buy or sell, the module asks the GM's game to carry out the sale, so **a GM must be logged in**. Players can't edit the shop.

If you tick **Players can buy without a GM online**, players get **Owner** permission on that shop so their own game can update it. This works with no GM online, but players could edit the journal by hand.

## For macro users

```js
game.modules.get("simple-shops-5e").api.openGenerator();     // GM: open the generator
game.modules.get("simple-shops-5e").api.openShop();          // pick an open shop and browse
game.modules.get("simple-shops-5e").api.openShop("Shop Name"); // open a specific shop
game.modules.get("simple-shops-5e").api.openSell("Shop Name"); // sell to a specific shop
game.modules.get("simple-shops-5e").api.openManager("Shop Name"); // GM: manage a shop's stock
game.modules.get("simple-shops-5e").api.openLedger();           // GM: open the Shop Ledger
```

## Customising

Shop types, inn menus, services, prices, shopkeeper name lists (by ancestry) and shop-name patterns live in `scripts/config.js`. Each shop type has a filter (which items it sells) and an optional list of services.

## Licence

Code: MIT. See [LICENSE](LICENSE).
Default portraits: CC0 1.0 (public domain dedication). See *About the default portraits*.
