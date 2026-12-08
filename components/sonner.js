/**
 * components/sonner.js — Toaster + toast(): sonner's API and look, zero-dep.
 *
 *   mount(document.body, () => Toaster({ position: "bottom-right" }));   // once
 *   toast("Event has been created", { description: "Sunday, December 03", action: { label: "Undo", onClick: undo } });
 *   toast.success("Saved"); toast.error("Failed"); toast.loading("Working…");
 *   toast.promise(save(), { loading: "Saving…", success: "Saved", error: "Could not save" });
 *   toast.dismiss(id);
 *
 * The stack collapses like sonner's (front toast + two peeking behind) and
 * fans out on hover, which also pauses the auto-dismiss timers. Titles,
 * descriptions and icons are any qrp renderable; a thunk stays reactive.
 *
 * Per toast, `position` puts it in its own stack at that corner (sonner renders
 * one list per position in use) and `classNames` adds classes to its parts:
 * `{ toast, title, description, content, icon, closeButton, actionButton,
 * cancelButton }` plus one per variant (`success`, `error`, …) on the toast.
 *
 * Not ported: swipe-to-dismiss and the `light` theme override (the theme
 * follows the page's `.dark` class; `theme: "dark"` forces dark).
 * https://ui.shadcn.com/docs/components/sonner
 */

import { el, state, effect, list, onDispose, untracked } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, read } from "../utils/index.js";
import { createToasts } from "@nemanjan00/qrp/toasts";
import { toastLayer, toastApi } from "../utils/toaster.js";
import { Loader2Icon } from "../icons/index.js";

const GAP = 14;
const POSITIONS = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"];
const VISIBLE_TOASTS = 3;
const OFFSET = "32px";
const SCALE_STEP = 0.05;

// How long a dismissed toast stays to animate out: sonner unmounts it 200ms
// after it starts its (400ms) exit transition.
const EXIT_MS = 200;

/**
 * The default store: a qrp toasts controller on the global event bus (so
 * `notify.success("…")` from any qrp code shows here too). qrp runs the
 * countdowns, pausing and the exit phase; the layer sets sonner's durations.
 */
export const sonner = toastLayer(createToasts({ timeout: 0, exitMs: EXIT_MS }), { duration: 4000 });

export const toast = toastApi(sonner);

/** Build your own stack (private bus, other exit time) for `Toaster({ toaster })`. */
export { toastLayer, toastApi };

/**
 * qrp's `notify` and global `bus`, re-exported from the bundle. On the CDN the
 * bundle carries its own copy of qrp's events/toasts modules (only the core is
 * shared), so `notify.*` / `bus.emit("error", …)` must come from here to reach
 * this Toaster. With a bundler both resolve to the same module either way.
 */
export { notify } from "@nemanjan00/qrp/toasts";
export { bus } from "@nemanjan00/qrp/events";

// qrp's default titles for bus toasts ("Success" …): a bus toast shows its
// content as the message, and only a custom title as the description.
const QRP_TITLES = ["Success", "Error", "Info", "Warning"];

/** What to show for a store item: ours carry title/description; bus ones title/content. */
const textOf = (item) => {
	if(item.layered) {
		return { title: item.untitled ? null : item.title, description: item.description };
	}

	return { title: item.content, description: QRP_TITLES.includes(item.title) ? null : item.title };
};

const svg = (name, shapes) => el("svg", {
	xmlns: "http://www.w3.org/2000/svg",
	width: "24",
	height: "24",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "2",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"aria-hidden": "true",
	class: `lucide lucide-${name} size-4`
}, ...shapes.map(([tag, attrs]) => el(tag, attrs)));

// lucide (ISC): circle-check, info, triangle-alert, octagon-x — the icons
// shadcn's Toaster passes sonner.
const ICONS = {
	success: () => svg("circle-check", [["circle", { cx: "12", cy: "12", r: "10" }], ["path", { d: "m16 9-5.5 5.5L8 12" }]]),
	info: () => svg("info", [["circle", { cx: "12", cy: "12", r: "10" }], ["path", { d: "M12 16v-4" }], ["path", { d: "M12 8h.01" }]]),
	warning: () => svg("triangle-alert", [["path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }], ["path", { d: "M12 9v4" }], ["path", { d: "M12 17h.01" }]]),
	error: () => svg("octagon-x", [["path", { d: "m15 9-6 6" }], ["path", { d: "M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z" }], ["path", { d: "m9 9 6 6" }]]),
	loading: () => Loader2Icon({ class: "size-4 animate-spin" })
};

// sonner's own close glyph (not a lucide icon).
const closeIcon = () => el("svg", {
	xmlns: "http://www.w3.org/2000/svg",
	width: "12",
	height: "12",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "1.5",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"aria-hidden": "true"
}, el("line", { x1: "18", y1: "6", x2: "6", y2: "18" }), el("line", { x1: "6", y1: "6", x2: "18", y2: "18" }));

const TOASTER = "fixed z-[999999999] m-0 box-border w-[356px] list-none p-0 outline-none data-[y-position=bottom]:bottom-(--offset) data-[y-position=top]:top-(--offset) data-[x-position=right]:right-(--offset) data-[x-position=left]:left-(--offset) data-[x-position=center]:left-1/2 data-[x-position=center]:-translate-x-1/2 max-[600px]:w-auto max-[600px]:data-[x-position]:left-4 max-[600px]:data-[x-position]:right-4 max-[600px]:data-[x-position=center]:translate-x-0";

// Every toast: where it sits in the stack and how it moves.
const TOAST_BASE = [
	"group/toast absolute box-border touch-none outline-none select-none [overflow-wrap:anywhere]",
	"transition-[transform,opacity,height,box-shadow] duration-400 ease-out",
	// sonner drops its motion for reduced-motion users.
	"motion-reduce:transition-none motion-reduce:*:transition-none",
	"data-[y-position=bottom]:bottom-0 data-[y-position=top]:top-0",
	"after:absolute after:left-0 after:h-[15px] after:w-full after:content-[''] data-[y-position=bottom]:after:top-full data-[y-position=top]:after:bottom-full"
].join(" ");

// A `toast.custom()` toast is unstyled like sonner's (data-styled=false): its
// content draws the card, pinned to the stack's side.
const TOAST_UNSTYLED = "data-[x-position=left]:left-0 data-[x-position=right]:right-0";

// sonner's own look for the toasts it draws.
const TOAST = [
	"left-0 flex w-full items-center gap-1.5 rounded-(--border-radius) border border-(--normal-border) bg-(--normal-bg) p-4 text-[13px] text-(--normal-text) shadow-[0_4px_12px_#0000001a]",
	"focus-visible:shadow-[0_4px_12px_#0000001a,0_0_0_2px_#0003]",
	"*:transition-opacity *:duration-400 data-[expanded=false]:data-[front=false]:*:opacity-0",
	"data-[rich=true]:data-[type=success]:border-[hsl(145,92%,87%)] data-[rich=true]:data-[type=success]:bg-[hsl(143,85%,96%)] data-[rich=true]:data-[type=success]:text-[hsl(140,100%,27%)]",
	"data-[rich=true]:data-[type=info]:border-[hsl(221,91%,93%)] data-[rich=true]:data-[type=info]:bg-[hsl(208,100%,97%)] data-[rich=true]:data-[type=info]:text-[hsl(210,92%,45%)]",
	"data-[rich=true]:data-[type=warning]:border-[hsl(49,91%,84%)] data-[rich=true]:data-[type=warning]:bg-[hsl(49,100%,97%)] data-[rich=true]:data-[type=warning]:text-[hsl(31,92%,45%)]",
	"data-[rich=true]:data-[type=error]:border-[hsl(359,100%,94%)] data-[rich=true]:data-[type=error]:bg-[hsl(359,100%,97%)] data-[rich=true]:data-[type=error]:text-[hsl(360,100%,45%)]",
	"dark:data-[rich=true]:data-[type=success]:border-[hsl(147,100%,12%)] dark:data-[rich=true]:data-[type=success]:bg-[hsl(150,100%,6%)] dark:data-[rich=true]:data-[type=success]:text-[hsl(150,86%,65%)]",
	"dark:data-[rich=true]:data-[type=info]:border-[hsl(223,43%,17%)] dark:data-[rich=true]:data-[type=info]:bg-[hsl(215,100%,6%)] dark:data-[rich=true]:data-[type=info]:text-[hsl(216,87%,65%)]",
	"dark:data-[rich=true]:data-[type=warning]:border-[hsl(60,100%,9%)] dark:data-[rich=true]:data-[type=warning]:bg-[hsl(64,100%,6%)] dark:data-[rich=true]:data-[type=warning]:text-[hsl(46,87%,65%)]",
	"dark:data-[rich=true]:data-[type=error]:border-[hsl(357,89%,16%)] dark:data-[rich=true]:data-[type=error]:bg-[hsl(358,76%,10%)] dark:data-[rich=true]:data-[type=error]:text-[hsl(358,100%,81%)]"
].join(" ");

const CLOSE = "absolute top-0 left-0 z-10 flex size-5 -translate-x-[35%] -translate-y-[35%] cursor-pointer items-center justify-center rounded-full border border-(--normal-border) bg-(--normal-bg) p-0 text-(--normal-text) transition-[opacity,background,border-color] hover:bg-(--normal-border) [&>svg]:size-3";
const ICON = "relative -ml-[3px] mr-1 flex size-4 shrink-0 items-center justify-start";
const LOADER = "absolute top-1/2 left-1/2 -translate-1/2 transition-[opacity,scale] duration-200 data-[visible=false]:scale-80 data-[visible=false]:opacity-0";
const BUTTON = "ml-auto flex h-6 shrink-0 cursor-pointer items-center rounded-[4px] border-none px-2 text-xs font-medium outline-none transition-opacity focus-visible:shadow-[0_0_0_2px_#0006]";
const ACTION = [BUTTON, "bg-(--normal-text) text-(--normal-bg)"].join(" ");
const CANCEL = [BUTTON, "bg-black/[0.08] text-(--normal-text) dark:bg-white/30"].join(" ");

const isRenderableObject = (value) => value instanceof Node;

/** sonner's per-toast `classNames` entry for one part. */
const partClass = (item, key) => (item.classNames ? item.classNames[key] : undefined);

/** Sonner's action/cancel: `{ label, onClick }`, or any node. */
const actionButton = (engine, toastItem, key, classes, classKey) => () => {
	const spec = toastItem[key];

	if(!spec) {
		return null;
	}

	if(isRenderableObject(spec)) {
		return spec;
	}

	return el("button", {
		type: "button",
		[`data-${key}`]: "",
		class: cn(classes, partClass(toastItem, classKey)),
		onclick: (event) => {
			if(spec.onClick) {
				spec.onClick(event);
			}

			if(!event.defaultPrevented) {
				engine.dismiss(toastItem.id);
			}
		}
	}, read(spec.label));
};

/** Is this a `toast.custom()` toast (no sonner chrome around its content)? */
const isCustom = (item) => item.variant === "custom" && Boolean(item.custom);

/**
 * sonner's icon slot. A loading toast shows the spinner (or its own icon); a
 * `toast.promise()` toast keeps the spinner, hidden, beside its result icon;
 * other toasts show their own icon, else the Toaster's for the type. A plain
 * `toast()` has none, and `icon: null` (or a type's icon set to null) hides it.
 */
const iconSlot = (item, options) => () => {
	const icons = options.icons || {};
	const own = item.icon !== undefined && item.icon !== null ? read(item.icon) : null;
	const loading = item.variant === "loading";
	const typed = item.variant in ICONS;
	const loaderIcon = icons.loading || ICONS.loading;

	if(item.icon === null || (!typed && !own && !item.promise) || (icons[item.variant] === null && !own)) {
		return null;
	}

	const builtin = icons[item.variant] || ICONS[item.variant];
	const draw = (icon) => (typeof icon === "function" ? icon() : icon.cloneNode(true));

	// sonner wraps the Toaster's loading icon so it can fade out on settle.
	const loader = () => el("div", {
		class: cn("sonner-loader", LOADER, partClass(item, "loader")),
		"data-visible": String(loading)
	}, draw(loaderIcon));

	let spinner = null;

	if(loading) {
		spinner = own || loader();
	} else if(item.promise) {
		spinner = loader();
	}

	let shown = null;

	if(!loading) {
		shown = own || (builtin ? draw(builtin) : null);
	}

	return el("div", { "data-icon": "", class: cn(ICON, partClass(item, "icon")) }, spinner, shown);
};

const body = (engine, item, options) => {
	const content = (...children) => el("div", { "data-content": "", class: cn("flex flex-col gap-0.5", partClass(item, "content")) }, ...children);

	// sonner renders a custom toast's node where a title goes, with no chrome.
	if(isCustom(item)) {
		return [content(el("div", { "data-title": "", class: partClass(item, "title") }, () => item.custom(item.id)))];
	}

	const closeButton = () => {
		const wanted = item.closeButton !== undefined ? item.closeButton : read(options.closeButton);

		// sonner never offers to close a toast that is still loading.
		if(!wanted || item.dismissible === false || item.variant === "loading") {
			return null;
		}

		return el("button", {
			type: "button",
			"aria-label": "Close toast",
			"data-close-button": "",
			// sonner marks it disabled while loading; a loading toast has none.
			"data-disabled": "false",
			class: cn(CLOSE, partClass(item, "closeButton")),
			onclick: () => engine.dismiss(item.id)
		}, closeIcon());
	};

	return [
		closeButton,
		iconSlot(item, options),
		content(
			el("div", { "data-title": "", class: cn("leading-normal font-medium", partClass(item, "title")) }, () => read(textOf(item).title)),
			() => {
				const description = textOf(item).description;

				return description ? el("div", { "data-description": "", class: cn("leading-[1.4] font-normal opacity-80", partClass(item, "description")) }, read(description)) : null;
			}
		),
		actionButton(engine, item, "cancel", CANCEL, "cancelButton"),
		actionButton(engine, item, "action", ACTION, "actionButton")
	];
};

/**
 * Mount once. Every option except `toaster` may be a thunk.
 *
 * @param {object} [props]
 * @param {string} [props.position] "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"
 * @param {boolean} [props.expand] always show the stack fanned out
 * @param {boolean} [props.richColors] tinted success/info/warning/error toasts
 * @param {boolean} [props.closeButton] an × on every toast
 * @param {number} [props.duration] default auto-dismiss in ms
 * @param {number} [props.visibleToasts] how many show at once (default 3)
 * @param {number} [props.gap] px between fanned-out toasts (default 14)
 * @param {string} [props.offset] distance from the viewport edge (default "32px")
 * @param {("light"|"dark"|"system")} [props.theme] "dark" forces dark colors
 * @param {object} [props.icons] `{ success, info, warning, error, loading }` overrides
 * @param {object} [props.toaster] a toastLayer() (default: the one toast() and notify use);
 *   its qrp controller's `exitMs` is how long a dismissed toast animates out (sonner's is 200)
 * @returns {HTMLElement}
 */
export const Toaster = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["position", "expand", "richColors", "closeButton", "duration", "visibleToasts", "gap", "offset", "theme", "toaster", "class", "icons", "style"]);
	const engine = own.toaster || sonner;
	const position = own.position || "bottom-right";
	const gap = own.gap === undefined ? GAP : own.gap;
	const visibleToasts = own.visibleToasts || VISIBLE_TOASTS;
	// Per stack: does it hold the pointer or focus? Any one pauses the countdowns.
	const holds = state(Object.fromEntries(POSITIONS.map((at) => [at, false])));
	const stacks = new Map();

	if(own.duration) {
		engine.configure({ duration: own.duration });
	}

	/**
	 * One corner's list. Like sonner, the Toaster's own position always has one,
	 * and a toast's `position` opens another while it has toasts.
	 *
	 * @param {string} at "bottom-right" …
	 * @returns {HTMLElement}
	 */
	const stackFor = (at) => {
		const [yPosition, xPosition] = at.split("-");
		const lift = yPosition === "bottom" ? -1 : 1;
		const ui = state({ hovered: false, focused: false, heights: {} });
		const lastIndex = new Map();
		const mine = (item) => (POSITIONS.includes(item.position) ? item.position : position) === at;

		// Newest first (qrp appends, so read the live items back to front).
		const live = () => engine.items().filter((item) => !item.removed && mine(item)).reverse();
		const expanded = () => Boolean(read(own.expand)) || ui.hovered || ui.focused;
		const heightOf = (id) => ui.heights[id] || 0;

		const indexOf = (item) => {
			const index = live().indexOf(item);

			if(index !== -1) {
				lastIndex.set(item.id, index);

				return index;
			}

			return lastIndex.get(item.id) || 0;
		};

		// Distance from the edge when fanned out: the heights of the toasts in front
		// plus one gap per toast.
		const offsetOf = (index) => live().slice(0, index).reduce((sum, item) => sum + heightOf(item.id), 0) + index * gap;

		const styleOf = (item, mounted) => () => {
			const index = indexOf(item);
			const front = index === 0;
			const isExpanded = expanded();
			const ownHeight = heightOf(item.id);
			const frontItem = live()[0];
			const frontHeight = frontItem ? heightOf(frontItem.id) : ownHeight;
			const style = { zIndex: String(visibleToasts + 1 - index), opacity: "1", height: ownHeight ? `${ownHeight}px` : "" };

			if(!mounted.on) {
				return Object.assign(style, { transform: `translateY(${-lift * 100}%)`, opacity: "0" });
			}

			if(item.removed) {
				if(front) {
					return Object.assign(style, { transform: `translateY(${-lift * 100}%)`, opacity: "0" });
				}

				const transform = isExpanded ? `translateY(calc(${lift * offsetOf(index)}px + ${-lift * 100}%))` : `translateY(${-lift * 40}%)`;

				return Object.assign(style, { transform, opacity: "0" });
			}

			if(index >= visibleToasts) {
				style.opacity = "0";
			}

			if(isExpanded) {
				return Object.assign(style, { transform: `translateY(${lift * offsetOf(index)}px)` });
			}

			return Object.assign(style, {
				transform: `translateY(${lift * gap * index}px) scale(${1 - index * SCALE_STEP})`,
				height: front || !frontHeight ? style.height : `${frontHeight}px`
			});
		};

		const renderToast = (item) => {
			const mounted = state({ on: false });

			const node = el("li", {
				"data-sonner-toast": "",
				"data-slot": "sonner-toast",
				// Announced by the Toaster's live region, like sonner's (no
				// per-toast role: a nested live region would announce twice).
				tabindex: "0",
				"data-type": () => item.variant,
				"data-styled": () => String(!isCustom(item)),
				"data-promise": () => String(Boolean(item.promise)),
				"data-rich": () => String(Boolean(read(own.richColors))),
				"data-y-position": yPosition,
				"data-x-position": xPosition,
				"data-front": () => String(indexOf(item) === 0),
				"data-expanded": () => String(expanded()),
				"data-mounted": () => String(mounted.on),
				"data-removed": () => String(Boolean(item.removed)),
				"data-visible": () => String(indexOf(item) < visibleToasts),
				class: () => cn(TOAST_BASE, isCustom(item) ? TOAST_UNSTYLED : TOAST, item.class, partClass(item, "toast"), partClass(item, item.variant)),
				style: styleOf(item, mounted)
			}, ...body(engine, item, { icons: own.icons, closeButton: own.closeButton }));

			const measure = () => {
				if(!node.isConnected) {
					return;
				}

				const previous = node.style.height;

				node.style.height = "auto";

				const height = node.getBoundingClientRect().height;

				node.style.height = previous;

				if(height && untracked(() => ui.heights[item.id]) !== height) {
					ui.heights[item.id] = height;
				}
			};

			// Measure after content changes (a promise toast swapping its message).
			effect(() => {
				read(textOf(item).title);
				read(textOf(item).description);
				item.variant;
				requestAnimationFrame(measure);
			});

			// Two frames: one to lay out off-screen, one to transition in.
			requestAnimationFrame(() => requestAnimationFrame(() => {
				measure();
				mounted.on = true;
			}));

			onDispose(() => {
				delete ui.heights[item.id];
				lastIndex.delete(item.id);

				// Removing the focused node fires no focusout: if it was in this
				// toast, hand focus back once the toasts are all gone.
				// sonner does it when its last toast leaves (its lists unmount);
				// otherwise focus stays dropped, as it does there.
				queueMicrotask(() => {
					if(!untracked(() => ui.focused) || stack.contains(document.activeElement)) {
						return;
					}

					if(untracked(() => engine.items().length) === 0) {
						giveFocusBack();
					} else {
						focusReturn.to = null;
						ui.focused = false;
					}
				});
			});

			return node;
		};

		effect(() => {
			const held = ui.hovered || ui.focused;

			untracked(() => { holds[at] = held; });
		});

		// The stack can vanish under a resting pointer; don't stay "hovered".
		effect(() => {
			if(live().length === 0) {
				untracked(() => { ui.hovered = false; });
			}
		});

		// Where focus was before it came into the stack (sonner's
		// lastFocusedElement): it goes back there when a toast that held it is
		// dismissed, instead of falling to <body>.
		const focusReturn = { to: null };

		const giveFocusBack = () => {
			const target = focusReturn.to;

			focusReturn.to = null;
			ui.focused = false;

			if(target && target.isConnected && typeof target.focus === "function") {
				target.focus({ preventScroll: true });
			}
		};

		// Toasts newest first in the DOM, like sonner's list (and its reading order).
		const stack = el("ol", {
			"data-sonner-toaster": "",
			"data-slot": "sonner-toaster",
			"data-y-position": yPosition,
			"data-x-position": xPosition,
			tabindex: "-1",
			class: TOASTER,
			onpointerenter: () => { ui.hovered = true; },
			onpointerleave: () => { ui.hovered = false; },
			onfocusin: (event) => {
				if(!ui.focused) {
					focusReturn.to = stack.contains(event.relatedTarget) ? null : event.relatedTarget;
				}

				ui.focused = true;
			},
			onfocusout: (event) => {
				if(stack.contains(event.relatedTarget)) {
					return;
				}

				// Focus dropped to nothing (a click on no control): hand it back.
				// A node leaving the DOM blurs too; that case is the toast's
				// dispose below.
				if(!event.relatedTarget) {
					queueMicrotask(() => {
						if(event.target.isConnected) {
							giveFocusBack();
						}
					});

					return;
				}

				focusReturn.to = null;
				ui.focused = false;
			}
		}, list(() => engine.items().filter(mine).reverse(), (item) => item.id, renderToast));

		stacks.set(at, { stack, ui, live });

		onDispose(() => {
			stacks.delete(at);
			untracked(() => { holds[at] = false; });
		});

		return stack;
	};

	const pauseWhile = () => {
		if(POSITIONS.some((at) => holds[at]) || document.hidden) {
			engine.pause();
		} else {
			engine.resume();
		}
	};

	effect(() => {
		POSITIONS.forEach((at) => holds[at]);
		untracked(pauseWhile);
	});

	const onVisibility = () => pauseWhile();

	document.addEventListener("visibilitychange", onVisibility);

	// The Toaster's position first, then the corners toasts asked for, newest
	// first (sonner's order).
	const positions = () => [...new Set([position].concat(engine.items().slice().reverse().map((item) => item.position).filter((at) => POSITIONS.includes(at))))];

	// sonner's hotkey: Alt+T jumps to the notifications.
	const onKey = (event) => {
		const first = [...stacks.values()].find((entry) => entry.live().length > 0);

		if(event.altKey && event.code === "KeyT" && first) {
			first.stack.focus();
			first.ui.focused = true;
		}
	};

	document.addEventListener("keydown", onKey);

	onDispose(() => {
		document.removeEventListener("visibilitychange", onVisibility);
		document.removeEventListener("keydown", onKey);
	});

	return el("section", Object.assign({
		"aria-label": "Notifications alt+T",
		// Out of the tab order: Alt+T reaches it (sonner's).
		tabindex: "-1",
		"aria-live": "polite",
		"aria-relevant": "additions text",
		"aria-atomic": "false",
		"data-slot": "sonner",
		// Modals leave this region usable: a toast fired from a dialog must be
		// clickable and announced (utils/layer.js hideOthers).
		"data-qs-keep": "",
		class: cn("toaster group", own.theme === "dark" ? "dark" : null, own.class),
		// A string: custom properties don't survive Object.assign onto node.style.
		style: [
			"--normal-bg: var(--popover)",
			"--normal-text: var(--popover-foreground)",
			"--normal-border: var(--border)",
			"--border-radius: var(--radius)",
			`--offset: ${typeof own.offset === "number" ? `${own.offset}px` : own.offset || OFFSET}`,
			own.style || ""
		].filter(Boolean).join("; ")
	}, rest), list(positions, (at) => at, stackFor));
};
