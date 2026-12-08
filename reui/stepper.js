/**
 * reui/stepper.js — ReUI's Stepper: a row (or column) of numbered steps with
 * the content of the active one below.
 *
 *   Stepper({ defaultValue: 2 },
 *     StepperNav(
 *       StepperItem({ step: 1 }, StepperTrigger(StepperIndicator("1")), StepperSeparator()),
 *       StepperItem({ step: 2 }, StepperTrigger(StepperIndicator("2")))),
 *     StepperPanel(
 *       StepperContent({ value: 1 }, "Step 1"),
 *       StepperContent({ value: 2 }, "Step 2")))
 *
 * Stepper takes `value` (number, thunk, or `[state, "key"]`), `defaultValue`
 * (default 1), `onValueChange` (called on every choice, the current step
 * included), `orientation` and `indicators` (what an indicator shows per
 * state: `{ active, completed, inactive, loading }`, each a node or list of
 * nodes, string, or a `() => node` factory). StepperItem takes `step`,
 * `completed`, `disabled`, `loading`. StepperTrigger is a `tab` button (arrow
 * keys, Home/End move focus; Enter/Space and click select); `render` swaps the
 * element for another component called with the trigger's props, and a given
 * `id` / `aria-controls` replace the derived ones.
 * StepperContent takes `value` and `forceMount`.
 * Ported from ReUI (https://reui.io/docs/components/stepper, MIT, Keenthemes).
 */

import { el, effect, untracked } from "@nemanjan00/qrp";
import { createContext, setOwner } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, read, controllable } from "../utils/index.js";
import { members, joinGroup } from "../utils/roving.js";

const StepperContext = createContext(null);
const StepItemContext = createContext(null);

const TRIGGER = [
	"focus-visible:border-ring focus-visible:ring-ring/50 inline-flex cursor-pointer items-center outline-none focus-visible:z-10 focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-60",
	"gap-2.5 rounded-full"
];

const INDICATOR = [
	"border-background bg-accent text-accent-foreground data-[state=completed]:bg-primary data-[state=completed]:text-primary-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground relative flex size-6 shrink-0 items-center justify-center overflow-hidden",
	"rounded-full text-xs"
];

const toggle = (node, name, on) => {
	if(on) {
		node.setAttribute(name, "true");
	} else {
		node.removeAttribute(name);
	}
};

/**
 * The stepper a part sits in, read reactively (inside an effect or a
 * `watch`): `{ activeStep(), setActiveStep(step), stepsCount(), orientation,
 * indicators }`, or null outside a Stepper.
 *
 * @param {Node} node any node inside the Stepper
 * @returns {object|null}
 */
export const useStepper = (node) => StepperContext.read(node);

/**
 * The step a part sits in, read reactively: `{ step, state(), isDisabled,
 * isLoading() }` (`state()` is "active" | "completed" | "inactive"), or null
 * outside a StepperItem.
 *
 * @param {Node} node any node inside the StepperItem
 * @returns {object|null}
 */
export const useStepItem = (node) => StepItemContext.read(node);

/**
 * Stepper root.
 *
 * @param {object} [props]
 * @param {number|Function|Array} [props.value] active step (number, thunk, or [state, key])
 * @param {number} [props.defaultValue] initial step when uncontrolled (default 1)
 * @param {Function} [props.onValueChange] (step) => void
 * @param {("horizontal"|"vertical")} [props.orientation] default horizontal
 * @param {object} [props.indicators] `{ active, completed, inactive, loading }` indicator content per state
 */
export const Stepper = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "bind", "defaultValue", "onValueChange", "orientation", "indicators"]);
	const orientation = own.orientation || "horizontal";
	const value = controllable(own.bind || own.value, own.defaultValue === undefined ? 1 : own.defaultValue, own.onValueChange);
	const items = members();

	const stepper = {
		orientation,
		indicators: own.indicators || {},
		items,
		triggers: members(),
		activeStep: () => value.get(),
		// ReUI reports every choice, the current step included (a caller can
		// fold the step on a second click); controllable() drops repeats.
		setActiveStep: (step) => {
			if(untracked(() => value.get()) === step) {
				if(own.onValueChange) {
					own.onValueChange(step);
				}
			} else {
				value.set(step);
			}
		},
		stepsCount: () => items.list().length
	};

	const root = el("div", Object.assign({
		role: "tablist",
		"aria-orientation": orientation,
		"data-slot": "stepper",
		"data-orientation": orientation
	}, rest, {
		class: cn("w-full", own.class)
	}), ...children);

	return StepperContext.provide(root, stepper);
};

/** StepperNav — the row (or column) of items. */
export const StepperNav = (...args) => {
	const { props, children } = parseArgs(args);

	return StepperContext.watch(el("nav", {
		"data-slot": "stepper-nav",
		class: cn("group/stepper-nav inline-flex data-[orientation=horizontal]:w-full data-[orientation=horizontal]:flex-row data-[orientation=vertical]:flex-col", props.class)
	}, ...children), (stepper, node) => {
		if(stepper) {
			node.setAttribute("data-state", String(stepper.activeStep()));
			node.setAttribute("data-orientation", stepper.orientation);
		}
	});
};

/**
 * One step.
 *
 * @param {object} props
 * @param {number} props.step 1-based step number
 * @param {boolean} [props.completed] show as completed regardless of the active step
 * @param {boolean|Function} [props.disabled] disable its trigger (thunk: reactive)
 * @param {boolean|Function} [props.loading] show the loading indicator while active
 */
export const StepperItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "step", "completed", "disabled", "loading"]);
	let node = null;

	const activeStep = () => {
		const stepper = node ? StepperContext.read(node) : null;

		return stepper ? stepper.activeStep() : undefined;
	};

	const item = {
		step: own.step,
		// A getter, so a thunk `disabled` is read reactively by the trigger.
		get isDisabled() {
			return Boolean(read(own.disabled));
		},
		state: () => {
			const active = activeStep();

			if(read(own.completed) || own.step < active) {
				return "completed";
			}

			return active === own.step ? "active" : "inactive";
		},
		isLoading: () => Boolean(read(own.loading)) && own.step === activeStep()
	};

	node = el("div", Object.assign({ "data-slot": "stepper-item" }, rest, {
		class: cn("group/step flex items-center justify-center not-last:flex-1 group-data-[orientation=horizontal]/stepper-nav:flex-row group-data-[orientation=vertical]/stepper-nav:flex-col", own.class)
	}), ...children);

	const join = joinGroup(node);

	StepperContext.watch(node, (stepper) => {
		join(stepper && stepper.items);

		if(rest["data-state"] === undefined) {
			node.setAttribute("data-state", item.state());
		}

		toggle(node, "data-loading", item.isLoading());
	});

	return StepItemContext.provide(node, item);
};

/**
 * The step's tab button.
 *
 * @param {object} [props]
 * @param {number|Function} [props.tabIndex] overrides the roving tabindex
 * @param {Function} [props.render] component to render instead of a <button>, called with the trigger's props and children
 */
export const StepperTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "tabIndex", "tabindex", "render", "as"]);
	const tabIndex = own.tabIndex === undefined ? own.tabindex : own.tabIndex;
	const attrs = Object.assign({ "data-slot": "stepper-trigger" }, rest, {
		class: lastRingWidthWins(cn(TRIGGER, own.class))
	});
	const tag = own.as || "button";
	const node = own.render
		? own.render(attrs, ...children)
		: el(tag, Object.assign(tag === "button" ? { type: "button" } : {}, attrs), ...children);
	const join = joinGroup(node);

	const contexts = () => {
		const item = StepItemContext.read(node);
		const stepper = StepperContext.read(node);

		return item && stepper ? { item, stepper } : null;
	};

	const focusAt = (stepper, index) => {
		const triggers = stepper.triggers.list();
		const target = triggers[(index + triggers.length) % triggers.length];

		if(target) {
			target.focus();
		}
	};

	node.addEventListener("click", () => {
		const found = untracked(contexts);

		if(found) {
			found.stepper.setActiveStep(found.item.step);
		}
	});

	node.addEventListener("keydown", (event) => {
		const found = untracked(contexts);

		if(!found) {
			return;
		}

		const stepper = found.stepper;
		const triggers = stepper.triggers.list();
		const index = triggers.indexOf(node);
		const moves = {
			ArrowRight: () => focusAt(stepper, index + 1),
			ArrowDown: () => focusAt(stepper, index + 1),
			ArrowLeft: () => focusAt(stepper, index - 1),
			ArrowUp: () => focusAt(stepper, index - 1),
			Home: () => focusAt(stepper, 0),
			End: () => focusAt(stepper, triggers.length - 1),
			Enter: () => stepper.setActiveStep(found.item.step),
			" ": () => stepper.setActiveStep(found.item.step)
		};

		if(moves[event.key]) {
			event.preventDefault();
			moves[event.key]();
		}
	});

	effect(() => {
		const found = contexts();

		join(found && found.stepper.triggers);

		if(!found) {
			return;
		}

		const step = found.item.step;
		const selected = found.stepper.activeStep() === step;
		const explicit = read(tabIndex);

		// A caller's id / aria-controls win, as mergeProps lets them in ReUI.
		if(rest.id === undefined) {
			node.id = `stepper-tab-${step}`;
		}

		node.setAttribute("role", "tab");
		node.setAttribute("aria-selected", String(selected));

		if(rest["aria-controls"] === undefined) {
			node.setAttribute("aria-controls", `stepper-panel-${step}`);
		}
		node.setAttribute("data-state", found.item.state());
		node.setAttribute("data-loading", String(found.item.isLoading()));
		node.tabIndex = typeof explicit === "number" ? explicit : (selected ? 0 : -1);

		if(found.item.isDisabled) {
			node.setAttribute("disabled", "");
		} else {
			node.removeAttribute("disabled");
		}
	});

	return node;
};

const indicatorFor = (indicators, item) => {
	const state = item.state();
	const key = (item.isLoading() && indicators.loading && "loading") ||
		(indicators[state] && state) ||
		null;

	return key;
};

const renderIndicator = (value) => {
	if(typeof value === "function") {
		return value();
	}

	// A fragment-like list (an icon plus its sr-only label) is shared by
	// every step, so each item gets its own copies.
	if(Array.isArray(value)) {
		return value.map(renderIndicator);
	}

	if(value instanceof Node) {
		return value.cloneNode(true);
	}

	return value;
};

/** StepperIndicator — the step's badge; shows `indicators[state]` when set, else its children. */
export const StepperIndicator = (...args) => {
	const { props, children } = parseArgs(args);
	const inner = el("div", { class: "absolute" });
	const own = Array.from(el("div", {}, ...children).childNodes);
	let shown = null;

	inner.append(...own);

	const node = el("div", {
		"data-slot": "stepper-indicator",
		class: cn(INDICATOR, props.class)
	}, inner);

	return StepItemContext.watch(node, (item) => {
		if(!item) {
			return;
		}

		const stepper = StepperContext.read(node);
		const indicators = stepper ? stepper.indicators : {};
		const key = indicatorFor(indicators, item);

		node.setAttribute("data-state", item.state());

		if(key === shown) {
			return;
		}

		shown = key;
		untracked(() => {
			if(key) {
				inner.replaceChildren(...el("div", {}, renderIndicator(indicators[key])).childNodes);
			} else {
				inner.replaceChildren(...own);
			}
		});
	});
};

const FONT_SIZE = /^(.*:)?text-(xs|sm|base|lg|xl|[2-9]xl)$/;
const LEADING = /^(.*:)?leading-/;

/**
 * A later font size drops an earlier `leading-*` under the same variants, as
 * tailwind-merge does (`text-base` sets its own line height): StepperTitle's
 * `leading-none` gives way to a caller's `text-base`.
 * TODO(merge.js): utils/merge.js should know font-size covers leading; then
 * this goes away.
 *
 * @param {string|Function} classes class string or thunk
 * @returns {string|Function}
 */
const sizeResetsLeading = (classes) => {
	if(typeof classes === "function") {
		return () => sizeResetsLeading(classes());
	}

	const tokens = classes.split(" ");
	const prefixOf = (token, pattern) => {
		const match = pattern.exec(token);

		return match ? (match[1] || "") : null;
	};

	return tokens.filter((token, index) => {
		const prefix = prefixOf(token, LEADING);

		return prefix === null || !tokens.slice(index + 1).some((later) => prefixOf(later, FONT_SIZE) === prefix);
	}).join(" ");
};

// A ring width: `ring`, `ring-0`…`ring-8`, `ring-[3px]` (not a ring colour).
const RING_WIDTH = /^(.*:)?ring(-\d+|-\[(length:)?[\d.]+(px|r?em)\])?$/;

/**
 * A later ring width drops an earlier one under the same variants, as
 * tailwind-merge does: StepperTrigger's `focus-visible:ring-3` gives way to a
 * caller's `focus-visible:ring-0`.
 * TODO(merge.js): utils/merge.js has no ring-width group; then this goes away.
 *
 * @param {string|Function} classes class string or thunk
 * @returns {string|Function}
 */
const lastRingWidthWins = (classes) => {
	if(typeof classes === "function") {
		return () => lastRingWidthWins(classes());
	}

	const tokens = classes.split(" ");
	const prefixOf = (token) => {
		const match = RING_WIDTH.exec(token);

		return match ? (match[1] || "") : null;
	};

	return tokens.filter((token, index) => {
		const prefix = prefixOf(token);

		return prefix === null || !tokens.slice(index + 1).some((later) => prefixOf(later) === prefix);
	}).join(" ");
};

const statePart = (tag, slot, base) => (...args) => {
	const { props, children } = parseArgs(args);

	return StepItemContext.watch(el(tag, {
		"data-slot": slot,
		class: sizeResetsLeading(cn(base, props.class))
	}, ...children), (item, node) => {
		if(item) {
			node.setAttribute("data-state", item.state());
		}
	});
};

/** StepperSeparator — the line after a step; styled by the item's state. */
export const StepperSeparator = statePart("div", "stepper-separator", "bg-muted rounded-sm m-0.5 group-data-[orientation=horizontal]/stepper-nav:h-0.5 group-data-[orientation=horizontal]/stepper-nav:flex-1 group-data-[orientation=vertical]/stepper-nav:h-12 group-data-[orientation=vertical]/stepper-nav:w-0.5");

/** StepperTitle — the step's title (<h3>). */
export const StepperTitle = statePart("h3", "stepper-title", "text-sm leading-none font-medium");

/** StepperDescription — the step's description. */
export const StepperDescription = statePart("div", "stepper-description", "text-muted-foreground text-sm");

/** StepperPanel — the area holding every StepperContent. */
export const StepperPanel = (...args) => {
	const { props, children } = parseArgs(args);

	return StepperContext.watch(el("div", {
		"data-slot": "stepper-panel",
		class: cn("w-full", props.class)
	}, ...children), (stepper, node) => {
		if(stepper) {
			node.setAttribute("data-state", String(stepper.activeStep()));
		}
	});
};

/**
 * StepperContent — one step's content, in the DOM only while its step is
 * active (or hidden, with `forceMount`).
 *
 * @param {object} props
 * @param {number} props.value the step it belongs to
 * @param {boolean} [props.forceMount] keep it mounted (hidden) while inactive
 */
export const StepperContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["class", "value", "forceMount"]);
	const anchor = document.createComment("stepper-content");
	const active = (stepper) => stepper.activeStep() === own.value;

	const node = el("div", {
		"data-slot": "stepper-content",
		class: cn("w-full", own.class)
	}, ...children);

	return StepperContext.watch(node, (stepper) => {
		if(!stepper) {
			return;
		}

		const isActive = active(stepper);

		node.setAttribute("data-state", String(stepper.activeStep()));
		node.hidden = !isActive && Boolean(own.forceMount);
		node.classList.toggle("hidden", !isActive && Boolean(own.forceMount));

		untracked(() => {
			// While unmounted the content resolves its context through the
			// comment left in its place.
			if(!anchor.parentNode && node.parentNode) {
				node.before(anchor);
				setOwner(node, anchor);
			}

			if(isActive || own.forceMount) {
				if(!node.parentNode && anchor.parentNode) {
					anchor.after(node);
				}
			} else if(node.parentNode) {
				node.remove();
			}
		});
	});
};
