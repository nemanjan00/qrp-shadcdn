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
	// from inside a not-rendered part (hidden slot, see notRendered below) does
	// not count: React unmounts a closed CollapsiblePanel with its triggers, qrp
	// keeps them hidden, still pointing at a live panel (c-stepper-43).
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
	// React unmounts it (Base UI's AvatarImage before load, AvatarFallback
	// after, a closed CollapsiblePanel), qrp keeps the node and toggles
	// `hidden`. Neither side renders it.
	const notRendered = (node) => node.getAttribute("hidden") === "" && Boolean(node.dataset.slot) &&
		getComputedStyle(node).display === "none";
	// …and so an aria-controls pointing at such a part points at nothing, as
	// Base UI drops it while the panel is unmounted. The same goes for a
	// closed popup's trigger (color-picker, menus): Base UI writes
	// aria-controls only while open, qrp keeps the id of the detached content,
	// which would also shift every later #idN. A dangling id is dropped.
	// aria-describedby likewise: qrp-shadcdn's hover Tooltip points its
	// trigger at the (detached) content while closed; Base UI writes nothing.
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

	// A hover Tooltip's trigger state is framework detail: Radix-style
	// qrp-shadcdn writes data-state="closed|delayed-open|instant-open" on it
	// (marked data-qs-role=tooltip-trigger), Base UI writes nothing while
	// closed and data-popup-open (folded to data-state=open) while open.
	const tooltipTriggerState = (node) => (attribute) => {
		if (attribute.name !== "data-state" || node.getAttribute("data-qs-role") !== "tooltip-trigger") {
			return attribute;
		}
		return attribute.value === "closed" ? null : { name: attribute.name, value: "open" };
	};

	// While a modal is open Base UI (Floating UI's markOthers) hides the rest
	// of the page from assistive tech with aria-hidden, walking down around
	// every [aria-live] region so those stay audible: it lands on whichever
	// siblings of a live region's ancestors happen to exist (an EventCalendar's
	// nav buttons beside its aria-live title, c-event-calendar-3). qrp-shadcdn
	// makes the outside inert at the top level instead. Same intent, different
	// nodes: such an aria-hidden is dropped on both sides while a modal is open.
	const modal = document.querySelector("[role=dialog][aria-modal=true], [role=alertdialog][aria-modal=true], [data-slot$=dialog-overlay], [data-slot=sheet-overlay]");
	const liveRegions = modal ? Array.from(document.querySelectorAll("[aria-live]")) : [];
	const modalHidden = (node) => Boolean(modal) && !node.closest("[role=dialog], [role=alertdialog]") &&
		Boolean(node.parentElement) && liveRegions.some((region) => node.parentElement.contains(region) && !node.contains(region));
	const attributesOf = (node) => {
		const live = liveValue(node);
		return Array.from(node.attributes)
			.filter((attribute) => keepAttribute(attribute.name))
			.filter((attribute) => !(attribute.name === "aria-hidden" && attribute.value === "true" && modalHidden(node)))
			.filter((attribute) => attribute.name !== "id" || referencedIds.has(attribute.value))
			.map(tooltipTriggerState(node))
			.filter(Boolean)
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
			// U+2060 (word joiner) is Base UI's live-region nudge: Combobox.Status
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
