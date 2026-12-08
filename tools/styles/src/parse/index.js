// Reads a registry item's TSX and pulls out its class strings: every cva()
// definition (base, variants, compoundVariants, defaultVariants) and, per
// element carrying a static `data-slot`, the classes its className gives it
// (a component's root without one is keyed "@<Component>", see componentKey).
//
// A className is read as cn()'s arguments:
// - string literals (and top-level/local string constants) → the slot's `base`
// - a call to a cva defined in the item → `cva` (its name) + the static
//   variant props passed to it (`buttonVariants({ variant: "outline" })`)
// - `cond && "…"`, `cond ? "…" : "…"`, `{ "…": cond }` → `when`, classes the
//   slot only has in some states (kept for reference, never applied blindly)
// - `className` and anything else dynamic → the caller's, ignored
import { parseSync } from "@babel/core";
import traverseModule from "@babel/traverse";

const traverse = traverseModule.default || traverseModule;
const CLASS_HELPERS = ["cn", "clsx", "cx", "twMerge"];

const squash = (text) => text.replace(/\s+/g, " ").trim();

const staticString = (node) => {
	if (!node) {
		return null;
	}
	if (node.type === "StringLiteral") {
		return node.value;
	}
	if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
		return node.quasis.map((quasi) => quasi.value.cooked).join("");
	}
	return null;
};

const propertyKey = (property) => {
	if (property.key.type === "Identifier") {
		return property.key.name;
	}
	return staticString(property.key);
};

// { a: "x", b: { c: "y" } } → plain object of strings (anything else dropped).
const objectOf = (node) => {
	if (!node || node.type !== "ObjectExpression") {
		return {};
	}
	return node.properties.filter((property) => property.type === "ObjectProperty").reduce((acc, property) => {
		const key = propertyKey(property);
		const value = property.value;
		if (key === null) {
			return acc;
		}
		if (value.type === "ObjectExpression") {
			return { ...acc, [key]: objectOf(value) };
		}
		if (value.type === "BooleanLiteral" || value.type === "NumericLiteral") {
			return { ...acc, [key]: value.value };
		}
		const text = staticString(value);
		return text === null ? acc : { ...acc, [key]: squash(text) };
	}, {});
};

const classesOfValue = (node) => {
	const text = staticString(node);
	if (text !== null) {
		return squash(text);
	}
	// cva option values are sometimes arrays of strings.
	if (node && node.type === "ArrayExpression") {
		return squash(node.elements.map(staticString).filter((part) => part !== null).join(" "));
	}
	if (node && node.type === "CallExpression" && node.callee.type === "Identifier" && CLASS_HELPERS.includes(node.callee.name)) {
		return squash(node.arguments.map(staticString).filter((part) => part !== null).join(" "));
	}
	return null;
};

const cvaOf = (call) => {
	const [baseNode, configNode] = call.arguments;
	const config = configNode && configNode.type === "ObjectExpression" ? configNode : null;
	const find = (name) => (config ? config.properties.find((property) => property.type === "ObjectProperty" && propertyKey(property) === name) : null);
	const variantsNode = find("variants");
	const variants = variantsNode && variantsNode.value.type === "ObjectExpression"
		? Object.fromEntries(variantsNode.value.properties.filter((property) => property.type === "ObjectProperty").map((property) => [
			propertyKey(property),
			Object.fromEntries((property.value.properties || []).filter((option) => option.type === "ObjectProperty")
				.map((option) => [propertyKey(option), classesOfValue(option.value) || ""]))
		]))
		: {};
	const compoundNode = find("compoundVariants");
	const compoundVariants = compoundNode && compoundNode.value.type === "ArrayExpression"
		? compoundNode.value.elements.filter((element) => element && element.type === "ObjectExpression").map((element) => {
			const plain = objectOf(element);
			const classes = plain.className || plain.class || "";
			const conditions = Object.fromEntries(Object.entries(plain).filter(([key]) => key !== "className" && key !== "class"));
			return { ...conditions, class: classes };
		})
		: [];
	const defaultsNode = find("defaultVariants");
	return {
		base: classesOfValue(baseNode) || "",
		variants,
		compoundVariants,
		defaultVariants: defaultsNode ? objectOf(defaultsNode.value) : {}
	};
};

// What a slot's className contributes, from one cn()/cva() expression.
const readClassName = (expression, context, scope) => {
	const result = { base: [], when: [], cva: null, cvaProps: {} };
	const visit = (node) => {
		if (!node) {
			return;
		}
		const text = staticString(node);
		if (text !== null) {
			result.base.push(text);
			return;
		}
		switch (node.type) {
			case "CallExpression": {
				const callee = node.callee.type === "Identifier" ? node.callee.name : null;
				if (callee && context.cva[callee]) {
					result.cva = callee;
					const props = node.arguments[0];
					if (props && props.type === "ObjectExpression") {
						props.properties.filter((property) => property.type === "ObjectProperty").forEach((property) => {
							const value = staticString(property.value);
							const key = propertyKey(property);
							if (key === "className" || key === "class") {
								visit(property.value);
							} else if (value !== null) {
								result.cvaProps[key] = value;
							}
						});
					}
					return;
				}
				if (callee && CLASS_HELPERS.includes(callee)) {
					node.arguments.forEach(visit);
				}
				return;
			}
			case "LogicalExpression": {
				const right = staticString(node.right);
				if (node.operator === "&&" && right !== null) {
					result.when.push(right);
				}
				return;
			}
			case "ConditionalExpression":
				[node.consequent, node.alternate].map(staticString).filter((part) => part !== null).forEach((part) => result.when.push(part));
				return;
			case "ObjectExpression":
				node.properties.filter((property) => property.type === "ObjectProperty")
					.map(propertyKey).filter((key) => key !== null).forEach((key) => result.when.push(key));
				return;
			case "ArrayExpression":
				node.elements.forEach(visit);
				return;
			case "Identifier": {
				if (node.name === "className") {
					return;
				}
				const binding = scope ? scope.getBinding(node.name) : null;
				const init = binding && binding.path.node.type === "VariableDeclarator" ? binding.path.node.init : null;
				if (init && binding.constant) {
					visit(init);
				}
				return;
			}
			default:
				return;
		}
	};
	visit(expression);
	return {
		base: squash(result.base.join(" ")),
		when: result.when.map(squash).filter(Boolean),
		cva: result.cva,
		cvaProps: result.cvaProps
	};
};

const jsxAttribute = (opening, name) => opening.attributes.find((attribute) => attribute.type === "JSXAttribute" && attribute.name.name === name);

// Popup placement props a look may default differently (radix-<look>'s
// DropdownMenuContent defaults `align = "start"`, new-york leaves Radix's
// center): written as a literal on the slotted element, or forwarded from a
// destructured parameter with a literal default.
const PLACEMENT_PROPS = ["side", "align", "sideOffset", "alignOffset"];

const literalValue = (node) => {
	if (!node) {
		return undefined;
	}
	if (node.type === "NumericLiteral") {
		return node.value;
	}
	if (node.type === "UnaryExpression" && node.operator === "-" && node.argument.type === "NumericLiteral") {
		return -node.argument.value;
	}
	const text = staticString(node);
	return text === null ? undefined : text;
};

// `align={align}` where `align` is `{ align = "start" }` in the component's
// parameters → "start".
const parameterDefault = (identifier, scope) => {
	const binding = scope ? scope.getBinding(identifier.name) : null;
	if (!binding || binding.kind !== "param") {
		return undefined;
	}
	// A destructured parameter's binding path is the whole pattern: find the
	// `name = default` inside it that declares this identifier.
	const find = (node) => {
		if (!node) {
			return undefined;
		}
		if (node.type === "AssignmentPattern") {
			return node.left === binding.identifier ? literalValue(node.right) : find(node.left);
		}
		if (node.type === "ObjectPattern") {
			return node.properties.reduce((found, property) => (found !== undefined ? found : find(property.type === "ObjectProperty" ? property.value : property.argument)), undefined);
		}
		return undefined;
	};
	return find(binding.path.node);
};

const placementOf = (opening, scope) => PLACEMENT_PROPS.reduce((placement, name) => {
	const attribute = jsxAttribute(opening, name);
	const value = (() => {
		if (!attribute || !attribute.value) {
			return undefined;
		}
		if (attribute.value.type === "StringLiteral") {
			return attribute.value.value;
		}
		const expression = attribute.value.type === "JSXExpressionContainer" ? attribute.value.expression : null;
		if (expression && expression.type === "Identifier") {
			return parameterDefault(expression, scope);
		}
		return literalValue(expression);
	})();
	return value === undefined ? placement : { ...placement, [name]: value };
}, {});

// Base UI parts render another element through `render={<span className="…" />}`
// (shadcn's ComboboxItem indicator): that element's className is the part's.
const renderClassName = (opening) => {
	const render = jsxAttribute(opening, "render");
	const element = render && render.value && render.value.type === "JSXExpressionContainer" ? render.value.expression : null;

	return element && element.type === "JSXElement" ? jsxAttribute(element.openingElement, "className") : null;
};

const attributeString = (attribute) => {
	if (!attribute || !attribute.value) {
		return null;
	}
	if (attribute.value.type === "StringLiteral") {
		return attribute.value.value;
	}
	if (attribute.value.type === "JSXExpressionContainer") {
		return staticString(attribute.value.expression);
	}
	return null;
};

// A component's root element written without a data-slot (shadcn's
// ButtonGroupText) is keyed "@<Component>": the element a function component
// returns. qrp-shadcdn's part() names it with its `name` option.
const componentKey = (path) => {
	const element = path.parentPath;
	const holder = element.parentPath;
	if (!holder || !(holder.isReturnStatement() || holder.isArrowFunctionExpression())) {
		return null;
	}
	const fn = element.getFunctionParent();
	if (!fn) {
		return null;
	}
	const declarator = fn.parentPath && fn.parentPath.isVariableDeclarator() ? fn.parentPath.node.id : null;
	const id = fn.node.id || declarator;
	return id && id.type === "Identifier" && /^[A-Z]/.test(id.name) ? `@${id.name}` : null;
};

/**
 * @param {string} source TSX
 * @returns {{ cva: Object<string, object>, slots: Object<string, {base: string, when: string[], cva: string|null, cvaProps: object, inner?: string[]}> }}
 */
const parseItem = (source) => {
	const ast = parseSync(source, {
		babelrc: false,
		configFile: false,
		filename: "item.tsx",
		parserOpts: { plugins: ["jsx", "typescript"] }
	});
	const context = { cva: {}, slots: {} };

	traverse(ast, {
		VariableDeclarator: (path) => {
			const init = path.node.init;
			if (path.node.id.type === "Identifier" && init && init.type === "CallExpression" &&
				init.callee.type === "Identifier" && init.callee.name === "cva") {
				context.cva[path.node.id.name] = cvaOf(init);
			}
		}
	});

	traverse(ast, {
		JSXOpeningElement: (path) => {
			const slotAttribute = jsxAttribute(path.node, "data-slot");
			const slot = slotAttribute ? attributeString(slotAttribute) : componentKey(path);
			if (!slot) {
				return;
			}
			const classAttribute = jsxAttribute(path.node, "className");
			const read = (() => {
				if (!classAttribute || !classAttribute.value) {
					return { base: "", when: [], cva: null, cvaProps: {} };
				}
				if (classAttribute.value.type === "StringLiteral") {
					return { base: squash(classAttribute.value.value), when: [], cva: null, cvaProps: {} };
				}
				return readClassName(classAttribute.value.expression, context, path.scope);
			})();
			// Unslotted elements right inside the slot (accordion-content's
			// padding div): their classes, in order.
			const inner = (path.parent.children || [])
				.filter((child) => child.type === "JSXElement" && !jsxAttribute(child.openingElement, "data-slot"))
				.map((child) => {
					const attribute = jsxAttribute(child.openingElement, "className") || renderClassName(child.openingElement);
					if (!attribute || !attribute.value) {
						return "";
					}
					if (attribute.value.type === "StringLiteral") {
						return squash(attribute.value.value);
					}
					return readClassName(attribute.value.expression, context, path.scope).base;
				});
			if (inner.some(Boolean)) {
				read.inner = inner;
			}
			const placement = placementOf(path.node, path.scope);
			if (Object.keys(placement).length) {
				read.placement = placement;
			}
			const previous = context.slots[slot];
			// The first element with classes wins; later ones (a second render
			// branch) only add their classes to `when`.
			if (!previous || (!previous.base && !previous.cva && (read.base || read.cva))) {
				context.slots[slot] = read;
			} else if (read.base && read.base !== previous.base) {
				previous.when = previous.when.concat(read.base);
			}
		}
	});

	return context;
};

/**
 * Every string in a source, in order: string literals and template literal
 * chunks. A look's build of a ReUI item has the same structure as vega's,
 * only class strings differ, so the two lists line up index by index.
 * @param {string} source TSX
 * @returns {string[]}
 */
const literals = (source) => {
	const ast = parseSync(source, {
		babelrc: false,
		configFile: false,
		filename: "item.tsx",
		parserOpts: { plugins: ["jsx", "typescript"] }
	});
	const out = [];
	traverse(ast, {
		StringLiteral: (path) => {
			out.push(path.node.value);
		},
		TemplateLiteral: (path) => {
			path.node.quasis.forEach((quasi) => out.push(quasi.value.cooked));
		}
	});
	return out;
};

/**
 * Where each string of `literals()` sits, index for index: the data-slot of
 * the element whose className holds it, "" for a DOM element without a static
 * data-slot, undefined outside any className (a constant, a cva-like map) or
 * on a component (<Button className>, which renders a slot of its own).
 * @param {string} source TSX
 * @returns {Array<string|undefined>}
 */
const literalSlots = (source) => {
	const ast = parseSync(source, {
		babelrc: false,
		configFile: false,
		filename: "item.tsx",
		parserOpts: { plugins: ["jsx", "typescript"] }
	});
	const out = [];
	const slotOf = (path) => {
		const attribute = path.findParent((parent) => parent.isJSXAttribute() || parent.isFunction());
		if (!attribute || !attribute.isJSXAttribute() || attribute.node.name.name !== "className") {
			return undefined;
		}
		const slot = attributeString(jsxAttribute(attribute.parent, "data-slot"));
		const tag = attribute.parent.name;
		// <Button className> renders whatever slot Button gives it: unknown.
		const component = tag.type !== "JSXIdentifier" || /^[A-Z]/.test(tag.name);
		if (slot) {
			return slot;
		}
		return component ? undefined : "";
	};
	traverse(ast, {
		StringLiteral: (path) => {
			out.push(slotOf(path));
		},
		TemplateLiteral: (path) => {
			const slot = slotOf(path);
			path.node.quasis.forEach(() => out.push(slot));
		}
	});
	return out;
};

/** The data-slot names a source writes, however it writes them. */
// Written, not queried: `[data-slot="x"]` selectors are skipped.
const slotNames = (source) => [...new Set(Array.from(source.matchAll(/(?<!\[)["']?data-slot["']?\s*[:=]\s*\{?\s*["'`]([a-z0-9-]+)["'`]/g), (match) => match[1]))];

export default { parseItem, literals, literalSlots, slotNames };
