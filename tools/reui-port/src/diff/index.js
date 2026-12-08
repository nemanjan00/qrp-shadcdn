import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import store from "../store/index.js";
import look from "../look/index.js";

// Share of differing pixels: above SOFT is reported, above HARD fails. Stock
// shadcn parts keep new-york v4 styling, so small drift is expected.
const PIXEL_SOFT = 0.005;
const PIXEL_HARD = 0.03;
const PIXEL_THRESHOLD = 0.15;
// Attributes that carry meaning on both sides. Other data-* are framework detail.
const STRICT_DATA = ["data-slot", "data-state", "data-orientation", "data-disabled", "data-variant", "data-size", "data-side", "data-align", "data-invalid"];
// Base UI state attributes, folded into Radix-style data-state, which qrp-shadcdn
// uses. The reference is radix-vega, but a few ReUI parts are still built on
// Base UI there (Autocomplete, Cascader, Combobox, NumberField, the data grid's
// scroll area, Questionnaire's choices): only the markers those write are listed.
const STATE_ATTRIBUTES = {
	"data-open": "open",
	"data-popup-open": "open",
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
	const dir = join(look.reference, "src/components/reui");
	return Promise.all([readdir(dir, { recursive: true }), loadStockClasses()])
		.then(([files]) => Promise.all(files.filter((file) => file.endsWith(".tsx")).map((file) => readFile(join(dir, file), "utf8"))))
		.then((sources) => new Set(sources.flatMap((source) => Array.from(source.matchAll(/data-slot="([^"]+)"/g), (match) => match[1]))));
};

// A ReUI part can be a stock shadcn Button or InputGroup wearing a ReUI slot
// (color-picker-trigger, color-picker-fields…). Its ReUI classes stay strict,
// but the classes the stock base brings (radix-vega in the reference,
// new-york in qrp-shadcdn) drift like any stock slot's. Such a node is
// recognised by the stock root's group marker in the reference classes.
// A stock PopoverContent wearing a ReUI slot (event-calendar-more-popover) is
// recognised the same way, by radix-vega PopoverContent's own origin variable
// (`--radix-popover-content-transform-origin`, which no other popup uses; the
// Base UI `origin-(--transform-origin)` is shared by every Base UI popup, so
// it would excuse a Cascader's or Combobox's own classes).
// Each marker maps to the sources whose classes it may bring, so a popup's
// stock popover classes are not excused on a ReUI button and vice versa.
//
// The same recognition covers stock parts whose slot ReUI reuses or that have
// no slot at all, which would otherwise be compared as the example's own
// classes. `markers` must all be on the reference node (and `parentSlot`, when
// given, is the slot of its parent); only names from the listed sources are
// excused, so the example's own classes on such a node stay strict:
// - A stock Badge: ReUI's own reui/badge.tsx also writes data-slot="badge",
//   so the slot alone looks like ReUI's (c-checkbox-22, c-emoji-picker-4).
//   Only the stock Badge carries `group/badge`.
// - A stock Checkbox in a ReUI slot (gantt-row-checkbox, c-gantt-2), by
//   radix-vega Checkbox's own `group-has-disabled/field:opacity-50`.
// - ButtonGroupText, which has no data-slot in shadcn (c-button-group-29,
//   c-signature-pad-5): its base signature inside a ButtonGroup, minus the
//   colors an example may override (c-button-group-5 passes bg-transparent).
// - input-otp's container div (no slot; InputOTP passes the stock classes
//   as containerClassName): radix-vega's `cn-input-otp` marker (c-input-otp-1).
// - A ResizableHandle's grip (an unslotted div the handle draws itself,
//   c-resizable-4): its base signature inside resizable-handle.
const STOCK_BASES = [
	{ markers: ["group/button"], sources: ["reference/src/components/ui/button.tsx", "reference/src/components/ui/input-group.tsx", "../../components/button.js", "../../components/input-group.js"] },
	{ markers: ["group/input-group"], sources: ["reference/src/components/ui/button.tsx", "reference/src/components/ui/input-group.tsx", "../../components/button.js", "../../components/input-group.js"] },
	{ markers: ["origin-(--radix-popover-content-transform-origin)"], sources: ["reference/src/components/ui/popover.tsx", "../../components/popover.js"] },
	{ markers: ["group/badge"], sources: ["reference/src/components/ui/badge.tsx", "../../components/badge.js"] },
	{ markers: ["group-has-disabled/field:opacity-50"], sources: ["reference/src/components/ui/checkbox.tsx", "../../components/checkbox.js"] },
	{ markers: ["border", "rounded-md", "shadow-xs", "font-medium", "[&_svg]:pointer-events-none", "[&_svg:not([class*='size-'])]:size-4"], parentSlot: "button-group", sources: ["reference/src/components/ui/button-group.tsx", "../../components/button-group.js"] },
	{ markers: ["cn-input-otp"], sources: ["reference/src/components/ui/input-otp.tsx", "../../components/input-otp.js"] },
	// A stock Alert shares ReUI Alert's slots (alert, alert-description), so
	// it is known by its stock base classes (c-autocomplete-12's toast).
	{ markers: ["group/alert"], sources: ["reference/src/components/ui/alert.tsx", "../../components/alert.js"] },
	{ markers: ["[&_p:not(:last-child)]:mb-4"], sources: ["reference/src/components/ui/alert.tsx", "../../components/alert.js"] },
	{ markers: ["z-10", "h-6", "w-1", "rounded-lg", "bg-border"], parentSlot: "resizable-handle", sources: ["reference/src/components/ui/resizable.tsx", "../../components/resizable.js"] }
];
const stockClasses = new Map();
// "reference/…" sources are read from the look's reference app (src/look).
const sourcePath = (file) => (file.startsWith("reference/") ? join(look.reference, file.slice("reference/".length)) : join(store.paths.ROOT, file));
const classesOf = (file) => readFile(sourcePath(file), "utf8").catch(() => "")
	.then((source) => Array.from(source.matchAll(/"([^"\n]*)"/g), (match) => match[1])
		.flatMap((literal) => literal.split(/\s+/).filter(Boolean)));
// The app-level Toaster (see isEmptyToaster) is drawn by sonner in the
// reference, styled by sonner's own stylesheet through data attributes, with
// no classes but the `toaster group` shadcn passes; qrp-shadcdn's draws the
// same look with Tailwind classes. Inside it, only names from those two
// sources are excused: a class an example passes to toast() stays strict.
const TOASTER_SOURCES = ["reference/src/App.tsx", "../../components/sonner.js", "../../utils/toaster.js"];
const toasterClasses = new Set();
const loadStockClasses = () => Promise.all(STOCK_BASES.map((base) => Promise.all(base.sources.map(classesOf))
	.then((lists) => stockClasses.set(base, new Set(lists.flat())))))
	.then(() => Promise.all(TOASTER_SOURCES.map(classesOf)))
	.then((lists) => lists.flat().forEach((name) => toasterClasses.add(name)));
const isStockBase = (base, expected, parentSlot) => base.markers.every((marker) => expected.classes.includes(marker)) &&
	(!base.parentSlot || base.parentSlot === parentSlot);
const fromStockBase = (expected, name, parentSlot) => STOCK_BASES.some((base) => isStockBase(base, expected, parentSlot) && (stockClasses.get(base) || new Set()).has(name));

// Elements focusable without a tabindex: an explicit tabindex="0" on them is a no-op.
const NATIVELY_FOCUSABLE = ["button", "input", "select", "textarea", "a"];
// Present on one side only is fine (qrp-shadcdn always writes them); compared when both have them.
const IF_BOTH = ["data-variant", "data-size"];
// ARIA states whose "false" is the spec default, so writing it says nothing an
// absent attribute doesn't (Radix writes aria-disabled="false" on roving items,
// react-day-picker aria-multiselectable="false", qrp-shadcdn aria-required="false"
// …). "true" and every other value still compare. aria-expanded/-pressed/
// -checked/-selected are not listed: their "false" means "is expandable /
// a toggle / checkable / selectable", which absent does not.
const ARIA_FALSE_DEFAULTS = ["aria-disabled", "aria-required", "aria-invalid", "aria-readonly", "aria-busy", "aria-multiselectable", "aria-hidden", "aria-haspopup", "aria-atomic", "aria-modal", "aria-multiline"];
// Roles of a plain div/span that change nothing: a generic element already
// has no semantics, so role="presentation"/"none" on it is a no-op (Radix's
// ScrollArea content wrapper, Base UI's positioners/roots).
const GENERIC_TAGS = ["div", "span"];
const NO_OP_ROLES = ["presentation", "none"];
// Implicit ARIA values per role (WAI-ARIA 1.2), spelled out on one side only:
// a combobox pops up a listbox unless it says otherwise (qrp-shadcdn's
// SelectTrigger writes aria-haspopup="listbox", Radix's not), and a menu is
// vertical (Radix's MenuContent writes aria-orientation="vertical"). Any
// other value still compares.
const IMPLICIT_ARIA = {
	"aria-haspopup": { combobox: "listbox" },
	"aria-orientation": { menu: "vertical", listbox: "vertical", tree: "vertical", scrollbar: "vertical", menubar: "horizontal", tablist: "horizontal", toolbar: "horizontal", slider: "horizontal", separator: "horizontal" }
};
// Roles of a Radix button-based check control (see `value` below).
const CHECK_ROLES = ["checkbox", "switch", "radio"];
// Menu items: Radix roves a tabindex over them (the highlighted item 0, the
// rest -1) where qrp-shadcdn keeps every item at -1 and moves real focus.
// Tab never moves within an open menu, so it is bookkeeping; which item holds
// focus is compared on its own. A menubar's triggers are role=menuitem too,
// but their roving tab stop is the menubar's one entry in the page's tab
// order, so it still compares.
const MENU_ITEM_ROLES = ["menuitem", "menuitemradio", "menuitemcheckbox"];
// Radix's RovingFocusGroup stamps data-orientation on every menu part; no
// menu style in radix-vega or new-york reads it.
const MENU_SLOT = /^(dropdown-menu|context-menu|menubar)(-|$)/;

/**
 * One node's attributes, reduced to what carries meaning.
 * @param {string} tag
 * @param {Array<[string, string]>} attributes
 * @param {object} context
 * @param {boolean} context.inForm  inside a <form>
 * @param {string} context.dir  the direction inherited from the ancestors
 */
const canonicalAttributes = (tag, attributes, context) => {
	const role = (attributes.find(([name]) => name === "role") || [])[1];
	const slot = (attributes.find(([name]) => name === "data-slot") || [])[1] || "";
	const has = (key) => attributes.some(([name]) => name === key);
	const map = Object.fromEntries(attributes.filter(([name, value]) => {
		if (name === "tabindex" && value === "0" && NATIVELY_FOCUSABLE.includes(tag)) {
			return false;
		}
		// While a modal Radix layer is open (Dialog, Sheet, a modal
		// DropdownMenu or Popover) hideOthers from the `aria-hidden` package
		// marks everything outside it aria-hidden="true", walking down around
		// [aria-live] regions, and tags each node it marked data-aria-hidden.
		// qrp-shadcdn keeps the outside out of reach with `inert` on <body>'s
		// children instead. Only an aria-hidden carrying that marker is
		// dropped; an example's own aria-hidden still compares.
		if (name === "aria-hidden" && value === "true" && attributes.some(([key, marker]) => key === "data-aria-hidden" && marker === "true")) {
			return false;
		}
		// radix-vega's Button writes no type (React default), qrp-shadcdn's
		// writes type="button". With no form owner a button's type does
		// nothing; inside a form (or with a `form` attribute) "submit" vs
		// "button" is real behavior and still compares.
		if (name === "type" && value === "button" && tag === "button" && !context.inForm && !has("form")) {
			return false;
		}
		// An input's missing type is "text": type="text" spells out the
		// default (qrp-shadcdn's InputGroupInput writes it, React's not).
		if (name === "type" && value === "text" && tag === "input") {
			return false;
		}
		// Radix Checkbox/Switch/RadioGroupItem mirror their `value` prop
		// (Checkbox/Switch default "on") onto their type=button button, which
		// never submits it: the form value goes through the hidden input Radix
		// adds beside the button inside a form, and that input compares.
		if (name === "value" && tag === "button" && CHECK_ROLES.includes(role)) {
			return false;
		}
		// Radix's DirectionProvider stamps dir="ltr" on Select triggers,
		// ScrollArea, Tabs, RadioGroup, ToggleGroup… roots. The same
		// direction as the inherited one changes nothing; a flip compares.
		if (name === "dir" && value === context.dir) {
			return false;
		}
		if (value === "false" && ARIA_FALSE_DEFAULTS.includes(name)) {
			return false;
		}
		if (name === "role" && NO_OP_ROLES.includes(value) && GENERIC_TAGS.includes(tag)) {
			return false;
		}
		if (name === "tabindex" && MENU_ITEM_ROLES.includes(role) && slot !== "menubar-trigger") {
			return false;
		}
		if (name === "data-orientation" && MENU_SLOT.test(slot)) {
			return false;
		}
		return !(IMPLICIT_ARIA[name] && IMPLICIT_ARIA[name][role] === value);
	}));
	const state = Object.keys(STATE_ATTRIBUTES).find((name) => name in map);
	const withState = state && !map["data-state"] ? { ...map, "data-state": STATE_ATTRIBUTES[state] } : map;
	return Object.fromEntries(Object.entries(withState).filter(([name]) => {
		return !name.startsWith("data-") || STRICT_DATA.includes(name);
	}));
};

// Two spellings of "this node is outside the open modal": Radix's hideOthers
// marks it aria-hidden + data-aria-hidden (dropped in canonicalAttributes),
// qrp-shadcdn's modal makes it `inert`. Where the counterpart node carries
// the hideOthers marking, an `inert=""` on this side is the same marker
// (c-alert-dialog-6: the first dialog's overlay and content behind a nested
// alert dialog). An inert with no such counterpart still compares.
const hiddenByHideOthers = (node) => (node.attributes || []).some(([name, value]) => name === "aria-hidden" && value === "true") &&
	(node.attributes || []).some(([name, value]) => name === "data-aria-hidden" && value === "true");
const withoutModalityMarker = (attributes, counterpart) => {
	if (attributes.inert !== "" || !counterpart || counterpart.text !== undefined || !hiddenByHideOthers(counterpart)) {
		return attributes;
	}
	return Object.fromEntries(Object.entries(attributes).filter(([name]) => name !== "inert"));
};

// The app-level Toaster region (sonner's and qrp-shadcdn's both label it
// "Notifications alt+T").
const isToaster = (node) => node.tag === "section" && /^Notifications\b/.test(((node.attributes || []).find(([name]) => name === "aria-label") || [])[1] || "");
// qrp-shadcdn names its Toaster's parts (data-slot sonner, sonner-toaster,
// sonner-toast…), sonner's have no slot. Inside the Toaster such a slot with
// no counterpart is dropped; every other attribute still compares.
const toasterSlot = (attributes, expectedAttributes, inToaster) => {
	if (!inToaster || expectedAttributes["data-slot"] || !/^sonner(-|$)/.test(attributes["data-slot"] || "")) {
		return attributes;
	}
	return Object.fromEntries(Object.entries(attributes).filter(([name]) => name !== "data-slot"));
};

// The direction a node's children inherit (dir="auto" is left to the browser
// and treated as unchanged).
const directionOf = (node, inherited) => {
	const dir = (node.attributes || []).find(([name]) => name === "dir");
	return dir && (dir[1] === "ltr" || dir[1] === "rtl") ? dir[1] : inherited;
};

const label = (node) => {
	if (node.text !== undefined) {
		return `"${node.text}"`;
	}
	const slot = (node.attributes.find(([name]) => name === "data-slot") || [])[1];
	return slot ? `${node.tag}[${slot}]` : node.tag;
};

// react-day-picker label wording with no counterpart in qrp-shadcdn's
// Calendar, which is stock-component drift like its classes: ordinal day
// labels ("September 27th, 2026" vs "September 27, 2026") and the ", selected"
// label suffix (the cell's aria-selected still carries it).
const calendarAttributes = (attributes, inCalendar) => {
	if (!inCalendar) {
		return attributes;
	}
	return Object.fromEntries(Object.entries(attributes)
		.map(([name, value]) => (name === "aria-label" ? [name, value.replace(/(\d+)(?:st|nd|rd|th)\b/g, "$1").replace(/, selected$/, "")] : [name, value])));
};

// Intended differences: where qrp-shadcdn deliberately behaves otherwise than
// the radix-vega reference (maintainer decisions, listed under "Intended
// differences" in README.md; the numbers are theirs). Each rule is narrow: it
// excuses one attribute on one kind of node, only in the direction the
// decision names; everything else on that node still compares.
const tokensOf = (value) => (value || "").split(" ").filter(Boolean);
// A reference token (`#tree/0/2`, see renumberIds) pointing inside the node at `at`.
const pointsInside = (token, at) => Boolean(at) && token.startsWith(`#${at}/`);
const hasItemChild = (node, tags) => (node.children || []).some((child) => child.text === undefined && tags.includes(child.tag) && slotOf(child) === "item");
const onlyActual = (expected, actual) => expected === undefined && actual !== undefined;
const INTENDED = [
	// 1. A SelectTrigger labels itself by its SelectValue (aria-labelledby →
	// the value span, which therefore carries an id), so the trigger announces
	// the chosen value. Radix's trigger has no such reference. Only tokens
	// pointing into the trigger itself are dropped; a label's still compares.
	{
		slot: "select-trigger",
		attribute: "aria-labelledby",
		normalize: (value, node) => tokensOf(value).filter((token) => !pointsInside(token, node.at)).join(" ") || undefined
	},
	{ slot: "select-value", attribute: "id", when: onlyActual },
	// 2. Command highlights its first item from the start: the input and the
	// list carry aria-activedescendant at once (so the item carries an id),
	// where cmdk sets none until a key moves the selection. Once both have
	// one, it compares.
	{ slot: /^command-(input|list)$/, attribute: "aria-activedescendant", when: onlyActual },
	// …and keeps it on a live item while typing filters the list, where cmdk's
	// still names the item the filter just removed (a reference to no element).
	{ slot: /^command-(input|list)$/, attribute: "aria-activedescendant", when: (expected, actual) => /^#dangling\d+$/.test(expected || "") && Boolean(actual) && !actual.startsWith("#dangling") },
	{ slot: "command-item", attribute: "id", when: onlyActual },
	// …and CommandSeparator is presentational (no role), cmdk's role="separator".
	{ slot: "command-separator", attribute: "role", when: (expected, actual) => expected === "separator" && (actual === undefined || NO_OP_ROLES.includes(actual)) },
	// 5. Button writes type="button" inside a form too (a submit button says
	// type: "submit"); a radix-vega Button with no type submits its form.
	{ slot: "button", tag: "button", attribute: "type", when: (expected, actual, context) => context.inForm && expected === undefined && actual === "button" },
	// 7. An ItemGroup whose Items are links or buttons drops role="list" (a
	// list may only own listitems, and such an Item keeps its own role).
	{ slot: "item-group", attribute: "role", when: (expected, actual, context) => expected === "list" && actual === undefined && hasItemChild(context.actual, ["a", "button"]) },
	// 3. DropdownMenuContent's default align: new-york keeps Radix's center;
	// the eight looks default to start, like radix-<look> and ReUI. Excused
	// only in a run without a look (no REUI_STYLE), where the qrp side is
	// new-york; under a look it compares.
	{ slot: "dropdown-menu-content", attribute: "data-align", when: (expected, actual) => !look.name && expected === "start" && actual === "center" }
];
const ruleMatches = (rule, slot, tag, name) => rule.attribute === name && (!rule.tag || rule.tag === tag) &&
	(rule.slot instanceof RegExp ? rule.slot.test(slot || "") : rule.slot === slot);
const withoutAttribute = (attributes, name) => Object.fromEntries(Object.entries(attributes).filter(([key]) => key !== name));
/**
 * Applies the intended-difference rules to both sides' canonical attributes.
 * @param {object} context
 * @param {boolean} context.inForm
 * @param {object} context.expected  the reference node
 * @param {object} context.actual  the qrp node
 * @returns {[object, object]} expected and actual attributes
 */
const withIntendedDifferences = (expectedAttributes, actualAttributes, context) => {
	const slot = expectedAttributes["data-slot"] || actualAttributes["data-slot"];
	const names = new Set(Object.keys(expectedAttributes).concat(Object.keys(actualAttributes)));
	return INTENDED.filter((rule) => names.has(rule.attribute) && ruleMatches(rule, slot, context.actual.tag, rule.attribute))
		.reduce(([expected, actual], rule) => {
			const name = rule.attribute;
			if (rule.normalize) {
				return [[expected, context.expected], [actual, context.actual]].map(([attributes, node]) => {
					const value = rule.normalize(attributes[name], node);
					return value === undefined ? withoutAttribute(attributes, name) : { ...attributes, [name]: value };
				});
			}
			return rule.when(expected[name], actual[name], context)
				? [withoutAttribute(expected, name), withoutAttribute(actual, name)]
				: [expected, actual];
		}, [expectedAttributes, actualAttributes]);
};

// Drawer focus: qrp-shadcdn's Drawer moves focus into the open modal, as the
// WAI-ARIA dialog pattern asks; vaul leaves it on the trigger. In a state
// where the reference's focus is on a drawer-trigger and the port's is inside
// an open drawer-content, the two focus marks are that one difference.
const focusedPath = (nodes, slots = []) => nodes.reduce((found, node) => {
	if (found || node.text !== undefined) {
		return found;
	}
	const here = slots.concat(slotOf(node) || "");
	return node.focused ? here : focusedPath(node.children || [], here);
}, null);
const drawerFocus = (expectedDom, actualDom) => {
	const expected = focusedPath(expectedDom.tree.concat(expectedDom.portals));
	const actual = focusedPath(actualDom.tree.concat(actualDom.portals));
	return Boolean(expected && actual) && expected[expected.length - 1] === "drawer-trigger" && actual.includes("drawer-content");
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
	const dir = options.dir || { expected: "ltr", actual: "ltr" };
	const inToaster = options.inToaster || isToaster(expected);
	const expectedCanonical = withoutModalityMarker(calendarAttributes(canonicalAttributes(expected.tag, expected.attributes, { inForm: Boolean(options.inForm), dir: dir.expected }), inCalendar), actual);
	const actualCanonical = toasterSlot(withoutModalityMarker(calendarAttributes(canonicalAttributes(actual.tag, actual.attributes, { inForm: Boolean(options.inForm), dir: dir.actual }), inCalendar), expected), expectedCanonical, inToaster);
	const [expectedAttributes, actualAttributes] = withIntendedDifferences(expectedCanonical, actualCanonical, { inForm: Boolean(options.inForm), expected, actual });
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
	const ownDrift = missing.concat(extra).some((name) => !fromStockBase(expected, name, options.parentSlot) && !(inToaster && toasterClasses.has(name)));
	const classDiffs = (missing.length || extra.length) && expected.tag !== "svg"
		? [{ kind: strictClasses && ownDrift ? "class" : "shadcn-class", path: here, missing, extra }]
		: [];
	// An icon a stock part draws itself (NativeSelect's chevron, slot
	// native-select-icon) carries that part's radix-vega classes, which drift
	// like any stock slot's: only a ReUI or example icon's classes are strict.
	// The chevron a stock SelectTrigger draws itself (no slot of its own)
	// carries radix-vega vs new-york classes like the trigger does.
	const stockIcon = !strictClasses || options.parentSlot === "select-trigger";
	// The glyph inside a stock Checkbox's indicator is the stock part's own
	// drawing: radix-vega shows its check for the mixed state too, new-york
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
		return diffNodes(expectedChildren[index], actualChildren[index], here, {
			...options,
			parentSlot: slot,
			inCalendar,
			inToaster,
			inForm: Boolean(options.inForm) || expected.tag === "form" || actual.tag === "form",
			dir: { expected: directionOf(expected, dir.expected), actual: directionOf(actual, dir.actual) }
		});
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

// Portal scaffolding that carries no meaning for a port. qrp's layers portal
// the content node itself and trap focus without guard spans.
// - Radix (every stock overlay): the FocusGuards pair at the edges of <body>
//   (`<span data-radix-focus-guard tabindex=0>`) and the Popper's positioning
//   wrapper (`<div data-radix-popper-content-wrapper>`, unwrapped below).
// - Floating UI, for the ReUI parts still on Base UI (Autocomplete, Cascader,
//   Combobox): the FloatingPortal container (an unstyled `<div id>` at the top
//   of <body>), its focus guards (`<span data-type="inside|outside"
//   aria-hidden tabindex=0>`), the `<span aria-owns>` it leaves next to the
//   trigger, and the Positioner (unwrapped below).
// Ids are renumbered afterwards (both sides, same walk) so a dropped node
// does not shift every later `#idN` reference.
const ID_REF_ATTRIBUTES = ["id", "for", "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-activedescendant", "list"];
const attributeKeys = (node) => (node.attributes || []).map(([name]) => name).sort().join(",");
const isBare = (node, tag) => node.tag === tag && !(node.children || []).length && !node.classes.length;
// (A Radix guard opened by a modal layer also carries hideOthers' marking,
// or only aria-hidden when a Base UI popup marked it: Base UI's own marker,
// data-base-ui-inert, is dropped by normalize, c-combobox-17.)
const isFocusGuard = (node) => isBare(node, "span") && (/^(aria-hidden,)?(data-aria-hidden,)?data-radix-focus-guard,tabindex$/.test(attributeKeys(node)) ||
	(attributeKeys(node) === "aria-hidden,data-type,tabindex" &&
	node.attributes.some(([name, value]) => name === "data-type" && (value === "inside" || value === "outside"))) ||
	// The pair FloatingFocusManager puts around an open popover's trigger.
	(attributeKeys(node) === "aria-hidden,tabindex" && node.attributes.some(([name, value]) => name === "tabindex" && value === "0")));
const isOwnsMarker = (node) => isBare(node, "span") && attributeKeys(node) === "aria-owns";
// Base UI's visually hidden dismiss control (`<span role="button"
// aria-label="Dismiss">`, styled inline, empty) that its Combobox and popups
// put before the input and inside the popup for screen readers to close
// with. qrp's layers close on Escape / outside press instead (c-combobox-1,
// c-combobox-17).
const isDismissControl = (node) => isBare(node, "span") && attributeKeys(node) === "aria-label,role" &&
	node.attributes.some(([name, value]) => name === "aria-label" && value === "Dismiss") &&
	node.attributes.some(([name, value]) => name === "role" && value === "button");
// A FloatingPortal container: its id is dropped by normalize when nothing
// references it, which leaves an unstyled div with no attributes at all
// (c-combobox-1). That bare form only counts at the top of <body>, where
// qrp never portals a wrapper of its own.
const isPortalContainer = (node, top) => node.tag === "div" && !node.classes.length &&
	(attributeKeys(node) === "id" || (top && attributeKeys(node) === "" && (node.children || []).length > 0));
// The element that positions a popup, around its content: Radix's Popper
// wrapper (styled inline, so only its marker and the dir it copies from the
// content survive normalize) and Base UI's Positioner (role=presentation plus
// placement data, `isolate z-50`). qrp anchors the content node itself.
const isPositioner = (node) => node.tag === "div" && (node.children || []).length > 0 &&
	(/^data-radix-popper-content-wrapper(,dir)?$/.test(attributeKeys(node)) || (
		node.attributes.some(([name, value]) => name === "role" && value === "presentation") &&
		node.attributes.some(([name]) => name === "data-side")));
// A <noscript> never renders with scripting on; React's input-otp leaves one
// (fallback styles) beside its container.
const stripScaffolding = (nodes) => nodes
	.filter((node) => node.text !== undefined || !(isFocusGuard(node) || isOwnsMarker(node) || isDismissControl(node) || node.tag === "noscript"))
	.map((node) => (node.children ? { ...node, children: stripScaffolding(node.children) } : node));
// Id references are compared structurally: every token becomes the place of
// the element carrying that id (`#tree/0/2`, `#portals/1/0/3`), so an id one
// side adds (qrp-shadcdn's SelectValue, the Command item its input points
// at) does not shift every later reference the way numbering in document
// order would. A token no element carries (a dangling reference) is numbered
// among the dangling ones. Each node keeps its own place as `at`, for the
// rules that ask whether a reference points into the node itself.
const renumberIds = (trees) => {
	const places = new Map();
	const rootName = (index) => (index === 0 ? "tree" : "portals");
	const collect = (node, at) => {
		if (node.text !== undefined) {
			return;
		}
		const id = node.attributes.find(([name]) => name === "id");
		if (id) {
			id[1].split(" ").filter(Boolean).forEach((token) => places.set(token, at));
		}
		(node.children || []).forEach((child, index) => collect(child, `${at}/${index}`));
	};
	trees.forEach((nodes, tree) => nodes.forEach((node, index) => collect(node, `${rootName(tree)}/${index}`)));
	const dangling = new Map();
	const idFor = (token) => {
		if (places.has(token)) {
			return `#${places.get(token)}`;
		}
		if (!dangling.has(token)) {
			dangling.set(token, `#dangling${dangling.size + 1}`);
		}
		return dangling.get(token);
	};
	const walk = (node, at) => {
		if (node.text !== undefined) {
			return node;
		}
		const attributes = node.attributes.map(([name, value]) => (ID_REF_ATTRIBUTES.includes(name)
			? [name, value.split(" ").filter(Boolean).map(idFor).join(" ")]
			: [name, value]));
		return { ...node, at, attributes, ...(node.children ? { children: node.children.map((child, index) => walk(child, `${at}/${index}`)) } : {}) };
	};
	return trees.map((nodes, tree) => nodes.map((node, index) => walk(node, `${rootName(tree)}/${index}`)));
};
// The stock ScrollArea (`div[data-slot=scroll-area]`) differs by framework,
// not by port. Radix (radix-vega) mounts a scrollbar only while hovered or
// scrolling (type="hover"), plus a Corner when both bars show, wraps the
// viewport's content in a `div role=presentation` (display: table), and hides
// the native bar with an injected stylesheet keyed on the viewport's
// `data-radix-scroll-area-viewport` marker. qrp-shadcdn always renders its
// scrollbars (data-state=hidden), wraps the content in a bare div and hides the
// native bar with `no-scrollbar`. Ports written against Base UI also put
// role=presentation on the root (a no-op on a div, see canonicalAttributes)
// and toggle the viewport's tabindex with overflow. Only those exact parts are
// folded; everything inside the viewport still compares, and which element
// takes focus on Tab is compared on its own (Chrome makes an overflowing
// scroller keyboard-focusable either way).
const slotOf = (node) => (node.attributes || []).find(([name]) => name === "data-slot")?.[1];
const isScrollbar = (node) => node.text === undefined && slotOf(node) === "scroll-area-scrollbar";
// The Corner: an empty, unstyled div (at most aria-hidden) next to the scrollbars.
const isCorner = (node) => node.text === undefined && node.tag === "div" && !node.classes.length && !(node.children || []).length &&
	node.attributes.every(([name]) => name === "aria-hidden");
// The content wrapper: a sole unstyled div, bare or role=presentation.
const isContentWrapper = (children) => children.length === 1 && children[0].text === undefined && children[0].tag === "div" &&
	!children[0].classes.length && children[0].attributes.every(([name, value]) => name === "role" && value === "presentation");
const normalizeScrollViewport = (node) => {
	// A ScrollBar composed as a child lands inside the viewport; in Radix,
	// inside the viewport's content wrapper (c-code-block-2, c-gantt-*), so
	// it is filtered again once the wrapper is unwrapped.
	const children = (node.children || []).filter((child) => !isScrollbar(child));
	const radix = node.attributes.some(([name]) => name === "data-radix-scroll-area-viewport");
	return {
		...node,
		attributes: node.attributes.filter(([name]) => name !== "tabindex"),
		classes: radix && !node.classes.includes("no-scrollbar") ? node.classes.concat("no-scrollbar").sort() : node.classes,
		children: isContentWrapper(children) ? (children[0].children || []).filter((child) => !isScrollbar(child)) : children
	};
};
// The stock AspectRatio: Radix sizes it with a padding-bottom wrapper
// (`div[data-radix-aspect-ratio-wrapper]`, styled inline) around the slotted
// node; qrp-shadcdn's slotted node uses CSS aspect-ratio. The slotted node and
// everything in it still compare.
const isAspectRatioWrapper = (node) => node.text === undefined && node.tag === "div" && !node.classes.length &&
	attributeKeys(node) === "data-radix-aspect-ratio-wrapper" && (node.children || []).length === 1 && slotOf(node.children[0]) === "aspect-ratio";
// Radix's NavigationMenuList renders its <ul> inside a bare `div
// style="position: relative"` (the viewport's positioning context); qrp-shadcdn
// renders the list directly. The list and its items still compare.
const isNavigationListWrapper = (node) => node.text === undefined && node.tag === "div" && !node.classes.length && !node.attributes.length &&
	(node.children || []).length === 1 && slotOf(node.children[0]) === "navigation-menu-list";
// Radix's RovingFocusGroup (TabsList, RadioGroup, ToggleGroup, Toolbar,
// Menubar) makes the GROUP the tab stop (tabindex=0) with every item at -1
// until one has been focused, and on focus hands it to the active item
// (selected tab, checked radio, pressed toggle), else the last focused one,
// else the first enabled one. qrp-shadcdn uses the classic roving tabindex:
// that same item is 0, the rest -1. One tab stop, landing on the same item:
// the Radix form is rewritten to the classic one. Only a Radix group is
// touched (its items carry data-radix-collection-item); a port with no roving
// at all (every item a tab stop) still differs.
const ROVING_ITEM = "data-radix-collection-item";
const withAttribute = (node, name, value) => ({
	...node,
	attributes: node.attributes.filter(([key]) => key !== name).concat(value === null ? [] : [[name, value]])
});
const ROVING_GROUP_ROLES = ["tablist", "radiogroup", "toolbar", "menubar", "group"];
const isRovingGroup = (node) => node.text === undefined && attributeOf(node, "tabindex") === "0" && ROVING_GROUP_ROLES.includes(attributeOf(node, "role")) &&
	(node.children || []).some(function hasItem(child) {
		return child.text === undefined && (child.attributes.some(([name]) => name === ROVING_ITEM) || (child.children || []).some(hasItem));
	});
const unrollRovingGroup = (node) => {
	const items = [];
	const collect = (list) => list.forEach((child) => {
		if (child.text !== undefined) {
			return;
		}
		if (child.attributes.some(([name]) => name === ROVING_ITEM)) {
			items.push(child);
		}
		collect(child.children || []);
	});
	collect(node.children || []);
	const enabled = items.filter((item) => attributeOf(item, "disabled") === undefined && attributeOf(item, "data-disabled") === undefined);
	const active = enabled.find((item) => attributeOf(item, "aria-selected") === "true" || attributeOf(item, "aria-checked") === "true" ||
		attributeOf(item, "aria-pressed") === "true" || ["active", "checked", "on"].includes(attributeOf(item, "data-state")));
	const target = active || enabled.find((item) => attributeOf(item, "tabindex") === "0") || enabled[0];
	const rewrite = (list) => list.map((child) => {
		if (child.text !== undefined) {
			return child;
		}
		const own = items.includes(child) ? withAttribute(child, "tabindex", child === target ? "0" : "-1") : child;
		return own.children ? { ...own, children: rewrite(own.children) } : own;
	});
	return { ...withAttribute(node, "tabindex", null), children: rewrite(node.children || []) };
};
// Stock-component attributes that differ by framework or stock style, not by port.
const stockAttributes = (node) => {
	const slot = slotOf(node);
	const has = (name) => node.attributes.some(([key]) => key === name);
	return node.attributes.filter(([name, value]) => {
		// Modality said the other way round (see hideOthers in
		// canonicalAttributes): Radix's DialogContent writes no aria-modal (it
		// hides the outside with aria-hidden instead), qrp-shadcdn's sets
		// aria-modal="true" and makes the outside inert. vaul's Drawer is a
		// Radix Dialog underneath, so its content is the same case (c-drawer-1).
		if (/^(dialog|alert-dialog|sheet|drawer)-content$/.test(slot) && name === "aria-modal" && value === "true") {
			return false;
		}
		// qrp-shadcdn's Button/Input mirror a native `disabled` as
		// data-disabled; radix-vega's do not. The native attribute compares.
		if ((slot === "button" || slot === "input") && name === "data-disabled") {
			return !has("disabled");
		}
		// radix-vega's ItemGroup is role="list" over role-less Items (invalid
		// ARIA ownership); qrp-shadcdn's Item adds role="listitem".
		if (slot === "item" && name === "role" && value === "listitem") {
			return false;
		}
		// Radix marks a disabled Checkbox's indicator data-disabled; the root
		// carries the disabled state on both sides.
		if (slot === "checkbox-indicator" && name === "data-disabled") {
			return false;
		}
		// radix-vega's InputGroupText is a bare span; qrp-shadcdn's carries
		// data-slot="input-group-text". Its classes are identical.
		return !(slot === "input-group-text" && name === "data-slot");
	});
};
const normalizeStockNode = (node) => {
	if (node.text !== undefined) {
		return node;
	}
	const children = node.children ? normalizeStock(node.children) : node.children;
	const attributes = stockAttributes(node);
	// The stock RadioGroup's indicator dot: radix-vega draws a `span`,
	// new-york a lucide Circle `svg`. The indicator slot itself (and its
	// data-state) still compares; only its drawing is dropped (c-filters-8).
	if (slotOf(node) === "radio-group-indicator") {
		return { ...node, attributes, children: [] };
	}
	// The stock ResizableHandle's grip: new-york draws a GripVertical icon in
	// it, radix-vega a plain bar. The grip itself (an unslotted div) still
	// compares; only an icon-only drawing inside it is dropped (c-resizable-4).
	if (slotOf(node) === "resizable-handle" && children) {
		const grip = (child) => child.text === undefined && child.tag === "div" && !slotOf(child) &&
			(child.children || []).every((inner) => inner.text === undefined && inner.tag === "svg");
		return { ...node, attributes, children: children.map((child) => (grip(child) ? { ...child, children: undefined } : child)) };
	}
	// A stock menu checkbox item's indicator: radix-vega's slotted span wraps
	// Radix's ItemIndicator (a span, mounted only while checked) around the
	// check; new-york qrp-shadcdn's unslotted span always holds a check and a
	// minus icon and shows one by `display`. Folded to the slotted span
	// holding the check while the item is checked (c-data-grid-20).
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
	if (slotOf(node) !== "scroll-area") {
		return { ...node, attributes, ...(children ? { children } : {}) };
	}
	return {
		...node,
		attributes,
		children: (children || []).filter((child) => !isScrollbar(child) && !isCorner(child))
			.map((child) => (slotOf(child) === "scroll-area-viewport" ? normalizeScrollViewport(child) : child))
	};
};
const normalizeStock = (nodes) => nodes
	.flatMap((node) => (isAspectRatioWrapper(node) || isNavigationListWrapper(node) ? node.children : [node]))
	.map((node) => (isRovingGroup(node) ? unrollRovingGroup(node) : node))
	.map(normalizeStockNode);
const attributeOf = (node, name) => (node.attributes.find(([key]) => key === name) || [])[1];

// The app-level Toaster both harness pages mount into <body> (sonner's in
// reference/src/App.tsx, qrp-shadcdn's in host/main.js): with no toast in it
// it is an empty live region on one side and empty per-corner lists on the
// other, and older cached runs have none. Only a region that holds a toast
// (an <li>) is compared.
const holdsToast = (node) => node.text === undefined && (node.tag === "li" || (node.children || []).some(holdsToast));
const isEmptyToaster = (node) => node.text === undefined && isToaster(node) && !holdsToast(node);

const withoutScaffolding = (dom) => {
	// Recursive: Floating UI portals a popup opened from inside another (a
	// menu in a popover) into the parent's container, so containers nest.
	const unwrap = (node, top) => (isPortalContainer(node, top) || isPositioner(node) ? (node.children || []).flatMap((child) => unwrap(child, false)) : [node]);
	const portals = normalizeStock(stripScaffolding(dom.portals.filter((node) => !isEmptyToaster(node)))).flatMap((node) => unwrap(node, true));
	const [renumberedTree, renumbered] = renumberIds([normalizeStock(stripScaffolding(dom.tree)), portals]);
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
			const intendedFocus = drawerFocus(expectedDom, actualDom);
			const domDiffs = [
				...diffNodes({ tag: "root", classes: [], attributes: [], children: expectedDom.tree }, { tag: "root", classes: [], attributes: [], children: actualDom.tree }, "", options),
				...diffNodes({ tag: "portals", classes: [], attributes: [], children: expectedDom.portals }, { tag: "portals", classes: [], attributes: [], children: actualDom.portals }, "", options)
			].filter((entry) => !(intendedFocus && entry.kind === "focus"));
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
