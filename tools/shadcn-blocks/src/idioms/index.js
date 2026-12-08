// Babel passes over a converted block, for React idioms the converter
// leaves as they are.
//
// 1. asChild on a part that swaps its tag.
// shadcn's `<SidebarMenuButton asChild><a href="#">…</a></SidebarMenuButton>`
// is Radix's Slot: the child element takes the part's props. qrp-shadcdn's
// Button-like parts swap their tag with `as` instead, so the converted
//   SidebarMenuButton({ asChild: true }, el("a", { href: "#" }, …kids))
// becomes
//   SidebarMenuButton({ as: "a", href: "#" }, …kids)
// Parts that implement `asChild` themselves (triggers, BreadcrumbLink…) are
// left alone.
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), "../../../reui-port/package.json"));
const babel = require("@babel/core");

// Parts that take `as` (a tag swap) and have no Slot merge of their own.
const AS_PARTS = new Set(["Button", "Badge", "SidebarMenuButton", "SidebarMenuSubButton", "SidebarMenuAction", "SidebarGroupLabel", "SidebarGroupAction",
	"DropdownMenuItem", "ContextMenuItem", "MenubarItem"]);

const plugin = ({ types: t }) => {
	const keyName = (property) => (t.isIdentifier(property.key) ? property.key.name : property.key.value);
	const mergeClass = (a, b) => {
		if (t.isStringLiteral(a) && t.isStringLiteral(b)) {
			return t.stringLiteral(`${a.value} ${b.value}`);
		}
		return t.callExpression(t.identifier("cn"), [a, b]);
	};
	return {
		name: "as-child-to-as",
		visitor: {
			CallExpression: (path) => {
				const callee = path.node.callee;
				const [props, child, ...extra] = path.node.arguments;
				if (!t.isIdentifier(callee) || !AS_PARTS.has(callee.name) || extra.length || !t.isObjectExpression(props) || !child) {
					return;
				}
				const asChild = props.properties.find((property) => t.isObjectProperty(property) && keyName(property) === "asChild");
				const isEl = t.isCallExpression(child) && t.isIdentifier(child.callee, { name: "el" }) && t.isStringLiteral(child.arguments[0]);
				if (!asChild || !isEl || !t.isObjectExpression(child.arguments[1] || t.objectExpression([]))) {
					return;
				}
				const childProps = child.arguments[1] ? child.arguments[1].properties : [];
				const own = props.properties.filter((property) => property !== asChild);
				const ownClass = own.find((property) => t.isObjectProperty(property) && keyName(property) === "class");
				const childClass = childProps.find((property) => t.isObjectProperty(property) && keyName(property) === "class");
				const merged = own.filter((property) => property !== ownClass)
					.concat(childProps.filter((property) => property !== childClass))
					.concat(ownClass && childClass ? [t.objectProperty(t.identifier("class"), mergeClass(ownClass.value, childClass.value))] : [ownClass || childClass].filter(Boolean));
				path.node.arguments = [
					t.objectExpression([t.objectProperty(t.identifier("as"), child.arguments[0]), ...merged]),
					...child.arguments.slice(2)
				];
			}
		}
	};
};

// 2. Memo hooks. qrp has no render cycle to skip:
//   useMemo(() => x, [])   → (() => x)()   computed once, like a constant
//   useCallback(fn, deps)  → fn
// A useMemo with dependencies is left for a hand port (usually a thunk).
const hooksPlugin = ({ types: t }) => ({
	name: "memo-hooks",
	visitor: {
		CallExpression: (path) => {
			const callee = path.node.callee;
			const [fn, deps] = path.node.arguments;
			if (!t.isIdentifier(callee) || !fn) {
				return;
			}
			if (callee.name === "useCallback") {
				path.replaceWith(fn);
			} else if (callee.name === "useMemo" && t.isArrayExpression(deps) && deps.elements.length === 0) {
				path.replaceWith(t.callExpression(fn, []));
			}
		}
	}
});

// 3. Leftovers the conversion makes unused: an import specifier nothing
// references any more (el, after an asChild rewrite), a trailing callback
// parameter React needed for its `key` (`.map((item, index) => …)`).
const unusedPlugin = ({ types: t }) => ({
	name: "unused",
	visitor: {
		Program: {
			exit: (path) => {
				path.scope.crawl();
				path.traverse({
					ImportSpecifier: (specifier) => {
						const binding = specifier.scope.getBinding(specifier.node.local.name);
						if (binding && !binding.referenced) {
							const declaration = specifier.parentPath;
							specifier.remove();
							if (!declaration.node.specifiers.length) {
								declaration.remove();
							}
						}
					},
					ArrowFunctionExpression: (fn) => {
						const params = fn.get("params");
						const unusedTail = params.slice().reverse().findIndex((param) => {
							if (!t.isIdentifier(param.node)) {
								return true;
							}
							const binding = fn.scope.getBinding(param.node.name);
							return Boolean(binding && binding.referenced);
						});
						const drop = unusedTail === -1 ? params.length : unusedTail;
						params.slice(params.length - drop).forEach((param) => param.remove());
					}
				});
			}
		}
	}
});

// 4. Select's default position. Radix's SelectContent (and so shadcn's)
// defaults to "item-aligned"; qrp-shadcdn's to "popper". A SelectContent
// that names no position gets shadcn's spelled out:
//   SelectContent({ align: "end" }, …)  →  SelectContent({ position: "item-aligned", align: "end" }, …)
const selectPositionPlugin = ({ types: t }) => ({
	name: "select-position",
	visitor: {
		CallExpression: (path) => {
			if (!t.isIdentifier(path.node.callee, { name: "SelectContent" })) {
				return;
			}
			const [props] = path.node.arguments;
			const position = t.objectProperty(t.identifier("position"), t.stringLiteral("item-aligned"));
			if (!t.isObjectExpression(props)) {
				path.node.arguments = [t.objectExpression([position]), ...path.node.arguments];
				return;
			}
			const named = props.properties.some((property) => t.isObjectProperty(property) && (property.key.name || property.key.value) === "position");
			const spread = props.properties.some((property) => t.isSpreadElement(property));
			if (!named && !spread) {
				props.properties.unshift(position);
			}
		}
	}
});

// 5. SVG presentation attributes. React spells them in camelCase
// (`<stop stopColor>`); el() sets attributes as written, and SVG wants
// `stop-color`. On an el() call for an SVG tag, camelCase keys become
// kebab-case (except the few SVG attributes that are camelCase themselves).
const SVG_TAGS = new Set(["svg", "g", "path", "circle", "ellipse", "line", "polyline", "polygon", "rect", "text", "tspan",
	"defs", "linearGradient", "radialGradient", "stop", "pattern", "clipPath", "mask", "use", "symbol", "marker", "filter"]);
const SVG_CAMEL = new Set(["viewBox", "preserveAspectRatio", "gradientUnits", "gradientTransform", "patternUnits",
	"patternContentUnits", "patternTransform", "clipPathUnits", "maskUnits", "maskContentUnits", "markerWidth",
	"markerHeight", "markerUnits", "refX", "refY", "textLength", "lengthAdjust", "startOffset", "spreadMethod",
	"stdDeviation", "pathLength", "filterUnits", "primitiveUnits"]);
const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const svgKey = (name) => (SVG_CAMEL.has(name) || !/[A-Z]/.test(name) || /^on[A-Z]/.test(name) ? name : kebab(name));

const svgAttributesPlugin = ({ types: t }) => ({
	name: "svg-attributes",
	visitor: {
		CallExpression: (path) => {
			const [tag, props] = path.node.arguments;
			if (!t.isIdentifier(path.node.callee, { name: "el" }) || !t.isStringLiteral(tag) || !SVG_TAGS.has(tag.value) || !t.isObjectExpression(props)) {
				return;
			}
			props.properties.filter((property) => t.isObjectProperty(property) && t.isIdentifier(property.key) && !property.computed)
				.filter((property) => svgKey(property.key.name) !== property.key.name)
				.forEach((property) => {
					property.key = t.stringLiteral(svgKey(property.key.name));
					property.shorthand = false;
				});
		}
	}
});

/**
 * @param {string} code  a converted module
 * @returns {string}
 */
const idioms = (code) => {
	const result = babel.transformSync(code, { babelrc: false, configFile: false, plugins: [plugin, hooksPlugin, selectPositionPlugin, svgAttributesPlugin, unusedPlugin], retainLines: false, compact: false });
	return result.code
		.replace(/^\/\/ TODO\(reui-port\): hook: useCallback\n/m, "")
		.replace(/^\/\/ TODO\(reui-port\): hook: useMemo\n/m, (line) => (/\buseMemo\(/.test(result.code) ? line : ""));
};

export { SVG_TAGS, svgKey };
export default idioms;
