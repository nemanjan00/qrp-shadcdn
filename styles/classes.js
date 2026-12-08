/**
 * styles/classes.js — reading look data (styles/data/<look>.js): a slot's
 * classes in a look, with variant values. No DOM, no qrp: registry builders
 * and tools (tools/styles) use it as is; styles/index.js applies it.
 */

/** The eight looks, in shadcn create's order. */
export const LOOKS = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];

/** `ui`: shadcn's stock components; `reui`: ReUI's primitives. */
export const NAMESPACES = ["ui", "reui"];

export const tokens = (text) => (text ? String(text).split(/\s+/).filter(Boolean) : []);

export const cvaOf = (tables, ns, name) => {
	const found = tables.map((table) => table && table[ns] && table[ns].cva[name]).find(Boolean);

	return found || null;
};

const matches = (expected, value) => (Array.isArray(expected) ? expected.includes(value) : expected === value);

/**
 * A slot entry's classes for a variant choice. `tables` are searched in order
 * for the cva the entry names (a look's data only lists what differs).
 *
 * @param {object[]} tables
 * @param {string} ns "ui" or "reui"
 * @param {{base?: string, cva?: string, props?: object}} entry
 * @param {object} [choice] `{ variant: "outline", size: "sm" }`
 * @returns {string}
 */
export const entryClasses = (tables, ns, entry, choice = {}) => {
	const parts = [];
	const definition = entry.cva ? cvaOf(tables, ns, entry.cva) : null;

	if(definition) {
		const picked = Object.assign({}, definition.defaultVariants, entry.props, choice);
		const variants = definition.variants || {};

		parts.push(definition.base);
		Object.keys(variants).forEach((key) => {
			const value = picked[key];

			if(value !== undefined && value !== null && variants[key][value] !== undefined) {
				parts.push(variants[key][value]);
			}
		});
		(definition.compoundVariants || []).forEach((compound) => {
			const conditions = Object.keys(compound).filter((key) => key !== "class");

			if(conditions.every((key) => matches(compound[key], picked[key]))) {
				parts.push(compound.class);
			}
		});
	}

	if(entry.base) {
		parts.push(entry.base);
	}

	return parts.filter(Boolean).join(" ");
};

/**
 * A look's classes for a slot, for registry builders and tools: what that
 * slot renders in that look, as a class string.
 *
 * @param {object} data a look's data (styles/data/<look>.js)
 * @param {object} base styles/data/base.js
 * @param {string} slot data-slot, e.g. "button", "card-header"; "reui:<slot>"
 *   picks ReUI's namespace for a slot both define (alert, badge)
 * @param {object} [choice] variant values, e.g. `{ variant: "outline", size: "sm" }`
 * @returns {string|null} null when neither the look nor the default has the slot
 */
export const lookClasses = (data, base, slot, choice = {}) => {
	const [ns, name] = slot.startsWith("reui:") ? ["reui", slot.slice(5)] : [null, slot];
	const namespaces = ns ? [ns] : NAMESPACES;
	const hit = namespaces.map((one) => ({ ns: one, entry: data[one].slots[name] || base[one].slots[name] }))
		.find((candidate) => candidate.entry);

	return hit ? entryClasses([data, base], hit.ns, hit.entry, choice) : null;
};
