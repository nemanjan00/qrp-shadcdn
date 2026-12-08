// Attributes of stock shadcn parts that differ between the shadcn style the
// reference installs (new-york-v4, today's registry) and the revision
// qrp-shadcdn's component follows (it also passes tools/reui-port, whose
// reference is radix-vega). They are the component's business, not the
// block's: a block port cannot change them. Each rule drops one attribute of
// one slot on both sides before the diff; nothing else is loosened, and
// classes of stock slots already drift without failing (`shadcn-class`).
const RULES = [
	// radix-vega's SidebarContainer writes data-side (its classes key on it);
	// new-york-v4's reads the side from the Sidebar root's group instead.
	{ slot: "sidebar-container", attribute: "data-side" },
	// SidebarTrigger: new-york-v4 renders Button size="icon" (+ size-7),
	// radix-vega size="icon-sm"; the box is 28px either way.
	{ slot: "sidebar-trigger", attribute: "data-size" },
	// ToggleGroup: Radix's root writes data-orientation only when given one;
	// qrp-shadcdn's always writes its (default horizontal) orientation.
	{ slot: "toggle-group", attribute: "data-orientation" },
	// SelectItem's indicator span: new-york-v4 gives it data-slot
	// "select-item-indicator", radix-vega none (qrp-shadcdn follows radix-vega).
	{ slot: "select-item-indicator", attribute: "data-slot" }
];

// The same, for a stock part's own nodes, found by their parent's slot.
const CHILD_RULES = [
	// SelectContent's viewport (Radix's SelectPrimitive.Viewport): new-york-v4
	// pads it with `p-1`, radix-vega keys its popper sizing classes on
	// data-position (qrp-shadcdn pads it inline, as radix-vega's look does).
	{ parentSlot: "select-content", tag: "div", attribute: "class" },
	// SelectItem's indicator span (its data-slot dropped above): size-3.5 in
	// new-york-v4, pointer-events-none size-4 in radix-vega. The item text
	// span beside it has no classes on either side.
	{ parentSlot: "select-item", tag: "span", attribute: "class" },
	// DrawerContent's drag handle: h-2 in new-york-v4, h-1.5 in radix-vega.
	// Only that first child: the block's own nodes after it stay strict.
	{ parentSlot: "drawer-content", tag: "div", attribute: "class", first: true }
];

const attributeOf = (node, attribute) => {
	const entry = (node.attributes || []).find(([name]) => name === attribute);
	return entry ? entry[1] : null;
};

const slotOf = (node) => attributeOf(node, "data-slot");

// SelectTrigger with no accessible name: qrp-shadcdn labels it by its own
// SelectValue (aria-labelledby → the value's generated id), as a native
// <select> is named by its value; Radix leaves it unnamed. Dropped only when
// the trigger points at its own SelectValue child, so a label a block passes
// itself is still compared.
const selfLabel = (node) => {
	const target = slotOf(node) === "select-trigger" ? attributeOf(node, "aria-labelledby") : null;
	const value = target && (node.children || []).find((child) => child && slotOf(child) === "select-value" && attributeOf(child, "id") === target);
	if (!value) {
		return node;
	}
	return {
		...node,
		attributes: node.attributes.filter(([name]) => name !== "aria-labelledby"),
		children: node.children.map((child) => (child === value
			? { ...child, attributes: child.attributes.filter(([name]) => name !== "id") }
			: child))
	};
};

// A <button> inside a <form> with no type is a submit button (HTML's
// default); qrp-shadcdn's Button always writes its type, so a port says
// `type: "submit"` where the React source says nothing. Spelled out here.
const withDefaultType = (node, inForm) => {
	const hasType = (node.attributes || []).some(([name]) => name === "type");
	return node.tag === "button" && inForm && !hasType
		? (node.attributes || []).concat([["type", "submit"]])
		: node.attributes;
};

const strip = (input, inForm = false, parentSlot = null, index = 0) => {
	if (!input || typeof input !== "object") {
		return input;
	}
	const node = selfLabel(input);
	const slot = slotOf(node);
	const dropped = RULES.filter((rule) => rule.slot === slot).map((rule) => rule.attribute)
		.concat(CHILD_RULES.filter((rule) => rule.parentSlot === parentSlot && rule.tag === node.tag && (!rule.first || index === 0))
			.map((rule) => rule.attribute));
	const attributes = withDefaultType(node, inForm);
	return {
		...node,
		attributes: attributes ? attributes.filter(([name]) => !dropped.includes(name)) : attributes,
		// A snapshot keeps classes apart from the other attributes.
		classes: dropped.includes("class") ? [] : node.classes,
		children: Array.isArray(node.children) ? node.children.map((child, at) => strip(child, inForm || node.tag === "form", slot, at)) : node.children
	};
};

/**
 * A run with the RULES' attributes removed from every state's DOM.
 * @param {{states: Array<{dom: {tree: object[], portals: object[]}}>}} run
 */
const stockDrift = (run) => ({
	...run,
	states: run.states.map((state) => ({
		...state,
		dom: {
			...state.dom,
			tree: (state.dom.tree || []).map((node) => strip(node)),
			portals: (state.dom.portals || []).map((node) => strip(node))
		}
	}))
});

export default stockDrift;
