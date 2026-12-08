// The look data for tools that write source, such as a registry builder that
// copies a qrp-shadcdn component into an app with one look's classes inlined.
//
//   import styles from "./tools/styles/index.js";
//   styles.classesFor("nova", "button", { variant: "outline", size: "sm" });
//   styles.classesFor("lyra", "card-header");
//   styles.classesFor("nova", "reui:badge", { variant: "success-light" });
//   styles.classesFor("new-york", "button");   // what qrp-shadcdn renders by default
//
// See README.md for the data's shape and how it is extracted.
import base from "../../styles/data/base.js";
import vega from "../../styles/data/vega.js";
import nova from "../../styles/data/nova.js";
import maia from "../../styles/data/maia.js";
import lyra from "../../styles/data/lyra.js";
import mira from "../../styles/data/mira.js";
import luma from "../../styles/data/luma.js";
import sera from "../../styles/data/sera.js";
import rhea from "../../styles/data/rhea.js";
import { lookClasses, LOOKS, NAMESPACES } from "../../styles/classes.js";

// The default needs no overrides: an empty look over `base`.
const DEFAULT_LOOK = "new-york";
const EMPTY = { look: DEFAULT_LOOK, ui: { slots: {}, cva: {} }, reui: { slots: {}, cva: {} } };
const DATA = { [DEFAULT_LOOK]: EMPTY, vega, nova, maia, lyra, mira, luma, sera, rhea };

const dataFor = (look) => {
	const data = DATA[look];
	if (!data) {
		throw new Error(`unknown look "${look}" (one of ${DEFAULT_LOOK}, ${LOOKS.join(", ")})`);
	}
	return data;
};

const styles = {
	/** The looks with data, qrp-shadcdn's default first. */
	LOOKS: [DEFAULT_LOOK].concat(LOOKS),

	/**
	 * A slot's classes in a look.
	 * @param {string} look "new-york" or one of LOOKS
	 * @param {string} slot data-slot ("button", "card-header"); "reui:<slot>"
	 *   for ReUI's primitive when the stock shadcn one has the same slot
	 * @param {object} [variants] variant values, e.g. `{ variant: "outline", size: "sm" }`;
	 *   omitted ones take the cva's defaults
	 * @returns {string|null} null for a slot no look defines
	 */
	classesFor: (look, slot, variants = {}) => lookClasses(dataFor(look), base, slot, variants),

	/**
	 * A cva definition (base, variants, compoundVariants, defaultVariants) in a look.
	 * @param {string} look
	 * @param {string} name e.g. "buttonVariants"; "reui:badgeVariants" for ReUI's
	 * @returns {object|null}
	 */
	cvaFor: (look, name) => {
		const [ns, cva] = name.startsWith("reui:") ? ["reui", name.slice(5)] : ["ui", name];
		return dataFor(look)[ns].cva[cva] || base[ns].cva[cva] || null;
	},

	/**
	 * Every slot a look defines (its own changes plus the default's), per namespace.
	 * @param {string} look
	 * @returns {{ui: string[], reui: string[]}}
	 */
	slotsOf: (look) => {
		const data = dataFor(look);
		return Object.fromEntries(NAMESPACES.map((ns) => [ns,
			[...new Set(Object.keys(base[ns].slots).concat(Object.keys(data[ns].slots)))].sort()]));
	}
};

export default styles;
