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

	// An id nothing points at is framework detail (Radix ids every trigger,
	// qrp only what it links), so only referenced ids are compared. A reference
	// from inside a not-rendered part (hidden slot, see notRendered below),
	// the part itself included, does not count: Radix keeps a closed
	// Collapsible/Tabs panel as an empty `hidden` div and unmounts what was in
	// it, qrp keeps the content hidden, still pointing at live nodes
	// (c-stepper-43). Such a part is not in the snapshot, so a link only it
	// makes has nothing to be compared against.
	const insideHiddenPart = (node) => {
		const part = node.closest("[hidden][data-slot]");
		return Boolean(part) && part.getAttribute("hidden") === "" && getComputedStyle(part).display === "none";
	};
	const referencedIds = new Set(ID_REFS.filter((name) => name !== "id").flatMap((name) => {
		return Array.from(document.querySelectorAll(`[${name}]`))
			.filter((node) => !insideHiddenPart(node))
			.map((node) => node.getAttribute(name).split(/\s+/)).flat();
	}).filter(Boolean));

	const keepAttribute = (name) => {
		if (options.dropAttributePrefixes.some((prefix) => name.startsWith(prefix))) {
			return false;
		}
		return name.startsWith("aria-") || name.startsWith("data-") || options.keepAttributes.includes(name);
	};

	// A text field's `value` attribute is framework detail: React mirrors a
	// controlled value into it, qrp sets only the property. The live value is
	// what both sides mean, so text-like inputs report the property instead
	// (omitted when empty). Checkbox/radio/hidden inputs keep the attribute.
	const VALUE_ATTRIBUTE_TYPES = ["checkbox", "radio", "hidden", "submit", "button", "reset", "image", "file"];
	const liveValue = (node) => {
		if (node.tagName === "TEXTAREA") {
			return node.value ? [["value", node.value]] : [];
		}
		if (node.tagName !== "INPUT" || VALUE_ATTRIBUTE_TYPES.includes(node.type)) {
			return null;
		}
		return node.value ? [["value", node.value]] : [];
	};

	// A not-yet-shown part (`hidden` attribute, so display:none) is absent:
	// React unmounts it or empties it (Radix's AvatarImage before load, a
	// closed Collapsible or Tabs panel), qrp keeps the node and toggles
	// `hidden`. Neither side renders it.
	const notRendered = (node) => node.getAttribute("hidden") === "" && Boolean(node.dataset.slot) &&
		getComputedStyle(node).display === "none";
	// …and so an aria-controls pointing at such a part points at nothing. The
	// same goes for a closed popup's trigger (Popover, menus, Select): Radix
	// keeps aria-controls on it, pointing at content it has unmounted, and qrp
	// at its detached content; a dangling id would also shift every later
	// #idN. A reference to nothing rendered is dropped, on both sides.
	// aria-describedby likewise: qrp-shadcdn's hover Tooltip points its
	// trigger at the (detached) content while closed.
	const controlsRendered = (attribute) => {
		if (attribute.name !== "aria-controls" && attribute.name !== "aria-describedby") {
			return attribute;
		}
		const value = attribute.value.split(/\s+/).filter((token) => {
			const target = token && document.getElementById(token);
			return token && target && !notRendered(target);
		}).join(" ");
		return value ? { name: attribute.name, value } : null;
	};

	const attributesOf = (node) => {
		const live = liveValue(node);
		return Array.from(node.attributes)
			.filter((attribute) => keepAttribute(attribute.name))
			.filter((attribute) => attribute.name !== "id" || referencedIds.has(attribute.value))
			.map(controlsRendered)
			.filter(Boolean)
			.filter((attribute) => !(live && attribute.name === "value"))
			.map((attribute) => {
				if (ID_REFS.includes(attribute.name)) {
					return [attribute.name, attribute.value.split(/\s+/).filter(Boolean).map(idFor).join(" ")];
				}
				return [attribute.name, attribute.value];
			})
			.concat(live || [])
			.sort((a, b) => a[0].localeCompare(b[0]));
	};

	const walk = (node) => {
		if (node.nodeType === Node.TEXT_NODE) {
			// U+2060 (word joiner) is Base UI's live-region nudge (Base UI is
			// still under ReUI's Cascader/Autocomplete): Combobox.Status
			// appends it for ~200ms after mount and ReUI's cascader alternates it
			// per announcement so a repeat is a DOM mutation. Invisible, timing
			// dependent, and meaningless to compare.
			const text = node.textContent.replace(/⁠/g, "").replace(/\s+/g, " ").trim();
			return text ? { text } : null;
		}
		if (node.nodeType !== Node.ELEMENT_NODE || ["SCRIPT", "STYLE", "TEMPLATE"].includes(node.tagName)) {
			return null;
		}
		if (notRendered(node)) {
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
		// A textarea's text child is its defaultValue, which React mirrors from
		// a controlled value and qrp never touches; its live value is reported
		// as `value` (see liveValue) instead.
		if (tag === "svg" || tag === "textarea") {
			return entry;
		}
		const children = Array.from(node.childNodes).map(walk).filter(Boolean);
		return children.length ? { ...entry, children } : entry;
	};

	const root = document.getElementById("example-root");
	const appRoot = document.getElementById("root");
	// Portaled overlays: everything in <body> that is not the app root.
	// recharts measures label text in a hidden span it appends to <body> once
	// (`#recharts_measurement_span`, aria-hidden, holding the last measured
	// text): a measuring tool, not a portal (c-chart-13).
	const portals = Array.from(document.body.children)
		.filter((node) => node !== appRoot && !["SCRIPT", "STYLE"].includes(node.tagName))
		.filter((node) => node.id !== "recharts_measurement_span")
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
		// React internals, and those of Base UI / Floating UI (still under a
		// few ReUI parts), with no styling meaning. Radix's data-radix-* are
		// kept: the diff recognises its scaffolding by them, then ignores them.
		"data-base-ui-", "data-react", "data-floating-ui"
	],
	keepAttributes: ["id", "for", "role", "type", "href", "name", "value", "placeholder", "disabled", "checked", "tabindex", "hidden", "inert", "open", "dir", "contenteditable", "draggable"]
};
