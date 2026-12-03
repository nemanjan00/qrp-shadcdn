// Turns the rendered example (plus anything it portaled into <body>) into a
// plain tree both sides can be compared on. `snapshotDom` runs inside the page
// through page.evaluate, so it must stay self-contained: no imports, no closures.

/**
 * @param {object} options
 * @param {string[]} options.dropAttributePrefixes  framework internals, e.g. "data-qs-", "data-base-ui-"
 * @param {string[]} options.keepAttributes  attributes compared beyond aria-* and data-*
 */
export const snapshotDom = (options) => {
	const ids = new Map();
	const idFor = (value) => {
		if (!ids.has(value)) {
			ids.set(value, `#id${ids.size + 1}`);
		}
		return ids.get(value);
	};
	const ID_REFS = ["id", "for", "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-activedescendant", "list"];

	const keepAttribute = (name) => {
		if (options.dropAttributePrefixes.some((prefix) => name.startsWith(prefix))) {
			return false;
		}
		return name.startsWith("aria-") || name.startsWith("data-") || options.keepAttributes.includes(name);
	};

	const attributesOf = (node) => {
		return Array.from(node.attributes)
			.filter((attribute) => keepAttribute(attribute.name))
			.map((attribute) => {
				if (ID_REFS.includes(attribute.name)) {
					return [attribute.name, attribute.value.split(/\s+/).filter(Boolean).map(idFor).join(" ")];
				}
				return [attribute.name, attribute.value];
			})
			.sort((a, b) => a[0].localeCompare(b[0]));
	};

	const walk = (node) => {
		if (node.nodeType === Node.TEXT_NODE) {
			const text = node.textContent.replace(/\s+/g, " ").trim();
			return text ? { text } : null;
		}
		if (node.nodeType !== Node.ELEMENT_NODE || ["SCRIPT", "STYLE", "TEMPLATE"].includes(node.tagName)) {
			return null;
		}
		const tag = node.tagName.toLowerCase();
		const entry = {
			tag,
			classes: Array.from(node.classList).sort(),
			attributes: attributesOf(node),
			focused: document.activeElement === node || undefined
		};
		// Icons: same lucide name is enough, path data differs between renderers.
		if (tag === "svg") {
			return entry;
		}
		const children = Array.from(node.childNodes).map(walk).filter(Boolean);
		return children.length ? { ...entry, children } : entry;
	};

	const root = document.getElementById("example-root");
	const appRoot = document.getElementById("root");
	// Portaled overlays: everything in <body> that is not the app root.
	const portals = Array.from(document.body.children)
		.filter((node) => node !== appRoot && !["SCRIPT", "STYLE"].includes(node.tagName))
		.map(walk)
		.filter(Boolean);
	return {
		tree: Array.from(root.childNodes).map(walk).filter(Boolean),
		portals
	};
};

export const DEFAULT_OPTIONS = {
	dropAttributePrefixes: [
		// qrp-shadcdn / qrp internals
		"data-qs-", "data-qrp",
		// React and Base UI internals with no styling meaning
		"data-base-ui-", "data-react", "data-floating-ui"
	],
	keepAttributes: ["id", "for", "role", "type", "href", "name", "value", "placeholder", "disabled", "checked", "tabindex", "hidden", "inert", "open", "dir", "contenteditable", "draggable"]
};
