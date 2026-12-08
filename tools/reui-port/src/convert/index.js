// Converts a ReUI example (React + TSX) into a qrp-shadcdn module.
//
// Handles what most examples are made of: JSX, static data, `.map`, `&&`
// branches, and simple `useState`. Anything else (effects, refs, other hooks,
// libraries with no qrp counterpart) is left in place and listed as a TODO, so
// an agent can finish the port against the reference snapshots.
import { transformSync } from "@babel/core";
import presetTypescript from "@babel/preset-typescript";
import syntaxJsx from "@babel/plugin-syntax-jsx";
import { fileURLToPath } from "node:url";
import entries from "../../../registry/src/entries/index.js";

const QRP = "@nemanjan00/qrp";
const SHADCDN = "@nemanjan00/qrp-shadcdn";
// ReUI's own primitives live in subpaths, as in ReUI (`@/components/reui/*`):
// their names (Alert, Badge) collide with the stock shadcn ones. Each is
// imported from its primitive's own entry (`@nemanjan00/qrp-shadcdn/reui/rating`),
// so an example pulls in only the optional peers it uses.
const REPOSITORY = fileURLToPath(new URL("../../../../", import.meta.url));
const LUCIDE_HELPER = "../lib/lucide.js";
const STATE_NAME = "s";
// Component-library paths in the reference app and the entry each maps to.
const UI_SOURCE = /^@\/components\/ui\//;
const REUI_SOURCE = /^@\/components\/reui\//;
// React DOM event props → qrp's lowercase listener props. Others (onValueChange…) are component callbacks.
const DOM_EVENTS = new Set([
	"onClick", "onDoubleClick", "onChange", "onInput", "onSubmit", "onKeyDown", "onKeyUp", "onKeyPress",
	"onFocus", "onBlur", "onMouseDown", "onMouseUp", "onMouseEnter", "onMouseLeave", "onMouseMove", "onMouseOver",
	"onPointerDown", "onPointerUp", "onPointerMove", "onPointerEnter", "onPointerLeave", "onContextMenu",
	"onScroll", "onWheel", "onDragStart", "onDragEnd", "onDragOver", "onDragEnter", "onDragLeave", "onDrop",
	"onTouchStart", "onTouchEnd", "onTouchMove", "onLoad", "onError", "onPaste", "onCopy", "onCut"
]);
const RENAMED_PROPS = { className: "class", htmlFor: "for", tabIndex: "tabindex", readOnly: "readonly", autoFocus: "autofocus", maxLength: "maxlength", minLength: "minlength", colSpan: "colspan", rowSpan: "rowspan", autoComplete: "autocomplete", spellCheck: "spellcheck", contentEditable: "contenteditable" };
const DROPPED_PROPS = new Set(["key", "suppressHydrationWarning"]);
// ReUI props the qrp ports name the house way (value/defaultValue/on*Change, setApi).
const COMPONENT_PROPS = {
	Rating: { rating: "value", onRatingChange: "onValueChange" },
	PhoneInput: { onChange: "onValueChange" },
	DateSelector: { onChange: "onValueChange" },
	NumberField: { onValueCommitted: "onValueCommit" },
	Gantt: { apiRef: "setApi" },
	EventCalendar: { apiRef: "setApi" },
	SignaturePad: { apiRef: "setApi" },
	DataGridCellSelection: { apiRef: "setApi" },
	Scrollspy: { targetRef: "target" }
};

const kebab = (name) => {
	return name
		.replace(/Icon$/, "")
		.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
		.replace(/([a-zA-Z])(\d)/g, "$1-$2")
		.toLowerCase();
};

// React's JSX text rules: trim each line, drop blank ones, join with a space.
const cleanJsxText = (value) => {
	const lines = value.split(/\r\n|\n|\r/);
	const kept = lines
		.map((line, index) => {
			const start = index === 0 ? line : line.replace(/^[ \t]+/, "");
			return index === lines.length - 1 ? start : start.replace(/[ \t]+$/, "");
		})
		.filter((line, index) => line !== "" || index === 0 && lines.length === 1);
	return lines.length === 1 ? value : kept.filter(Boolean).join(" ");
};

/**
 * The Babel plugin doing the conversion. `report` collects what it saw.
 */
const qrpPlugin = (report) => ({ types: t }) => {
	const icons = new Map();
	const components = new Set();
	const reuiComponents = new Set();
	const stateKeys = new Map();
	const setters = new Map();
	const qrpImports = new Set();

	// True when the expression reads state outside any nested function
	// (functions are already reactive or are handlers).
	const usesState = (path) => {
		let found = false;
		path.traverse({
			Function: (inner) => {
				inner.skip();
			},
			MemberExpression: (inner) => {
				if (t.isIdentifier(inner.node.object, { name: STATE_NAME }) && stateKeys.size) {
					found = true;
					inner.stop();
				}
			}
		});
		if (t.isMemberExpression(path.node) && t.isIdentifier(path.node.object, { name: STATE_NAME }) && stateKeys.size) {
			return true;
		}
		return found;
	};

	const thunk = (expression) => t.arrowFunctionExpression([], expression);

	const propsObject = (attributes, component) => {
		const renamed = COMPONENT_PROPS[component] || {};

		const properties = attributes.flatMap((attribute) => {
			if (t.isJSXSpreadAttribute(attribute)) {
				return [t.spreadElement(attribute.argument)];
			}
			const rawName = t.isJSXNamespacedName(attribute.name)
				? `${attribute.name.namespace.name}:${attribute.name.name.name}`
				: attribute.name.name;
			if (DROPPED_PROPS.has(rawName)) {
				return [];
			}
			if (rawName === "ref") {
				report.todos.push("ref: wire the element reference by hand");
			}
			if (rawName === "apiRef" && renamed.apiRef) {
				report.todos.push("apiRef: setApi takes a function (api) => void, not a { current } box");
			}
			if (rawName === "targetRef" && renamed.targetRef) {
				report.todos.push("targetRef: target takes the element or a thunk returning it, not a { current } box");
			}
			const name = (() => {
				if (renamed[rawName]) {
					return renamed[rawName];
				}
				if (RENAMED_PROPS[rawName]) {
					return RENAMED_PROPS[rawName];
				}
				// Components pass unknown props to their element, so DOM listeners are lowercase there too.
				if (DOM_EVENTS.has(rawName)) {
					return rawName.toLowerCase();
				}
				return rawName;
			})();
			const value = (() => {
				if (attribute.value === null) {
					return t.booleanLiteral(true);
				}
				if (t.isJSXExpressionContainer(attribute.value)) {
					return attribute.value.expression;
				}
				return attribute.value;
			})();
			const key = /^[A-Za-z_$][\w$]*$/.test(name) ? t.identifier(name) : t.stringLiteral(name);
			return [t.objectProperty(key, value)];
		});
		return t.objectExpression(properties);
	};

	const childrenOf = (children) => {
		return children.flatMap((child) => {
			if (t.isJSXText(child)) {
				const text = cleanJsxText(child.value);
				return text.trim() === "" && /\n/.test(child.value) ? [] : [t.stringLiteral(text)];
			}
			if (t.isJSXExpressionContainer(child)) {
				return t.isJSXEmptyExpression(child.expression) ? [] : [child.expression];
			}
			if (t.isJSXSpreadChild(child)) {
				return [t.spreadElement(child.expression)];
			}
			return [child];
		});
	};

	const elementName = (nameNode) => {
		if (t.isJSXIdentifier(nameNode)) {
			return nameNode.name;
		}
		if (t.isJSXMemberExpression(nameNode)) {
			return `${elementName(nameNode.object)}.${nameNode.property.name}`;
		}
		return `${nameNode.namespace.name}:${nameNode.name.name}`;
	};

	const callee = (name) => {
		return name.split(".").reduce((object, part) => {
			return object ? t.memberExpression(object, t.identifier(part)) : t.identifier(part);
		}, null);
	};

	// Wraps a prop value or child in a thunk when it reads state, so it stays live.
	const reactive = (path) => {
		const node = path.node;
		if (t.isFunction(node) || t.isStringLiteral(node) || t.isCallExpression(node) && t.isIdentifier(node.callee, { name: "when" })) {
			return;
		}
		if (usesState(path)) {
			path.replaceWith(thunk(node));
		}
	};

	return {
		name: "reui-to-qrp",
		visitor: {
			Program: {
				enter: (program) => {
					program.get("body").forEach((statement) => {
						if (!statement.isImportDeclaration()) {
							return;
						}
						const source = statement.node.source.value;
						if (source === "react") {
							statement.node.specifiers
								.filter((specifier) => t.isImportSpecifier(specifier) && specifier.imported.name !== "useState")
								.forEach((specifier) => report.todos.push(`react: ${specifier.imported.name}`));
							statement.remove();
						} else if (source === "lucide-react") {
							statement.node.specifiers.forEach((specifier) => {
								const imported = specifier.imported.name.replace(/Icon$/, "").replace(/^Lucide/, "");
								icons.set(specifier.local.name, { lucideName: imported, slug: kebab(specifier.imported.name.replace(/^Lucide/, "")) });
							});
							statement.remove();
						} else if (UI_SOURCE.test(source) || source === "cn") {
							statement.node.specifiers.forEach((specifier) => components.add(specifier.local.name));
							statement.remove();
						} else if (REUI_SOURCE.test(source)) {
							statement.node.specifiers.forEach((specifier) => reuiComponents.add(specifier.local.name));
							statement.remove();
						} else if (source.startsWith("@/")) {
							report.todos.push(`import: ${source} has no qrp-shadcdn counterpart`);
						} else if (source !== QRP && source !== SHADCDN) {
							report.todos.push(`import: ${source} is a React-era dependency; check it works without React`);
						}
					});
				},
				exit: (program) => {
					const body = program.node.body;
					const imports = [];
					const qrpNames = Array.from(qrpImports).sort();
					if (qrpNames.length) {
						imports.push(t.importDeclaration(qrpNames.map((name) => t.importSpecifier(t.identifier(name), t.identifier(name))), t.stringLiteral(QRP)));
					}
					if (components.size) {
						const names = Array.from(components).sort();
						imports.push(t.importDeclaration(names.map((name) => t.importSpecifier(t.identifier(name), t.identifier(name))), t.stringLiteral(SHADCDN)));
					}
					if (reuiComponents.size) {
						const exported = entries.exportMap(REPOSITORY);
						const names = Array.from(reuiComponents).sort();
						const unported = names.filter((name) => !exported.has(name));
						unported.forEach((name) => report.todos.push(`import: ${name} is not exported by any ${entries.REUI}/<name> entry yet`));
						const groups = entries.split(REPOSITORY, names.filter((name) => exported.has(name)))
							.concat(unported.length ? [[entries.REUI, unported]] : []);
						groups.forEach(([specifier, group]) => {
							imports.push(t.importDeclaration(group.map((name) => t.importSpecifier(t.identifier(name), t.identifier(name))), t.stringLiteral(specifier)));
						});
					}
					if (icons.size) {
						const lucideNames = Array.from(new Set(Array.from(icons.values()).map((icon) => icon.lucideName))).sort();
						// Imported as Lucide<Name>: bare lucide names (Calendar, Badge) collide with components.
						imports.push(t.importDeclaration(lucideNames.map((name) => t.importSpecifier(t.identifier(`Lucide${name}`), t.identifier(name))), t.stringLiteral("lucide")));
						imports.push(t.importDeclaration([t.importSpecifier(t.identifier("lucideIcon"), t.identifier("lucideIcon"))], t.stringLiteral(LUCIDE_HELPER)));
					}
					program.node.body = [...imports, ...body];
				}
			},

			// `export function Pattern()` → `export default function Pattern()`
			ExportNamedDeclaration: (path) => {
				const declaration = path.node.declaration;
				if (t.isFunctionDeclaration(declaration) && declaration.id && declaration.id.name === "Pattern") {
					path.replaceWith(t.exportDefaultDeclaration(declaration));
				}
			},

			// `const [x, setX] = useState(v)` → `const s = state({ x: v })`; reads become `s.x`.
			VariableDeclarator: (path) => {
				const init = path.node.init;
				if (!t.isCallExpression(init) || !t.isIdentifier(init.callee, { name: "useState" }) || !t.isArrayPattern(path.node.id)) {
					return;
				}
				const [valueId, setterId] = path.node.id.elements;
				const key = valueId.name;
				const initial = init.arguments[0] || t.identifier("undefined");
				const seed = t.isFunction(initial) ? t.callExpression(initial, []) : initial;
				stateKeys.set(key, seed);
				if (setterId) {
					setters.set(setterId.name, key);
				}
				const binding = path.scope.getBinding(key);
				const setterBinding = setterId ? path.scope.getBinding(setterId.name) : null;
				const member = () => t.memberExpression(t.identifier(STATE_NAME), t.identifier(key));
				(binding ? binding.referencePaths : []).forEach((reference) => {
					if (reference.parentPath.isObjectProperty({ shorthand: true }) && reference.parentPath.node.value === reference.node) {
						reference.parentPath.replaceWith(t.objectProperty(t.identifier(key), member()));
					} else {
						reference.replaceWith(member());
					}
				});
				(setterBinding ? setterBinding.referencePaths : []).forEach((reference) => {
					const parent = reference.parentPath;
					if (parent.isCallExpression() && parent.node.callee === reference.node) {
						const argument = parent.node.arguments[0];
						const next = t.isFunction(argument) ? t.callExpression(argument, [member()]) : argument;
						parent.replaceWith(t.assignmentExpression("=", member(), next));
					} else {
						const value = t.identifier("value");
						reference.replaceWith(t.arrowFunctionExpression([value], t.blockStatement([
							t.expressionStatement(t.assignmentExpression("=", member(), value))
						])));
					}
				});
				const declaration = path.parentPath;
				const existing = declaration.getAllPrevSiblings().find((sibling) => {
					return sibling.isVariableDeclaration() && sibling.node.declarations.some((d) => t.isIdentifier(d.id, { name: STATE_NAME }));
				});
				if (existing) {
					const call = existing.node.declarations.find((d) => t.isIdentifier(d.id, { name: STATE_NAME })).init;
					call.arguments[0].properties.push(t.objectProperty(t.identifier(key), seed));
					path.remove();
				} else {
					qrpImports.add("state");
					path.replaceWith(t.variableDeclarator(t.identifier(STATE_NAME), t.callExpression(t.identifier("state"), [
						t.objectExpression([t.objectProperty(t.identifier(key), seed)])
					])));
				}
			},

			CallExpression: (path) => {
				const name = t.isIdentifier(path.node.callee) ? path.node.callee.name : "";
				if (/^use[A-Z]/.test(name) && name !== "useState") {
					report.todos.push(`hook: ${name}`);
				}
			},

			JSXFragment: {
				exit: (path) => {
					const children = childrenOf(path.node.children);
					path.replaceWith(t.arrayExpression(children));
				}
			},

			JSXElement: {
				exit: (path) => {
					const opening = path.node.openingElement;
					const name = elementName(opening.name);
					const isDomTag = /^[a-z]/.test(name);
					const children = childrenOf(path.node.children);
					if (icons.has(name)) {
						const icon = icons.get(name);
						path.replaceWith(t.callExpression(t.identifier("lucideIcon"), [
							t.stringLiteral(icon.slug), t.identifier(`Lucide${icon.lucideName}`), propsObject(opening.attributes)
						]));
						return;
					}
					const props = propsObject(opening.attributes, name);
					const args = [...(props.properties.length ? [props] : []), ...children];
					if (isDomTag) {
						qrpImports.add("el");
						path.replaceWith(t.callExpression(t.identifier("el"), [t.stringLiteral(name), props, ...children]));
					} else {
						const base = name.split(".")[0];
						if (!components.has(base) && !reuiComponents.has(base) && !path.scope.hasBinding(base)) {
							report.todos.push(`component: ${name} is not imported`);
						}
						path.replaceWith(t.callExpression(callee(name), args));
					}
					// Make the new call's state-reading props and children reactive.
					const call = path;
					const argPaths = call.get("arguments");
					argPaths.forEach((argument, index) => {
						const isProps = t.isObjectExpression(argument.node) && (isDomTag ? index === 1 : index === 0 && props.properties.length);
						if (isProps) {
							argument.get("properties").forEach((property) => {
								if (!property.isObjectProperty()) {
									return;
								}
								const key = property.node.key.name || property.node.key.value;
								if (/^on[A-Za-z]/.test(key)) {
									return;
								}
								reactive(property.get("value"));
							});
						} else if (!(isDomTag && index === 0)) {
							reactive(argument);
						}
					});
				}
			}
		}
	};
};

const convert = {
	/**
	 * @param {string} source  the example's TSX
	 * @param {string} name  e.g. "c-rating-3", used in the header
	 * @returns {{code: string, todos: string[]}}
	 */
	example: (source, name) => {
		const report = { todos: [] };
		const result = transformSync(source, {
			filename: `${name}.tsx`,
			babelrc: false,
			configFile: false,
			presets: [[presetTypescript, { onlyRemoveTypeImports: false }]],
			plugins: [syntaxJsx, qrpPlugin(report)],
			retainLines: false,
			compact: false
		});
		const todos = Array.from(new Set(report.todos));
		const header = [
			`// Ported from ReUI's ${name} (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).`,
			"// @generated by tools/reui-port/bin/convert.js; delete this line once you edit the file by hand.",
			...todos.map((todo) => `// TODO(reui-port): ${todo}`)
		].join("\n");
		return { code: `${header}\n${result.code.replace(/^"use client";\n*/, "")}\n`, todos };
	}
};

export default convert;
