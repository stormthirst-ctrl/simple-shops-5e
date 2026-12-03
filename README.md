# Simple Shops 5e

Random shops, inns and service counters for **D&D 5e** in Foundry VTT, with buying built into the shop journal.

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

## Adding and editing stock (GM)

- **Drag and drop:** drag any item from the Items sidebar, a compendium or a character sheet onto an open shop journal. Choose a quantity and price (pre-filled with the book price times the shop's markup). If the shop already stocks it, the quantity is added.
- **Manage Shop Stock:** from the Journal sidebar button or the shop journal's header menu. Edit quantities and prices, remove goods, and edit, add or remove services. You can drop items onto this window too.

## Selling

Shops that are buying show a **Sell items** button. Players pick a character, see every item that shop will take with its offer, choose quantities and sell. Coins go straight onto their sheet, and the items go onto the shop's shelves at its normal markup. Magic items with no listed price are valued by rarity. Equipped items can be sold, after a confirmation.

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
```

## Customising

Shop types, inn menus, services, prices, shopkeeper name lists (by ancestry) and shop-name patterns live in `scripts/config.js`. Each shop type has a filter (which items it sells) and an optional list of services.

## Licence

MIT. See [LICENSE](LICENSE).
