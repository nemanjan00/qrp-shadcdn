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
	// A Base UI Checkbox in the mixed state writes only data-indeterminate
	// (neither data-checked nor data-unchecked); Radix-style is
	// data-state="indeterminate". aria-checked="mixed" is compared as is.
	"data-indeterminate": "indeterminate",
	"data-pressed": "on"
};

/**
 * Slots ReUI itself defines. Their class strings must match verbatim; stock
 * shadcn slots keep qrp-shadcdn's own (new-york v4) classes.
 */
const loadReuiSlots = () => {
	const dir = join(store.paths.ROOT, "reference/src/components/reui");
	return Promise.all([readdir(dir, { recursive: true }), loadStockClasses()])
		.then(([files]) => Promise.all(files.filter((file) => file.endsWith(".tsx")).map((file) => readFile(join(dir, file), "utf8"))))
		.then((sources) => new Set(sources.flatMap((source) => Array.from(source.matchAll(/data-slot="([^"]+)"/g), (match) => match[1]))));
};

// A ReUI part can be a stock shadcn Button or InputGroup wearing a ReUI slot
// (color-picker-trigger, color-picker-fields…). Its ReUI classes stay strict,
// but the classes the stock base brings (base-vega in the reference,
// new-york in qrp-shadcdn) drift like any stock slot's. Such a node is
// recognised by the stock root's group marker in the reference classes.
// A stock PopoverContent wearing a ReUI slot (event-calendar-more-popover) is
// recognised the same way, by base-vega's popup origin class.
// Each marker maps to the sources whose classes it may bring, so a popup's
// stock popover classes are not excused on a ReUI button and vice versa.
const STOCK_BASES = [
	{ marker: "group/button", sources: ["reference/src/components/ui/button.tsx", "reference/src/components/ui/input-group.tsx", "../../components/button.js", "../../components/input-group.js"] },
	{ marker: "group/input-group", sources: ["reference/src/components/ui/button.tsx", "reference/src/components/ui/input-group.tsx", "../../components/button.js", "../../components/input-group.js"] },
	{ marker: "origin-(--transform-origin)", sources: ["reference/src/components/ui/popover.tsx", "../../components/popover.js"] }
];
const stockClasses = new Map();
const classesOf = (file) => readFile(join(store.paths.ROOT, file), "utf8").catch(() => "")
	.then((source) => Array.from(source.matchAll(/"([^"\n]*)"/g), (match) => match[1])
		.flatMap((literal) => literal.split(/\s+/).filter(Boolean)));
const loadStockClasses = () => Promise.all(STOCK_BASES.map((base) => Promise.all(base.sources.map(classesOf))
	.then((lists) => stockClasses.set(base.marker, new Set(lists.flat())))));
const fromStockBase = (expected, name) => STOCK_BASES.some((base) => expected.classes.includes(base.marker) && (stockClasses.get(base.marker) || new Set()).has(name));

// Elements focusable without a tabindex: an explicit tabindex="0" on them is a no-op.
const NATIVELY_FOCUSABLE = ["button", "input", "select", "textarea", "a"];
const MENU_ITEM_ROLES = ["menuitem", "menuitemradio", "menuitemcheckbox"];
// Present on one side only is fine (qrp-shadcdn always writes them); compared when both have them.
const IF_BOTH = ["data-variant", "data-size"];

const canonicalAttributes = (tag, attributes) => {
	// Base UI's Menu roves a tabindex (the highlighted item 0, the rest -1)
	// where qrp's menus keep every item at -1 and move real focus; which item
	// holds focus is compared on its own, so a menu item's tabindex is noise.
	const menuItem = attributes.some(([name, value]) => name === "role" && MENU_ITEM_ROLES.includes(value));
	// A Radix-style tooltip trigger writes data-state="closed|delayed-open|
	// instant-open"; Base UI's writes nothing closed and data-popup-open when
	// open. Fold the Radix values to Base UI's (other state, such as a
	// Toggle's aria-pressed, then reads as on either side).
	const tooltipTrigger = attributes.some(([name, value]) => name === "data-slot" && value === "tooltip-trigger");
	const toggleGroupItem = attributes.some(([name, value]) => name === "data-slot" && value === "toggle-group-item");
	const map = Object.fromEntries(attributes.filter(([name, value]) => {
		return !(name === "tabindex" && value === "0" && NATIVELY_FOCUSABLE.includes(tag)) &&
			!(name === "tabindex" && menuItem) &&
			!(name === "data-state" && tooltipTrigger && value === "closed");
	}).map(([name, value]) => (name === "data-state" && tooltipTrigger && /-open$/.test(value) ? ["data-popup-open", ""] : [name, value]))
		// A single-choice ToggleGroup item is Radix-style role=radio +
		// aria-checked in qrp-shadcdn and a plain toggle with aria-pressed in
		// Base UI: the same pressed state, so fold the radio form to Base UI's.
		.filter(([name, value]) => !(name === "role" && value === "radio" && toggleGroupItem))
		.map(([name, value]) => (name === "aria-checked" && toggleGroupItem ? ["aria-pressed", value] : [name, value])));
	const state = Object.keys(STATE_ATTRIBUTES).find((name) => name in map);
	// A disclosure trigger (Base UI's CollapsibleTrigger, AccordionTrigger)
	// marks open only with `data-panel-open` and nothing when closed, where
	// Radix-style triggers write data-state="open|closed". Its aria-expanded
	// says the same thing, so a trigger with no state reads it from there.
	const expanded = map["aria-expanded"] === "true" ? "open" : "closed";
	// Likewise a Base UI Toggle marks only `data-pressed`, nothing when off,
	// where Radix-style writes data-state="on|off"; aria-pressed says which.
	const pressed = map["aria-pressed"] === "true" ? "on" : "off";
	const withState = state && !map["data-state"]
		? { ...map, "data-state": STATE_ATTRIBUTES[state] }
		: !map["data-state"] && "aria-expanded" in map
			? { ...map, "data-state": expanded }
			: !map["data-state"] && "aria-pressed" in map
				? { ...map, "data-state": pressed }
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

// react-day-picker defaults with no counterpart in qrp-shadcdn's Calendar,
// which is stock-component drift like its classes: the grid's
// aria-multiselectable="false" (the default; "true" is still compared) and
// ordinal day labels ("September 27th, 2026" vs "September 27, 2026") and
// the ", selected" label suffix (the cell's aria-selected still carries it).
const calendarAttributes = (attributes, inCalendar) => {
	if (!inCalendar) {
		return attributes;
	}
	return Object.fromEntries(Object.entries(attributes)
		.filter(([name, value]) => !(name === "aria-multiselectable" && value === "false"))
		.map(([name, value]) => (name === "aria-label" ? [name, value.replace(/(\d+)(?:st|nd|rd|th)\b/g, "$1").replace(/, selected$/, "")] : [name, value])));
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
	// Inside a stock Calendar (react-day-picker in the reference, qrp-shadcdn's
	// own Calendar here) every node is drawn by the component, not the example.
	const inCalendar = options.inCalendar || (expected.attributes || []).some(([name, value]) => name === "data-slot" && value === "calendar");
	const expectedAttributes = calendarAttributes(canonicalAttributes(expected.tag, expected.attributes), inCalendar);
	const actualAttributes = calendarAttributes(canonicalAttributes(actual.tag, actual.attributes), inCalendar);
	const attributeDiffs = Array.from(new Set([...Object.keys(expectedAttributes), ...Object.keys(actualAttributes)]))
		.filter((name) => expectedAttributes[name] !== actualAttributes[name])
		.filter((name) => !IF_BOTH.includes(name) || (name in expectedAttributes && name in actualAttributes))
		.map((name) => ({ kind: "attribute", path: here, name, expected: expectedAttributes[name], actual: actualAttributes[name] }));

	const slot = expectedAttributes["data-slot"];
	// Unslotted nodes come from the example itself; ReUI slots from ReUI primitives.
	// (Unslotted nodes inside a stock Calendar are the Calendar's own.)
	const strictClasses = (!slot && !inCalendar) || options.reuiSlots.has(slot);
	const missing = expected.classes.filter((name) => !actual.classes.includes(name));
	const extra = actual.classes.filter((name) => !expected.classes.includes(name));
	const ownDrift = missing.concat(extra).some((name) => !fromStockBase(expected, name));
	const classDiffs = (missing.length || extra.length) && expected.tag !== "svg"
		? [{ kind: strictClasses && ownDrift ? "class" : "shadcn-class", path: here, missing, extra }]
		: [];
	// An icon a stock part draws itself (NativeSelect's chevron, slot
	// native-select-icon) carries that part's base-vega classes, which drift
	// like any stock slot's: only a ReUI or example icon's classes are strict.
	// The chevron a stock SelectTrigger draws itself (no slot of its own)
	// carries base-vega vs new-york classes like the trigger does.
	const stockIcon = !strictClasses || options.parentSlot === "select-trigger";
	// The glyph inside a stock Checkbox's indicator is the stock part's own
	// drawing: base-vega shows its check for the mixed state too, new-york
	// qrp-shadcdn a minus. Drift like the part's classes, not an example icon.
	const stockGlyph = options.parentSlot === "checkbox-indicator";
	const iconDiffs = expected.tag === "svg"
		? lucideDiff(expected, actual, here).map((entry) => {
			if (entry.kind === "icon" && stockGlyph) {
				return { kind: "shadcn-class", path: entry.path, missing: [entry.expected].filter(Boolean), extra: [entry.actual].filter(Boolean) };
			}
			return entry.kind === "class" && stockIcon ? { ...entry, kind: "shadcn-class" } : entry;
		})
		: [];
	const focusDiffs = Boolean(expected.focused) === Boolean(actual.focused)
		? []
		: [{ kind: "focus", path: here, expected: Boolean(expected.focused), actual: Boolean(actual.focused) }];

	const expectedChildren = expected.children || [];
	const actualChildren = actual.children || [];
	const childDiffs = Array.from({ length: Math.max(expectedChildren.length, actualChildren.length) }, (_, index) => {
		return diffNodes(expectedChildren[index], actualChildren[index], here, { ...options, parentSlot: slot, inCalendar });
	}).flat();
	return [...attributeDiffs, ...classDiffs, ...iconDiffs, ...focusDiffs, ...childDiffs];
};

// Icons only need the same lucide glyph and the classes the example put on them.
const lucideDiff = (expected, actual, path) => {
	const glyph = (node) => node.classes.find((name) => name.startsWith("lucide-")) || null;
	// lucide-react also stamps every alias of a glyph (`lucide-circle-alert
	// lucide-alert-circle lucide-circle-exclamation-point`), sorted, so the
	// first one is not the canonical name: any shared lucide-* class is the
	// same glyph.
	const glyphs = (node) => node.classes.filter((name) => name.startsWith("lucide-"));
	const sameGlyph = glyphs(expected).length === 0 && glyphs(actual).length === 0 ||
		glyphs(actual).some((name) => glyphs(expected).includes(name));
	const own = (node) => node.classes.filter((name) => name !== "lucide" && !name.startsWith("lucide-"));
	const missing = own(expected).filter((name) => !own(actual).includes(name));
	return [
		...(sameGlyph ? [] : [{ kind: "icon", path, expected: glyph(expected), actual: glyph(actual) }]),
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

// Base UI / Floating UI portal scaffolding that carries no meaning for a port:
// the FloatingPortal container (an unstyled `<div id>` at the top of <body>),
// its focus guards (`<span data-type="inside|outside" aria-hidden tabindex=0>`)
// and the `<span aria-owns>` it leaves next to the trigger. qrp's layers
// portal the content node itself and trap focus without guard spans. Ids are
// renumbered afterwards (both sides, same walk) so a dropped node does not
// shift every later `#idN` reference.
const ID_REF_ATTRIBUTES = ["id", "for", "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-activedescendant", "list"];
const attributeKeys = (node) => (node.attributes || []).map(([name]) => name).sort().join(",");
const isBare = (node, tag) => node.tag === tag && !(node.children || []).length && !node.classes.length;
const isFocusGuard = (node) => isBare(node, "span") && ((attributeKeys(node) === "aria-hidden,data-type,tabindex" &&
	node.attributes.some(([name, value]) => name === "data-type" && (value === "inside" || value === "outside"))) ||
	// The pair FloatingFocusManager puts around an open popover's trigger.
	(attributeKeys(node) === "aria-hidden,tabindex" && node.attributes.some(([name, value]) => name === "tabindex" && value === "0")));
const isOwnsMarker = (node) => isBare(node, "span") && attributeKeys(node) === "aria-owns";
const isPortalContainer = (node) => node.tag === "div" && !node.classes.length && (attributeKeys(node) === "id" ||
	// base-vega's DialogPortal (and the AlertDialog/Sheet ones built on it)
	// is the same container with a data-slot of its own; qrp-shadcdn
	// portals the overlay and content nodes themselves.
	// (Its id is dropped by normalize when nothing references it.)
	((attributeKeys(node) === "data-slot,id" || attributeKeys(node) === "data-slot") && /^(dialog|alert-dialog|sheet)-portal$/.test(attributeOf(node, "data-slot"))));
// The Positioner around a Base UI popup (role=presentation plus placement
// data, `isolate z-50`): qrp anchors the content node itself.
const isPositioner = (node) => node.tag === "div" && (node.children || []).length > 0 &&
	node.attributes.some(([name, value]) => name === "role" && value === "presentation") &&
	node.attributes.some(([name]) => name === "data-side");
// Base UI Menu's internal backdrop: an empty `<div role="presentation">`
// portaled beside the menu's Positioner. qrp's menus dismiss on outside press
// without one.
const isMenuBackdrop = (node) => isBare(node, "div") && (attributeKeys(node) === "role" ||
	// A modal Dialog's internal backdrop is the same, plus aria-hidden (the
	// styled DialogOverlay beside it is compared as usual).
	(attributeKeys(node) === "aria-hidden,role" && attributeOf(node, "aria-hidden") === "true")) &&
	node.attributes.some(([name, value]) => name === "role" && value === "presentation");
const stripScaffolding = (nodes) => nodes
	.filter((node) => node.text !== undefined || !(isFocusGuard(node) || isOwnsMarker(node)))
	.map((node) => (node.children ? { ...node, children: stripScaffolding(node.children) } : node));
const renumberIds = (trees) => {
	const ids = new Map();
	const idFor = (token) => {
		if (!ids.has(token)) {
			ids.set(token, `#id${ids.size + 1}`);
		}
		return ids.get(token);
	};
	const walk = (node) => {
		if (node.text !== undefined) {
			return node;
		}
		const attributes = node.attributes.map(([name, value]) => (ID_REF_ATTRIBUTES.includes(name)
			? [name, value.split(" ").filter(Boolean).map(idFor).join(" ")]
			: [name, value]));
		return { ...node, attributes, ...(node.children ? { children: node.children.map(walk) } : {}) };
	};
	return trees.map((nodes) => nodes.map(walk));
};
// The stock ScrollArea (`div[data-slot=scroll-area]`) differs by framework,
// not by port: Radix-style qrp-shadcdn wraps the viewport's content in a bare
// `display: table` div and always renders its scrollbars (data-state=hidden),
// while Base UI renders none of that wrapper, mounts a scrollbar only on
// overflow (one composed as a child even inside the viewport) plus an empty
// Corner div, adds role=presentation to the root and hides the native bar with
// `base-ui-disable-scrollbar` where qrp-shadcdn uses `no-scrollbar`. Only
// those exact parts are folded; everything inside the viewport still compares.
const slotOf = (node) => (node.attributes || []).find(([name]) => name === "data-slot")?.[1];
const isScrollbar = (node) => node.text === undefined && slotOf(node) === "scroll-area-scrollbar";
// Base UI's Corner: an empty, unstyled div (at most aria-hidden) next to the scrollbars.
const isCorner = (node) => node.text === undefined && node.tag === "div" && !node.classes.length && !(node.children || []).length &&
	node.attributes.every(([name]) => name === "aria-hidden");
const normalizeScrollViewport = (node) => {
	// A ScrollBar composed as a child lands inside Base UI's viewport.
	const children = (node.children || []).filter((child) => !isScrollbar(child));
	const sole = children.length === 1 && children[0].text === undefined && children[0].tag === "div" &&
		!children[0].classes.length && !children[0].attributes.length ? children[0].children || [] : children;
	return {
		...node,
		// Base UI drops the viewport out of the tab order (-1) while nothing
		// overflows; qrp-shadcdn keeps it at 0.
		attributes: node.attributes.filter(([name]) => name !== "tabindex"),
		classes: node.classes.map((name) => (name === "base-ui-disable-scrollbar" ? "no-scrollbar" : name)),
		children: sole
	};
};
// Stock-component attributes that differ by framework default, not by port:
// - Separator: Radix (qrp-shadcdn) defaults to decorative (role="none", no
//   aria-orientation); Base UI always writes role="separator" + orientation.
// - Button: Base UI mirrors `disabled` as data-disabled; the native attribute
//   is still compared.
// - Input: Base UI's Field gives every input a generated id; dropped only
//   when nothing on the page references it.
// - Tabs: Base UI writes data-orientation on the list and aria-disabled on
//   triggers and marks the active tab with data-active, Radix writes
//   aria-orientation and data-state=active|inactive. aria-selected and
//   hidden panels still carry the selection.
const SEPARATOR_A11Y = ["role", "aria-orientation"];
const TABS_SLOTS = ["tabs-list", "tabs-trigger", "tabs-content"];
const TABS_ATTRIBUTES = ["data-state", "data-orientation", "aria-orientation"];
const ID_REFERENCES = ["for", "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-activedescendant", "list"];
const referencedIds = (nodes) => nodes.flatMap((node) => (node.text !== undefined ? [] : [
	...node.attributes.filter(([name]) => ID_REFERENCES.includes(name)).flatMap(([, value]) => value.split(" ")),
	...referencedIds(node.children || [])
]));
const stockAttributes = (node, referenced) => {
	const slot = slotOf(node);
	const has = (name) => node.attributes.some(([key]) => key === name);
	return node.attributes.filter(([name, value]) => {
		if (slot === "separator") {
			return !SEPARATOR_A11Y.includes(name);
		}
		// Base UI's Backdrop (DialogOverlay) is aria-hidden role=presentation;
		// qrp-shadcdn's overlay is a plain div. Base UI's modal Popup leaves
		// aria-modal off (it makes the outside inert); qrp-shadcdn's sets it.
		if (/^(dialog|alert-dialog|sheet)-overlay$/.test(slot) && ((name === "role" && value === "presentation") || (name === "aria-hidden" && value === "true"))) {
			return false;
		}
		if (/^(dialog|alert-dialog|sheet)-content$/.test(slot) && name === "aria-modal" && value === "true") {
			return false;
		}
		// (Base UI's Input mirrors it the same way.)
		if ((slot === "button" || slot === "input") && name === "data-disabled") {
			return !has("disabled");
		}
		// base-vega's ItemGroup is role="list" over role-less Items (invalid
		// ARIA ownership); qrp-shadcdn's Item adds role="listitem".
		if (slot === "item" && name === "role" && value === "listitem") {
			return false;
		}
		// Base UI marks a disabled Checkbox's indicator data-disabled; the root
		// carries the disabled state on both sides (folded below).
		if (slot === "checkbox-indicator" && name === "data-disabled") {
			return false;
		}
		if (slot === "input" && name === "id") {
			return referenced.has(value);
		}
		// Select: qrp-shadcdn's trigger (Radix-style) writes
		// aria-autocomplete="none"; Base UI's does not.
		if (slot === "select-trigger" && name === "aria-autocomplete") {
			return false;
		}
		// Base UI's DialogTrigger always gets a generated id (useBaseUiId);
		// qrp-shadcdn's marks the child without one. Same rule as an input's.
		// (Base UI's Sheet is its Dialog, so sheet-trigger too.)
		// Base UI's PopoverTrigger gets one the same way (gantt-1's Settings).
		if ((slot === "dialog-trigger" || slot === "sheet-trigger" || slot === "popover-trigger") && name === "id") {
			return referenced.has(value);
		}
		// InputGroupInput/Textarea are the stock Input/Textarea under another
		// slot, so Base UI's generated id comes along; same rule as above.
		if (slot === "input-group-control" && name === "id") {
			return referenced.has(value);
		}
		// base-vega's InputGroupText is a bare span; qrp-shadcdn's carries
		// data-slot="input-group-text". Its classes are identical.
		if (slot === "input-group-text" && name === "data-slot") {
			return false;
		}
		// Base UI's Checkbox root gets a generated id too (folded from the
		// span+input pair above); qrp-shadcdn's has one only when asked.
		// Dropped only when nothing references it, like an input's.
		if ((slot === "checkbox" || slot === "switch" || slot === "radio-group-item") && name === "id") {
			return referenced.has(value);
		}
		if (TABS_SLOTS.includes(slot)) {
			return !TABS_ATTRIBUTES.includes(name) && !(name === "aria-disabled" && value === "false");
		}
		// ToggleGroup: Base UI writes data-orientation on the group and
		// aria-disabled="false" on every item, and roves the tab stop from the
		// last FOCUSED item where Radix-style qrp-shadcdn roves from the pressed
		// one. aria-pressed (the state) still compares.
		if (slot === "toggle-group") {
			return name !== "data-orientation";
		}
		if (slot === "toggle-group-item") {
			return name !== "tabindex" && !(name === "aria-disabled" && value === "false");
		}
		// Base UI's Popover popup is tabindex=-1 so its focus manager can
		// focus the popup itself; qrp-shadcdn's content is not. Which element
		// holds focus is compared on its own (gantt-1's Settings popover).
		if (slot === "popover-content" && name === "tabindex" && value === "-1") {
			return false;
		}
		return true;
	});
};
// The stock Progress differs by framework, not by port: Base UI wraps the
// indicator in a `progress-track` div, appends a presentational `<span
// role=presentation>` and writes aria-valuetext; Radix-style qrp-shadcdn
// puts the indicator straight in the root and marks root and indicator with
// data-state=loading|complete. role and aria-value{now,min,max} still compare.
const PROGRESS_FRAMEWORK_ATTRIBUTES = ["aria-valuetext", "data-state"];
const withoutProgressAttributes = (node) => ({
	...node,
	attributes: node.attributes.filter(([name]) => !PROGRESS_FRAMEWORK_ATTRIBUTES.includes(name))
});
const normalizeProgress = (node) => ({
	...withoutProgressAttributes(node),
	children: (node.children || [])
		.filter((child) => !(child.text === undefined && child.tag === "span" && child.attributes.some(([name, value]) => name === "role" && value === "presentation")))
		.flatMap((child) => (slotOf(child) === "progress-track" ? child.children || [] : [child]))
		.map((child) => (slotOf(child) === "progress-indicator" ? withoutProgressAttributes(child) : child))
});
// Base UI's Select renders a shadow `<input aria-hidden tabindex=-1>` (the
// form value) right after its trigger; qrp-shadcdn's Select has none.
const isSelectShadowInput = (node, previous) => Boolean(previous) && previous.text === undefined && slotOf(previous) === "select-trigger" &&
	node.text === undefined && node.tag === "input" && attributeOf(node, "aria-hidden") === "true" && attributeOf(node, "tabindex") === "-1";
const normalizeStock = (nodes, referenced) => nodes.filter((node, index) => !isSelectShadowInput(node, nodes[index - 1])).map((node) => {
	if (node.text !== undefined) {
		return node;
	}
	const children = node.children ? normalizeStock(node.children, referenced) : node.children;
	const attributes = stockAttributes(node, referenced);
	// The stock RadioGroup's indicator dot: base-vega draws a `span`,
	// new-york a lucide Circle `svg`. The indicator slot itself (and its
	// data-state) still compares; only its drawing is dropped (c-filters-8).
	if (slotOf(node) === "radio-group-indicator") {
		return { ...node, attributes, children: [] };
	}
	// A stock menu checkbox item's indicator: base-vega's slotted span wraps
	// Base UI's CheckboxItemIndicator (a span, mounted only while checked)
	// around the check; new-york qrp-shadcdn's unslotted span always holds a
	// check and a minus icon and shows one by `display`. Folded to the
	// slotted span holding the check while the item is checked (c-data-grid-20).
	if (attributeOf(node, "role") === "menuitemcheckbox" && children) {
		const checked = attributeOf(node, "aria-checked") === "true";
		const firstSvg = (list) => list.reduce((found, child) => found || (child.text !== undefined ? null : child.tag === "svg" ? child : firstSvg(child.children || [])), null);
		const isIndicator = (child, index) => index === 0 && child.text === undefined && child.tag === "span" &&
			(/-checkbox-item-indicator$/.test(slotOf(child) || "") || (child.children || []).every((inner) => inner.text === undefined && inner.tag === "svg"));
		const folded = children.map((child, index) => (isIndicator(child, index) ? {
			...child,
			attributes: child.attributes.filter(([name]) => name !== "data-slot").concat([["data-slot", `${slotOf(node)}-indicator`]]),
			children: checked && firstSvg(child.children || []) ? [firstSvg(child.children || [])] : []
		} : child));
		return { ...node, attributes, children: folded };
	}
	if (slotOf(node) === "progress") {
		return normalizeProgress({ ...node, attributes, ...(children ? { children } : {}) });
	}
	if (slotOf(node) !== "scroll-area") {
		return { ...node, attributes, ...(children ? { children } : {}) };
	}
	return {
		...node,
		attributes: attributes.filter(([name, value]) => !(name === "role" && value === "presentation")),
		children: (children || []).filter((child) => !isScrollbar(child) && !isCorner(child))
			.map((child) => (slotOf(child) === "scroll-area-viewport" ? normalizeScrollViewport(child) : child))
	};
});
const normalizeScrollAreas = (nodes, all) => normalizeStock(nodes, new Set(referencedIds(all)));

// Base UI's Checkbox is a `span[role=checkbox]` followed by a hidden native
// `input[type=checkbox]` that its label points at (`for`), and it names itself
// with aria-labelledby to the label's generated id. Radix-style qrp-shadcdn's
// is a `button[type=button][role=checkbox]` the label points at directly.
// Folded to one shape: same role, state, checked-ness and label association.
const attributeOf = (node, name) => (node.attributes.find(([key]) => key === name) || [])[1];
// Base UI's Switch has the same span + shadow input shape (role=switch), and
// so does its Radio (span[role=radio] + input[type=radio]; c-filters-8).
const CHECK_ROOT_SLOTS = ["checkbox", "switch", "radio-group-item"];
const isCheckboxRoot = (node) => Boolean(node) && node.text === undefined && CHECK_ROOT_SLOTS.includes(slotOf(node));
const isShadowCheckbox = (node) => Boolean(node) && node.text === undefined && node.tag === "input" &&
	["checkbox", "radio"].includes(attributeOf(node, "type")) && attributeOf(node, "aria-hidden") === "true" && attributeOf(node, "tabindex") === "-1";
const foldCheckboxes = (nodes) => {
	const relabel = new Map();
	const labelIds = new Set();
	// A root with no id of its own (a Base UI Switch given `id`, which lands on
	// the shadow input: c-event-calendar-3) takes over the input's id, so a
	// label's `for` keeps pointing at the control.
	const adoptedIds = new Map();
	const collect = (list) => list.forEach((node, index) => {
		if (node.text !== undefined) {
			return;
		}
		if (isCheckboxRoot(node) && node.tag === "span" && isShadowCheckbox(list[index + 1])) {
			const inputId = attributeOf(list[index + 1], "id");
			if (inputId && !attributeOf(node, "id")) {
				adoptedIds.set(node, inputId);
			}
			relabel.set(inputId, attributeOf(node, "id") || inputId);
			(attributeOf(node, "aria-labelledby") || "").split(" ").filter(Boolean).forEach((id) => labelIds.add(id));
		}
		collect(node.children || []);
	});
	collect(nodes);
	const fold = (list) => list
		.filter((node, index) => !(isShadowCheckbox(node) && isCheckboxRoot(list[index - 1]) && list[index - 1].tag === "span"))
		.map((node, index, kept) => {
			if (node.text !== undefined) {
				return node;
			}
			const root = isCheckboxRoot(node);
			// A shadow input kept beside a ReUI-slotted span[role=checkbox]
			// (gantt-row-checkbox): its `checked` attribute is React's mount-time
			// mirror (set only when the input mounts checked, never updated), so
			// it says when React last remounted the row, not whether it is
			// checked. The span's aria-checked carries the state.
			const shadowBesideSpan = isShadowCheckbox(node) && index > 0 && kept[index - 1].tag === "span" &&
				attributeOf(kept[index - 1], "role") === "checkbox";
			// A disabled Base UI root is aria-disabled="true" + tabindex="-1" on
			// the span; the Radix-style button is natively `disabled`.
			const spanDisabled = root && node.tag === "span" && attributeOf(node, "aria-disabled") === "true";
			const attributes = node.attributes
				.filter(([name]) => !(shadowBesideSpan && name === "checked"))
				.filter(([name, value]) => !(root && (name === "type" || (name === "aria-labelledby" && node.tag === "span"))) &&
					!(!root && name === "id" && labelIds.has(value)) &&
					!(spanDisabled && (name === "aria-disabled" || (name === "tabindex" && value === "-1"))))
				.concat(spanDisabled ? [["disabled", ""]] : [])
				.concat(adoptedIds.has(node) ? [["id", adoptedIds.get(node)]] : [])
				.map(([name, value]) => (name === "for" && relabel.has(value) ? [name, relabel.get(value)] : [name, value]));
			return { ...node, tag: root ? "button" : node.tag, attributes, ...(node.children ? { children: fold(node.children) } : {}) };
		});
	return fold(nodes);
};

const withoutScaffolding = (dom) => {
	const tree = foldCheckboxes(stripScaffolding(dom.tree));
	const stripped = foldCheckboxes(stripScaffolding(dom.portals));
	const all = tree.concat(stripped);
	// Recursive: Floating UI portals a popup opened from inside another (a
	// menu in a popover) into the parent's container, so containers nest.
	const unwrap = (node) => (isPortalContainer(node) || isPositioner(node) ? (node.children || []).flatMap(unwrap) : [node]);
	const portals = normalizeScrollAreas(stripped, all).flatMap(unwrap)
		.filter((node) => !isMenuBackdrop(node));
	const [renumberedTree, renumbered] = renumberIds([normalizeScrollAreas(tree, all), portals]);
	return { tree: renumberedTree, portals: renumbered };
};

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
			const expectedDom = withoutScaffolding(expected.dom);
			const actualDom = withoutScaffolding(actual.dom);
			const domDiffs = [
				...diffNodes({ tag: "root", classes: [], attributes: [], children: expectedDom.tree }, { tag: "root", classes: [], attributes: [], children: actualDom.tree }, "", options),
				...diffNodes({ tag: "portals", classes: [], attributes: [], children: expectedDom.portals }, { tag: "portals", classes: [], attributes: [], children: actualDom.portals }, "", options)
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
