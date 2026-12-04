# Default shopkeeper portraits

These images ship with the module and are used when a GM's own portrait folders have nothing suitable.

Put images in the folder that fits them (any of .webp, .png, .jpg, .gif, .avif, .svg):

- `portraits/<ancestry>/` – shopkeepers of that ancestry (`human`, `dwarf`, `elf`, `halfling`, `gnome`, `half-orc`, `tiefling`)
- `portraits/<shop type>/` – any shopkeeper of that kind of shop (`inn`, `potions`, `weapons`, `general`, …)
- `portraits/<ancestry>/<shop type>/` – the most specific match (for example `dwarf/inn/`). Folders exist for the four main shop types (inn, potions, weapons, general); add others the same way if you like
- `portraits/` itself – anyone

A portrait is picked at random from the most specific folder that has images.
Square or portrait-shaped images around 400×500 px work well. .webp keeps the module small.

The README.md files in each folder only keep the folders in place on GitHub; they can stay.
