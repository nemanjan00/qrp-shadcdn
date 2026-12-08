/**
 * utils/style-hook.js — where a look (styles/<look>.js) plugs into part() and
 * variants(). Null until a look is imported, so the default new-york look
 * costs one null check per part. Kept out of utils/index.js so it is not part
 * of the package's public exports; styles/index.js is its only writer.
 */

/**
 * The active look's hook, or null.
 * - `base(slot, classes)` → the look's classes for a part with a fixed base
 * - `variants(slot, choice, base)` → the look's classes for a variants() part
 *   with these variant values, or null when the look leaves the slot alone
 * - `mark(node)` → the node's classes are already the look's
 *
 * @type {{ base: Function, variants: Function, mark: Function }|null}
 */
export let styleHook = null;

/**
 * @param {{ base: Function, variants: Function, mark: Function }|null} hook
 */
export const setStyleHook = (hook) => {
	styleHook = hook || null;
};
