/**
 * Shopkeeper portraits: random images from a folder structure in your Foundry Data folder.
 *
 *   shop-portraits/            any shopkeeper
 *     dwarf/                   any dwarf shopkeeper
 *       inn/                   dwarf innkeepers (created for the main shop types; add others as needed)
 *     inn/                     any innkeeper
 *     ...
 * The most specific folder that contains images wins:
 *   <ancestry>/<type>  →  <ancestry>  →  <type>  →  the main folder.
 */
import { ANCESTRIES, SHOPS, MENU } from "./config.js";
import { MODULE_ID, pick } from "./utils.js";

const IMAGE = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

/** Foundry's FilePicker class (v13+ namespaced, older global). */
export const FilePickerImpl = () => foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;

/** Folder name for an ancestry or shop-type key, e.g. halfOrc → half-orc. */
export const folderName = key => String(key).replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);

export const portraitBase = () => String(game.settings.get(MODULE_ID, "portraitFolder") ?? "").trim().replace(/\/+$/, "");

export function registerPortraitSetting() {
  game.settings.register(MODULE_ID, "portraitFolder", {
    name: "Shopkeeper portrait folder",
    hint: "Folder in your Foundry Data folder with shopkeeper portraits, in subfolders by ancestry (dwarf, elf…) and shop type (inn, potions…). Use the Shop Generator's \"Create portrait folders\" link to set it up. Leave blank to turn random portraits off.",
    scope: "world",
    config: true,
    type: String,
    default: "shop-portraits",
    filePicker: "folder"
  });
  game.settings.register(MODULE_ID, "useDefaultPortraits", {
    name: "Use the module's default portraits",
    hint: "When your own portrait folders have no suitable image, use one of the portraits that come with the module.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
}

/** Default portraits shipped inside the module (same folder layout). */
export const DEFAULT_PORTRAITS = `modules/${MODULE_ID}/portraits`;

/**
 * A random portrait for an ancestry and shop type, or null if none are found.
 * Your own portrait folder is searched first; the module's default portraits are the fallback.
 */
export async function randomPortrait(ancestry, type) {
  const a = ancestry && ANCESTRIES[ancestry] ? folderName(ancestry) : null;
  const t = type ? folderName(type) : null;
  const layout = base => [a && t && `${base}/${a}/${t}`, a && `${base}/${a}`, t && `${base}/${t}`, base].filter(Boolean);
  const base = portraitBase();
  const dirs = [...(base ? layout(base) : []), ...(game.settings.get(MODULE_ID, "useDefaultPortraits") ? layout(DEFAULT_PORTRAITS) : [])];
  for (const dir of dirs) {
    try {
      const result = await FilePickerImpl().browse("data", dir);
      const images = (result?.files ?? []).filter(f => IMAGE.test(f));
      if (images.length) return pick(images);
    } catch { /* folder doesn't exist: try the next one */ }
  }
  return null;
}

/** Create the portrait folder structure (GM). Existing folders are left alone. */
export async function createPortraitFolders() {
  if (!game.user.isGM) return;
  const base = portraitBase() || "shop-portraits";
  const FP = FilePickerImpl();
  // Ancestry folders, each with a subfolder per main shop type (e.g. dwarf/inn), plus a folder per shop type.
  const anc = Object.keys(ANCESTRIES).map(folderName);
  const paths = [
    base,
    ...anc.flatMap(a => [`${base}/${a}`, ...MENU.map(t => `${base}/${a}/${folderName(t)}`)]),
    ...Object.keys(SHOPS).map(k => `${base}/${folderName(k)}`)
  ];
  let made = 0;
  for (const p of paths) {
    try { await FP.createDirectory("data", p); made++; }
    catch { /* already exists */ }
  }
  if (!portraitBase()) await game.settings.set(MODULE_ID, "portraitFolder", base);
  ui.notifications.info(made
    ? `Created ${made} portrait folders in "${base}". Add images to them in your Foundry Data folder.`
    : `The portrait folders in "${base}" already exist.`);
}

/** Open Foundry's image picker and put the chosen path into an input. */
export function browseImage(input) {
  const FP = FilePickerImpl();
  new FP({
    type: "image",
    current: input.value || portraitBase(),
    callback: path => { input.value = path; input.dispatchEvent(new Event("change", { bubbles: true })); }
  }).render(true);
}

/** HTML for a portrait field with a browse button and a "no portrait" option. */
export const portraitField = (value = "", none = false) => `
  <div class="form-group"><label>Shopkeeper portrait</label>
    <div class="form-fields">
      <input type="text" name="portrait" value="${String(value ?? "").replace(/"/g, "&quot;")}" placeholder="Blank = random from your portrait folders">
      <button type="button" class="ss-browse-image" title="Choose an image" aria-label="Choose an image"><i class="fa-solid fa-file-image"></i></button>
    </div>
  </div>
  <div class="form-group"><label>No portrait</label><input type="checkbox" name="noPortrait" ${none ? "checked" : ""}></div>`;

/** Wire up the browse button in a dialog. */
export function wirePortraitField(el) {
  const button = el?.querySelector(".ss-browse-image");
  const input = el?.querySelector('input[name="portrait"]');
  if (button && input) button.addEventListener("click", ev => { ev.preventDefault(); browseImage(input); });
}
