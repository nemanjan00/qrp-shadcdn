// Which ReUI look a run compares against. By default the oracle is ReUI's
// radix-vega build (reference/) and the qrp side renders qrp-shadcdn's
// default new-york look, as it always has. With REUI_STYLE=<look> the qrp host
// applies that look (styles/<look>.js + .css) and the reference is the React
// app installed in that style (reference-<look>/, made by bin/look-reference.js;
// reference/ itself for vega). REUI_REFERENCE overrides the reference folder.
// Each look keeps its own runs and reports under snapshots/looks/<look>/.
import { join } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const LOOKS = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];
// The look reference/ is installed in.
const REFERENCE_LOOK = "vega";

const name = process.env.REUI_STYLE || null;

if (name && !LOOKS.includes(name)) {
	throw new Error(`REUI_STYLE: unknown look "${name}" (one of ${LOOKS.join(", ")})`);
}

const defaultReference = !name || name === REFERENCE_LOOK ? "reference" : `reference-${name}`;

const look = {
	LOOKS,
	REFERENCE_LOOK,
	/** The look the qrp host applies, null for qrp-shadcdn's default (new-york). */
	name,
	/** The React reference app's folder. */
	reference: process.env.REUI_REFERENCE || join(ROOT, defaultReference),
	/** Where runs, diffs and reports go. */
	snapshots: name ? join(ROOT, "snapshots/looks", name) : join(ROOT, "snapshots"),
	/** @param {string} one @returns {string} the reference folder made for a look */
	referenceFor: (one) => join(ROOT, one === REFERENCE_LOOK ? "reference" : `reference-${one}`)
};

export default look;
