import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import store from "../store/index.js";

// Share of differing pixels: above SOFT is reported, above HARD fails. Stock
// shadcn parts keep new-york v4 styling, so small drift is expected.
const PIXEL_SOFT = 0.005;
const PIXEL_HARD = 0.03;
const PIXEL_THRESHOLD = 0.15;
// Attributes that carry meaning on both sides. Other data-* are framework detail.
const STRICT_DATA = ["data-slot", "data-state", "data-orientation", "data-disabled", "data-variant", "data-size", "data-side", "data-align", "data-invalid"];
// Base UI state attributes, folded into Radix-style data-state, which qrp-shadcdn uses.
const STATE_ATTRIBUTES = {
	"data-open": "open",
	"data-popup-open": "open",
	"data-closed": "closed",
	"data-checked": "checked",
	"data-unchecked": "unchecked",
	"data-pressed": "on"
};

/**
 * Slots ReUI itself defines. Their class strings must match verbatim; stock
 * shadcn slots keep qrp-shadcdn's own (new-york v4) classes.
 */
const loadReuiSlots = () => {
	const dir = join(store.paths.ROOT, "reference/src/components/reui");
	return readdir(dir, { recursive: true })
		.then((files) => Promise.all(files.filter((file) => file.endsWith(".tsx")).map((file) => readFile(join(dir, file), "utf8"))))
		.then((sources) => new Set(sources.flatMap((source) => Array.from(source.matchAll(/data-slot="([^"]+)"/g), (match) => match[1]))));
};

// Elements focusable without a tabindex: an explicit tabindex="0" on them is a no-op.
const NATIVELY_FOCUSABLE = ["button", "input", "select", "textarea", "a"];
// Present on one side only is fine (qrp-shadcdn always writes them); compared when both have them.
const IF_BOTH = ["data-variant", "data-size"];

const canonicalAttributes = (tag, attributes) => {
	const map = Object.fromEntries(attributes.filter(([name, value]) => {
		return !(name === "tabindex" && value === "0" && NATIVELY_FOCUSABLE.includes(tag));
	}));
	const state = Object.keys(STATE_ATTRIBUTES).find((name) => name in map);
	const withState = state && !map["data-state"]
		? { ...map, "data-state": STATE_ATTRIBUTES[state] }
		: map;
	return Object.fromEntries(Object.entries(withState).filter(([name]) => {
		return !name.startsWith("data-") || STRICT_DATA.includes(name);
	}));
};

const label = (node) => {
	if (node.text !== undefined) {
		return `"${node.text}"`;
	}
	const slot = (node.attributes.find(([name]) => name === "data-slot") || [])[1];
	return slot ? `${node.tag}[${slot}]` : node.tag;
};

/**
 * Walks both trees in order and lists every difference with its path.
 * @param {object} options
 * @param {Set<string>} options.reuiSlots
 */
const diffNodes = (expected, actual, path, options) => {
	if (!expected || !actual) {
		return [{ kind: "structure", path, expected: expected ? label(expected) : "(none)", actual: actual ? label(actual) : "(none)" }];
	}
	const here = `${path}/${label(expected)}`;
	if (expected.text !== undefined || actual.text !== undefined) {
		return expected.text === actual.text
			? []
			: [{ kind: "text", path: here, expected: label(expected), actual: label(actual) }];
	}
	if (expected.tag !== actual.tag) {
		return [{ kind: "structure", path: here, expected: label(expected), actual: label(actual) }];
	}
	const expectedAttributes = canonicalAttributes(expected.tag, expected.attributes);
	const actualAttributes = canonicalAttributes(actual.tag, actual.attributes);
	const attributeDiffs = Array.from(new Set([...Object.keys(expectedAttributes), ...Object.keys(actualAttributes)]))
		.filter((name) => expectedAttributes[name] !== actualAttributes[name])
		.filter((name) => !IF_BOTH.includes(name) || (name in expectedAttributes && name in actualAttributes))
		.map((name) => ({ kind: "attribute", path: here, name, expected: expectedAttributes[name], actual: actualAttributes[name] }));

	const slot = expectedAttributes["data-slot"];
	// Unslotted nodes come from the example itself; ReUI slots from ReUI primitives.
	const strictClasses = !slot || options.reuiSlots.has(slot);
	const missing = expected.classes.filter((name) => !actual.classes.includes(name));
	const extra = actual.classes.filter((name) => !expected.classes.includes(name));
	const classDiffs = (missing.length || extra.length) && expected.tag !== "svg"
		? [{ kind: strictClasses ? "class" : "shadcn-class", path: here, missing, extra }]
		: [];
	const iconDiffs = expected.tag === "svg"
		? lucideDiff(expected, actual, here)
		: [];
	const focusDiffs = Boolean(expected.focused) === Boolean(actual.focused)
		? []
		: [{ kind: "focus", path: here, expected: Boolean(expected.focused), actual: Boolean(actual.focused) }];

	const expectedChildren = expected.children || [];
	const actualChildren = actual.children || [];
	const childDiffs = Array.from({ length: Math.max(expectedChildren.length, actualChildren.length) }, (_, index) => {
		return diffNodes(expectedChildren[index], actualChildren[index], here, options);
	}).flat();
	return [...attributeDiffs, ...classDiffs, ...iconDiffs, ...focusDiffs, ...childDiffs];
};

// Icons only need the same lucide glyph and the classes the example put on them.
const lucideDiff = (expected, actual, path) => {
	const glyph = (node) => node.classes.find((name) => name.startsWith("lucide-")) || null;
	const own = (node) => node.classes.filter((name) => name !== "lucide" && !name.startsWith("lucide-"));
	const missing = own(expected).filter((name) => !own(actual).includes(name));
	return [
		...(glyph(expected) === glyph(actual) ? [] : [{ kind: "icon", path, expected: glyph(expected), actual: glyph(actual) }]),
		...(missing.length ? [{ kind: "class", path, missing, extra: [] }] : [])
	];
};

const pixelDiff = (expectedPng, actualPng) => {
	const expected = PNG.sync.read(expectedPng);
	const actual = PNG.sync.read(actualPng);
	if (expected.width !== actual.width || expected.height !== actual.height) {
		return { ratio: 1, image: null };
	}
	const output = new PNG({ width: expected.width, height: expected.height });
	const count = pixelmatch(expected.data, actual.data, output.data, expected.width, expected.height, { threshold: PIXEL_THRESHOLD });
	return { ratio: count / (expected.width * expected.height), image: PNG.sync.write(output) };
};

// Kinds that fail a comparison. "shadcn-class" and "visual-drift" are reported only.
const FAILING = ["structure", "text", "attribute", "class", "icon", "focus", "errors", "states", "visual"];

const diff = {
	loadReuiSlots,

	/**
	 * Compares a qrp run against the reference run of the same example.
	 * @returns {{name: string, pass: boolean, states: Array<{index: number, diffs: object[], pixelRatio: number, diffImage: Buffer|null}>, errors: string[]}}
	 */
	compareRuns: (reference, port, reuiSlots) => {
		const options = { reuiSlots };
		const stateCountDiff = reference.states.length === port.states.length
			? []
			: [{ kind: "states", expected: reference.states.length, actual: port.states.length }];
		const states = reference.states.map((expected, index) => {
			const actual = port.states[index];
			if (!actual) {
				return { index, diffs: [], pixelRatio: 1, diffImage: null };
			}
			const domDiffs = [
				...diffNodes({ tag: "root", classes: [], attributes: [], children: expected.dom.tree }, { tag: "root", classes: [], attributes: [], children: actual.dom.tree }, "", options),
				...diffNodes({ tag: "portals", classes: [], attributes: [], children: expected.dom.portals }, { tag: "portals", classes: [], attributes: [], children: actual.dom.portals }, "", options)
			];
			const pixels = pixelDiff(expected.screenshot, actual.screenshot);
			const ratio = Number(pixels.ratio.toFixed(4));
			const visual = (() => {
				if (pixels.ratio > PIXEL_HARD) {
					return [{ kind: "visual", ratio }];
				}
				if (pixels.ratio > PIXEL_SOFT) {
					return [{ kind: "visual-drift", ratio }];
				}
				return [];
			})();
			return { index, step: expected.step, diffs: [...domDiffs, ...visual], pixelRatio: pixels.ratio, diffImage: pixels.image };
		});
		const errors = port.errors.length ? [{ kind: "errors", messages: port.errors }] : [];
		const all = [...stateCountDiff, ...errors, ...states.flatMap((state) => state.diffs)];
		return {
			name: reference.name,
			pass: !all.some((entry) => FAILING.includes(entry.kind)),
			summary: all.reduce((counts, entry) => ({ ...counts, [entry.kind]: (counts[entry.kind] || 0) + 1 }), {}),
			stateCountDiff,
			errors: port.errors,
			referenceErrors: reference.errors,
			states
		};
	}
};

export default diff;
