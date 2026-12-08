// A look's classes, written into source: what the registry serves under
// /r/<style>/. The runtime applies a look by data-slot (styles/index.js);
// here the same data (tools/styles, the styles data API) rewrites the class
// strings themselves, so an ejected component is plain source in that look.
//
// What is rewritten, by the kind of file:
// - "ui" (components/, utils/, icons/): every `variants("…", {…})` cva the
//   look changes (base and each variant string), a `part(tag, "slot", "…")`
//   base, and the class strings of an object that sets `"data-slot"`.
// - "reui" (reui/): the same against ReUI's namespace, plus ReUI's per-file
//   swaps (the strings ReUI's own file changes between radix-vega and the
//   look), and stock parts the port copied as radix-vega writes them.
// - "usage" (examples, blocks): they import the package, so the look's module
//   is imported (`styles/<look>.js` restyles every component at runtime) and
//   their own copies of slot strings are swapped where an object names the slot.
//
// A string matches a slot when it is the default's string, or carries
// nearly all of it plus classes of its own (those are kept, as the runtime does).
import babel from "@babel/core";
import base from "../../../../styles/data/base.js";
import vega from "../../../../styles/data/vega.js";
import nova from "../../../../styles/data/nova.js";
import maia from "../../../../styles/data/maia.js";
import lyra from "../../../../styles/data/lyra.js";
import mira from "../../../../styles/data/mira.js";
import luma from "../../../../styles/data/luma.js";
import sera from "../../../../styles/data/sera.js";
import rhea from "../../../../styles/data/rhea.js";
import { LOOKS, tokens } from "../../../../styles/classes.js";
import styles from "../../../styles/index.js";
import source from "../source/index.js";

const DEFAULT_LOOK = "new-york";
const DATA = { vega, nova, maia, lyra, mira, luma, sera, rhea };
// Share of a slot's default classes a string must carry to count as that slot.
const SUPERSET_MATCH = 0.85;
// Fewer classes than this only match exactly.
const MIN_SUPERSET_TOKENS = 3;
// ReUI's swaps applied to examples and blocks anywhere (not only under a
// slot): long strings only, as the runtime does for unslotted elements.
const USAGE_SWAP_TOKENS = 4;
const PACKAGE = "@nemanjan00/qrp-shadcdn";

/**
 * The look a registry style name stands for: "new-york" (also "default",
 * "new-york-v4"), or "<base|radix>-<look>" / "<look>".
 * @param {string} style
 * @returns {string|null}
 */
const lookOf = (style) => {
	if([DEFAULT_LOOK, "new-york-v4", "default"].includes(style)) {
		return DEFAULT_LOOK;
	}
	const name = style.replace(/^(base|radix)-/, "");
	return LOOKS.includes(name) ? name : null;
};

const unique = (list) => Array.from(new Set(list));

/**
 * A string's classes with a slot's default replaced by the look's: the exact
 * string, or one carrying nearly all of the default (its extra classes stay).
 * @returns {string|null} null when `text` is not that slot's string
 */
const swapClasses = (text, from, to) => {
	if(!from || to === undefined || to === null || from === to) {
		return null;
	}
	if(text === from) {
		return to;
	}
	const wanted = tokens(from);
	const present = new Set(tokens(text));
	const shared = wanted.filter((token) => present.has(token)).length;
	if(wanted.length < MIN_SUPERSET_TOKENS || shared < wanted.length * SUPERSET_MATCH) {
		return null;
	}
	const own = tokens(text).filter((token) => !wanted.includes(token));
	return unique(tokens(to).concat(own)).join(" ");
};

/** String-ish nodes a class value is built from: literals, inside cn(…), arrays, conditionals. */
const classLiterals = (node) => {
	if(!node) {
		return [];
	}
	if(node.type === "StringLiteral") {
		return [node];
	}
	if(node.type === "TemplateLiteral" && node.expressions.length === 0) {
		return [node];
	}
	if(node.type === "CallExpression") {
		return node.arguments.flatMap(classLiterals);
	}
	if(node.type === "ArrayExpression") {
		return node.elements.flatMap(classLiterals);
	}
	if(node.type === "LogicalExpression") {
		return classLiterals(node.right);
	}
	if(node.type === "ConditionalExpression") {
		return classLiterals(node.consequent).concat(classLiterals(node.alternate));
	}
	return [];
};

const textOf = (node) => (node.type === "StringLiteral" ? node.value : node.quasis[0].value.cooked);

const keyOf = (property) => {
	if(property.type !== "ObjectProperty" || property.computed) {
		return null;
	}
	return property.key.type === "Identifier" ? property.key.name : property.key.value;
};

const propertyOf = (object, name) => object.properties.find((property) => keyOf(property) === name);

/**
 * Where a slot's default classes may come from: qrp-shadcdn's own (new-york
 * for stock parts, radix-vega for ReUI's) and, for stock parts copied by
 * ReUI's ports, radix-vega's.
 */
const defaultsOf = (ns, slot, withVega) => {
	const own = base[ns].slots[slot] && base[ns].slots[slot].base;
	const copied = withVega && ns === "ui" ? (vega.ui.slots[slot] || {}).base : null;
	return unique([own, copied].filter(Boolean));
};

/**
 * Rewrites a source's class strings into one look.
 * @param {string} code
 * @param {object} options
 * @param {string} options.look "new-york" or one of the eight looks
 * @param {"ui"|"reui"|"usage"} options.kind
 * @param {string} [options.reuiItem] the ReUI primitive a reui/ file belongs to
 *   (its swaps are ReUI's per-file ones)
 * @param {boolean} [options.addImport] "usage" only: import the look's module
 *   (default true; an entry file needs it, the files it imports do not)
 * @returns {{code: string, swapped: string[]}} swapped: "ns:slot" / "cva:name" rewritten
 */
const inline = (code, options) => {
	if(options.look === DEFAULT_LOOK) {
		return { code, swapped: [] };
	}
	const data = DATA[options.look];
	if(!data) {
		throw new Error(`unknown look "${options.look}"`);
	}
	const kind = options.kind;
	const ast = source.parse(code);
	const edits = new Map();
	const swapped = new Set();
	const withVega = kind !== "ui";

	const edit = (node, text, why) => {
		if(edits.has(node.start) || text === textOf(node)) {
			return;
		}
		edits.set(node.start, { start: node.start, end: node.end, text: JSON.stringify(text) });
		swapped.add(why);
	};

	// Which namespace a slot name means in this file.
	const namespacesFor = (slot) => {
		const order = kind === "ui" ? ["ui"] : ["reui", "ui"];
		return order.filter((ns) => base[ns].slots[slot] || data[ns].slots[slot]);
	};

	const swapSlot = (node, slot) => {
		const text = textOf(node);
		namespacesFor(slot).some((ns) => {
			const entry = data[ns].slots[slot];
			if(!entry || entry.base === undefined) {
				return false;
			}
			// A slot drawn by a cva keeps its cva call; only its own classes are here.
			const to = entry.cva ? entry.base : styles.classesFor(options.look, ns === "reui" ? `reui:${slot}` : slot);
			const next = defaultsOf(ns, slot, withVega).map((from) => swapClasses(text, from, to)).find((result) => result !== null);
			if(next === undefined) {
				return false;
			}
			edit(node, next, `${ns}:${slot}`);
			return true;
		});
	};

	// ReUI's per-file swaps: [vega, look, slot?] pairs.
	const pairs = (() => {
		const swaps = data.reui.swaps || {};
		if(kind === "reui") {
			return Object.keys(swaps)
				.filter((key) => options.reuiItem && key.split("/")[0].startsWith(options.reuiItem))
				.flatMap((key) => swaps[key].pairs);
		}
		if(kind === "usage") {
			return Object.values(swaps).flatMap((entry) => entry.pairs).filter((pair) => tokens(pair[0]).length >= USAGE_SWAP_TOKENS);
		}
		return [];
	})();
	// A vega string the look maps two ways is left alone.
	const pairMap = pairs.reduce((map, [from, to]) => {
		if(map.has(from) && map.get(from) !== to) {
			map.set(from, null);
		} else {
			map.set(from, to);
		}
		return map;
	}, new Map());

	const cvaNamespace = kind === "ui" ? "ui" : "reui";

	babel.traverse(ast, {
		CallExpression: (path) => {
			const node = path.node;
			const callee = node.callee.type === "Identifier" ? node.callee.name : null;
			const args = node.arguments;
			if(callee === "variants" && args[0] && path.parent.type === "VariableDeclarator" && path.parent.id.type === "Identifier") {
				const name = path.parent.id.name;
				const ns = [cvaNamespace, "ui"].find((one) => data[one].cva[name]);
				const look = ns ? styles.cvaFor(options.look, ns === "reui" ? `reui:${name}` : name) : null;
				if(!look) {
					return;
				}
				const first = classLiterals(args[0])[0];
				if(first && look.base !== undefined) {
					edit(first, look.base, `cva:${name}`);
				}
				const config = args[1] && args[1].type === "ObjectExpression" ? args[1] : null;
				const groups = config ? propertyOf(config, "variants") : null;
				if(groups && groups.value.type === "ObjectExpression") {
					groups.value.properties.forEach((group) => {
						const options = (look.variants || {})[keyOf(group)];
						if(!options || group.value.type !== "ObjectExpression") {
							return;
						}
						group.value.properties.forEach((option) => {
							const next = options[keyOf(option)];
							const literal = classLiterals(option.value)[0];
							if(next !== undefined && literal && option.value === literal) {
								edit(literal, next, `cva:${name}`);
							}
						});
					});
				}
				return;
			}
			if(callee === "part" && args[1] && args[1].type === "StringLiteral" && args[2]) {
				classLiterals(args[2]).forEach((literal) => swapSlot(literal, args[1].value));
			}
		},
		ObjectExpression: (path) => {
			const slot = propertyOf(path.node, "data-slot");
			const classes = propertyOf(path.node, "class") || propertyOf(path.node, "className");
			if(slot && slot.value.type === "StringLiteral" && classes) {
				classLiterals(classes.value).forEach((literal) => swapSlot(literal, slot.value.value));
			}
		},
		"StringLiteral|TemplateLiteral": (path) => {
			const node = path.node;
			if(node.type === "TemplateLiteral" && node.expressions.length) {
				return;
			}
			if(path.parent.type === "ImportDeclaration" || path.parent.type === "ExportNamedDeclaration" || path.parent.type === "ExportAllDeclaration") {
				return;
			}
			const next = pairMap.get(textOf(node));
			if(next) {
				edit(node, next, "reui:swap");
			}
		}
	});

	const lookImport = kind === "usage" && options.addImport !== false ? lookImportEdit(ast, options.look) : [];

	return {
		code: source.applyEdits(code, Array.from(edits.values()).concat(lookImport)),
		swapped: Array.from(swapped).sort()
	};
};

// `import "@nemanjan00/qrp-shadcdn/styles/<look>.js";` before the first import.
const lookImportEdit = (ast, look) => {
	const first = ast.program.body.find((statement) => statement.type === "ImportDeclaration");
	const at = first ? first.start : 0;
	return [{ start: at, end: at, text: `import "${PACKAGE}/styles/${look}.js";\n` }];
};

/**
 * Slots and cvas a look changes, per namespace: what an ejected tree in that
 * look should have rewritten somewhere (the build reports coverage).
 * @param {string} look
 * @returns {string[]} "ns:slot" and "cva:name"
 */
const changesOf = (look) => {
	if(look === DEFAULT_LOOK) {
		return [];
	}
	const data = DATA[look];
	const slots = ["ui", "reui"].flatMap((ns) => Object.keys(data[ns].slots)
		.filter((slot) => data[ns].slots[slot].base !== undefined && base[ns].slots[slot] && base[ns].slots[slot].base !== undefined && base[ns].slots[slot].base !== data[ns].slots[slot].base)
		.map((slot) => `${ns}:${slot}`));
	const cvas = ["ui", "reui"].flatMap((ns) => Object.keys(data[ns].cva).map((name) => `cva:${name}`));
	return unique(slots.concat(cvas)).sort();
};

const looks = {
	DEFAULT_LOOK,
	LOOKS: [DEFAULT_LOOK].concat(LOOKS),
	lookOf,
	inline,
	changesOf,
	swapClasses
};

export default looks;
