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

const isStatic = (node) => node.type === "StringLiteral" || (node.type === "TemplateLiteral" && node.expressions.length === 0);

const textOf = (node) => (node.type === "StringLiteral" ? node.value : node.quasis[0].value.cooked);

/** `["a b", "c"].join(" ")` of static strings: one class string. */
const joinedText = (node) => {
	const callee = node.callee;
	const isJoin = node.type === "CallExpression" && callee.type === "MemberExpression" && !callee.computed
		&& callee.property.name === "join" && callee.object.type === "ArrayExpression"
		&& node.arguments.length === 1 && isStatic(node.arguments[0]) && textOf(node.arguments[0]) === " ";
	if(!isJoin || !callee.object.elements.every((element) => element && isStatic(element))) {
		return null;
	}
	return callee.object.elements.map(textOf).join(" ");
};

/**
 * The class strings a class value is built from, each as a target to
 * rewrite: a literal, a static `[…].join(" ")`, and through a `const` the
 * value it names (`via` is then the identifier, to rewrite at the use when
 * the const's other uses want other classes). Looks inside cn(…), arrays,
 * `a && "…"` and conditionals.
 * @param {object} node
 * @param {object} scope Babel scope the node is in
 * @returns {Array<{start: number, end: number, text: string, via?: object}>}
 */
const classTargets = (node, scope, seen = new Set()) => {
	if(!node) {
		return [];
	}
	if(isStatic(node)) {
		return [{ start: node.start, end: node.end, text: textOf(node) }];
	}
	if(node.type === "CallExpression") {
		const joined = joinedText(node);
		if(joined !== null) {
			return [{ start: node.start, end: node.end, text: joined }];
		}
		return node.arguments.flatMap((argument) => classTargets(argument, scope, seen));
	}
	if(node.type === "ArrayExpression") {
		return node.elements.flatMap((element) => classTargets(element, scope, seen));
	}
	if(node.type === "LogicalExpression") {
		return classTargets(node.right, scope, seen);
	}
	if(node.type === "ConditionalExpression") {
		return classTargets(node.consequent, scope, seen).concat(classTargets(node.alternate, scope, seen));
	}
	if(node.type === "Identifier" && scope && !seen.has(node.name)) {
		const binding = scope.getBinding(node.name);
		const declarator = binding && binding.constant && binding.path.isVariableDeclarator() ? binding.path.node : null;
		if(!declarator || !declarator.init) {
			return [];
		}
		const inner = classTargets(declarator.init, binding.path.scope, new Set(seen).add(node.name));
		// A single string can be rewritten where it is used instead.
		return inner.length === 1 ? [Object.assign({}, inner[0], { via: node })] : inner;
	}
	return [];
};

const keyOf = (property) => {
	if(property.type !== "ObjectProperty" || property.computed) {
		return null;
	}
	return property.key.type === "Identifier" ? property.key.name : property.key.value;
};

const propertyOf = (object, name) => object.properties.find((property) => keyOf(property) === name);

const kebab = (name) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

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

/** The classes a slot has in a look, as its source writes them (a cva slot: its own classes only). */
const lookClassesOf = (look, data, ns, slot) => {
	const entry = data[ns].slots[slot];
	if(!entry || entry.base === undefined) {
		return null;
	}
	return entry.cva ? entry.base : styles.classesFor(look, ns === "reui" ? `reui:${slot}` : slot);
};

/**
 * Every slot's default string → its classes in the look, for strings no
 * slot names in the source (kept in a const, handed to a factory…). A
 * default two slots share is left out when the look splits them.
 */
/**
 * Placement defaults a look changes from new-york for a stock popup content
 * (styles/index.js applies the same at runtime).
 * @returns {object} e.g. `{ align: "start" }`, empty when unchanged
 */
const placementChanges = (data, slot) => {
	const own = (data.ui.slots[slot] || {}).placement || {};
	const fallback = (base.ui.slots[slot] || {}).placement || {};
	return Object.fromEntries(Object.keys(own).filter((key) => own[key] !== fallback[key]).map((key) => [key, own[key]]));
};

const exactMaps = new Map();
const exactMapOf = (look, data, namespaces, withVega) => {
	const key = `${look}:${namespaces.join(",")}:${withVega}`;
	if(!exactMaps.has(key)) {
		const map = namespaces.reduce((all, ns) => Object.keys(base[ns].slots).reduce((acc, slot) => {
			const to = lookClassesOf(look, data, ns, slot);
			if(to === null) {
				return acc;
			}
			defaultsOf(ns, slot, withVega).filter((from) => tokens(from).length >= MIN_SUPERSET_TOKENS && from !== to).forEach((from) => {
				if(acc.has(from) && acc.get(from).to !== to) {
					acc.set(from, { to: null });
				} else if(!acc.has(from)) {
					acc.set(from, { to, why: `${ns}:${slot}` });
				}
			});
			return acc;
		}, all), new Map());
		exactMaps.set(key, map);
	}
	return exactMaps.get(key);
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
	const withVega = kind !== "ui";
	// What each target should read in the look, by its start offset.
	const wanted = new Map();
	// Static strings anywhere in the file, for the exact-default pass.
	const strays = [];

	const want = (target, text, why) => {
		const current = wanted.get(target.start);
		if(!current) {
			wanted.set(target.start, { start: target.start, end: target.end, text, original: target.text, why });
			return;
		}
		if(current.text === text) {
			return;
		}
		// A const two slots use differently: rewrite this use instead.
		const via = target.via;
		if(via && !wanted.has(via.start)) {
			wanted.set(via.start, { start: via.start, end: via.end, text, original: null, why });
		}
	};

	// Which namespace a slot name means in this file.
	const namespacesFor = (slot) => {
		const order = kind === "ui" ? ["ui"] : ["reui", "ui"];
		return order.filter((ns) => base[ns].slots[slot] || data[ns].slots[slot]);
	};

	const swapSlot = (target, slot) => {
		namespacesFor(slot).some((ns) => {
			const to = lookClassesOf(options.look, data, ns, slot);
			if(to === null) {
				return false;
			}
			const next = defaultsOf(ns, slot, withVega).map((from) => (from === to && target.text === from ? to : swapClasses(target.text, from, to))).find((result) => result !== null);
			if(next === undefined) {
				return false;
			}
			want(target, next, `${ns}:${slot}`);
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

	const swapCva = (path, name) => {
		const args = path.node.arguments;
		const ns = [cvaNamespace, "ui"].find((one) => data[one].cva[name]);
		const look = ns ? styles.cvaFor(options.look, ns === "reui" ? `reui:${name}` : name) : null;
		if(!look) {
			return;
		}
		const first = classTargets(args[0], path.scope)[0];
		if(first && look.base !== undefined) {
			want(first, look.base, `cva:${name}`);
		}
		const config = args[1] && args[1].type === "ObjectExpression" ? args[1] : null;
		const groups = config ? propertyOf(config, "variants") : null;
		if(!groups || groups.value.type !== "ObjectExpression") {
			return;
		}
		groups.value.properties.forEach((group) => {
			const choices = (look.variants || {})[keyOf(group)];
			if(!choices || group.value.type !== "ObjectExpression") {
				return;
			}
			group.value.properties.forEach((option) => {
				const next = choices[keyOf(option)];
				const targets = classTargets(option.value, path.scope);
				if(next !== undefined && targets.length === 1) {
					want(targets[0], next, `cva:${name}`);
				}
			});
		});
	};

	// `{ "data-slot": "x", class: … }`, or both spread over Object.assign(…).
	const slotObject = (objects, scope) => {
		const slot = objects.map((object) => propertyOf(object, "data-slot")).filter(Boolean).pop();
		const classes = objects.map((object) => propertyOf(object, "class") || propertyOf(object, "className")).filter(Boolean).pop();
		if(slot && slot.value.type === "StringLiteral" && classes) {
			classTargets(classes.value, scope).forEach((target) => swapSlot(target, slot.value.value));
		}
	};

	// A popup content's placement defaults the look changes (DropdownMenu
	// aligns to the start in every radix-<look>): the factory's defaults
	// object, `{ sideOffset: 4, align: "center" }`, is rewritten in place.
	const placementEdits = [];
	const placementEdit = (object, slot) => {
		const changed = kind === "usage" ? {} : placementChanges(data, slot);
		if(!object || object.type !== "ObjectExpression" || !Object.keys(changed).length) {
			return;
		}
		Object.entries(changed).forEach(([key, value]) => {
			const property = propertyOf(object, key);
			if(property) {
				placementEdits.push({ start: property.value.start, end: property.value.end, text: JSON.stringify(value) });
				return;
			}
			const at = object.properties.length ? object.properties[object.properties.length - 1].end : object.start + 1;
			placementEdits.push({ start: at, end: at, text: `${object.properties.length ? ", " : " "}${key}: ${JSON.stringify(value)}${object.properties.length ? "" : " "}` });
		});
		swappedPlacement.push(`placement:${slot}`);
	};
	const swappedPlacement = [];

	babel.traverse(ast, {
		CallExpression: (path) => {
			const node = path.node;
			const callee = node.callee;
			const name = callee.type === "Identifier" ? callee.name : null;
			const args = node.arguments;
			if(name === "variants" && args[0] && path.parent.type === "VariableDeclarator" && path.parent.id.type === "Identifier") {
				swapCva(path, path.parent.id.name);
				return;
			}
			// menuParts("dropdown-menu", { item: "…", subContent: "…" }): slot <prefix>-<key>.
			if(name === "menuParts" && args[0] && args[0].type === "StringLiteral" && args[1] && args[1].type === "ObjectExpression") {
				placementEdit(args[2], `${args[0].value}-content`);
				args[1].properties.forEach((property) => {
					const key = keyOf(property);
					if(key) {
						classTargets(property.value, path.scope).forEach((target) => swapSlot(target, `${args[0].value}-${kebab(key)}`));
					}
				});
				return;
			}
			// part(tag, "slot", classes), contentPart("slot", classes), simple(tag, "slot", classes)…:
			// a slot name followed by its classes.
			const slotAt = args.findIndex((argument, index) => index < 2 && argument.type === "StringLiteral" && namespacesFor(argument.value).length > 0);
			if(slotAt !== -1 && args[slotAt + 1]) {
				classTargets(args[slotAt + 1], path.scope).forEach((target) => swapSlot(target, args[slotAt].value));
				if(name === "contentPart") {
					placementEdit(args[slotAt + 2], args[slotAt].value);
				}
				return;
			}
			const isAssign = callee.type === "MemberExpression" && callee.object.type === "Identifier" && callee.object.name === "Object"
				&& callee.property.name === "assign";
			if(isAssign) {
				slotObject(args.filter((argument) => argument.type === "ObjectExpression"), path.scope);
			}
			const joined = joinedText(node);
			if(joined !== null) {
				strays.push({ start: node.start, end: node.end, text: joined });
			}
		},
		ObjectExpression: (path) => {
			slotObject([path.node], path.scope);
		},
		"StringLiteral|TemplateLiteral": (path) => {
			const node = path.node;
			if(!isStatic(node)) {
				return;
			}
			if(path.parent.type === "ImportDeclaration" || path.parent.type === "ExportNamedDeclaration" || path.parent.type === "ExportAllDeclaration") {
				return;
			}
			const next = pairMap.get(textOf(node));
			if(next) {
				want({ start: node.start, end: node.end, text: textOf(node) }, next, "reui:swap");
			}
			strays.push({ start: node.start, end: node.end, text: textOf(node) });
		}
	});

	// Exact defaults no slot-aware rule reached (strings in a const, a factory's argument…).
	if(kind !== "usage") {
		const exact = exactMapOf(options.look, data, kind === "ui" ? ["ui"] : ["reui", "ui"], withVega);
		const covered = (target) => Array.from(wanted.values()).some((one) => one.start <= target.start && target.end <= one.end);
		strays.filter((target) => !wanted.has(target.start) && exact.has(target.text) && exact.get(target.text).to !== null)
			.filter((target) => !covered(target))
			.forEach((target) => want(target, exact.get(target.text).to, exact.get(target.text).why));
	}

	const edits = Array.from(wanted.values()).filter((one) => one.text !== one.original);
	// An edit inside another (a literal of a rewritten join) is dropped.
	const outer = edits.filter((one) => !edits.some((other) => other !== one && other.start <= one.start && one.end <= other.end));
	const lookImport = kind === "usage" && options.addImport !== false ? lookImportEdit(ast, options.look) : [];

	return {
		code: source.applyEdits(code, outer.map((one) => ({ start: one.start, end: one.end, text: JSON.stringify(one.text) })).concat(lookImport, placementEdits)),
		swapped: unique(outer.map((one) => one.why).concat(swappedPlacement)).sort()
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
