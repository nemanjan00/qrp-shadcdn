/**
 * reui/scrollspy.js — Scrollspy: a nav whose anchors (`data-scrollspy-anchor=
 * "<section id>"`) follow the scroll position of a target, and scroll the
 * target to their section on click. The anchor of the section closest to (but
 * not below) the top gets `data-active="true"`; the URL hash follows it.
 *
 *   Scrollspy({ target: () => content, offset: 50 },
 *     Button({ "data-scrollspy-anchor": "intro" }, "Intro"), …)
 *
 * `target` is the scroll container (element, `document`, or a thunk returning
 * one, for a container built after the nav); a ScrollArea inside it is
 * followed through its viewport. `offset` (px, or per anchor with
 * `data-scrollspy-offset`), `smooth` (default true), `history` (default true:
 * sync `location.hash`), `dataAttribute` (default "scrollspy"), `onUpdate(id)`.
 * Ported from ReUI (https://reui.io/docs/components/scrollspy, MIT, Keenthemes).
 */

import { el, onDispose } from "@nemanjan00/qrp";
import { parseArgs, pick, read } from "../utils/index.js";

/** Delay before the first sync (and the jump to `location.hash`), as ReUI. */
const INITIAL_SYNC_MS = 100;

/** Pixels from the bottom that count as "scrolled to the end". */
const BOTTOM_SLACK = 2;

const VIEWPORT = "[data-slot=\"scroll-area-viewport\"]";

const escapeValue = (value) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(value) : value.replace(/["\\]/g, "\\$&"));

/**
 * @param {object} [props]
 * @param {Element|Document|Function} [props.target] scroll container, or a thunk returning it
 * @param {Function} [props.onUpdate] (sectionId) => void on every sync
 * @param {number} [props.offset] px subtracted from each section's top (default 0)
 * @param {boolean} [props.smooth] smooth scrolling on anchor click (default true)
 * @param {string} [props.dataAttribute] anchor attribute stem (default "scrollspy")
 * @param {boolean} [props.history] mirror the active section in location.hash (default true)
 * @param {...*} children the nav, holding the anchors
 * @returns {HTMLElement}
 */
export const Scrollspy = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["target", "targetRef", "onUpdate", "offset", "smooth", "dataAttribute", "history", "throttleTime"]);
	const offset = own.offset === undefined ? 0 : own.offset;
	const smooth = own.smooth !== false;
	const history = own.history !== false;
	const attribute = own.dataAttribute || "scrollspy";
	const anchorAttr = `data-${attribute}-anchor`;
	const offsetAttr = `data-${attribute}-offset`;
	const tracker = { previous: null };

	const root = el("div", Object.assign({ "data-slot": "scrollspy" }, rest), ...children);

	const target = () => {
		const source = own.target === undefined ? own.targetRef : own.target;

		if(source && typeof source === "object" && "current" in source) {
			return source.current;
		}

		return read(source);
	};
	const anchors = () => Array.from(root.querySelectorAll(`[${anchorAttr}]`));
	const offsetFor = (anchor) => {
		const custom = anchor.getAttribute(offsetAttr);

		return custom ? parseInt(custom, 10) : offset;
	};
	const viewportOf = (element) => {
		const viewport = element.querySelector(VIEWPORT);

		return viewport instanceof HTMLElement ? viewport : element;
	};

	const setActive = (sectionId, force) => {
		if(!sectionId) {
			return;
		}

		anchors().forEach((anchor) => {
			if(anchor.getAttribute(anchorAttr) === sectionId) {
				anchor.setAttribute("data-active", "true");
			} else {
				anchor.removeAttribute("data-active");
			}
		});

		if(own.onUpdate) {
			own.onUpdate(sectionId);
		}

		if(history && (force || tracker.previous !== sectionId)) {
			window.history.replaceState({}, "", `#${sectionId}`);
		}

		tracker.previous = sectionId;
	};

	const sync = () => {
		const list = anchors();
		const container = target();

		if(list.length === 0 || !container) {
			return;
		}

		const isDocument = container === document;
		const scroller = isDocument ? document.documentElement : viewportOf(container);
		const scrollTop = scroller === document.documentElement
			? window.scrollY || document.documentElement.scrollTop
			: scroller.scrollTop;

		const best = list.reduce((acc, anchor, index) => {
			const section = document.getElementById(anchor.getAttribute(anchorAttr));

			if(!section) {
				return acc;
			}

			const top = section.offsetTop - offsetFor(anchor);
			const delta = Math.abs(top - scrollTop);

			if(top <= scrollTop && delta < acc.delta) {
				return { index, delta };
			}

			return acc;
		}, { index: 0, delta: Infinity });

		const atBottom = scrollTop + scroller.clientHeight >= scroller.scrollHeight - BOTTOM_SLACK;
		const active = list[atBottom ? list.length - 1 : best.index];

		setActive(active ? active.getAttribute(anchorAttr) || null : null, false);
	};

	const scrollToAnchor = (anchor) => {
		const sectionId = (anchor.getAttribute(anchorAttr) || "").replace("#", "") || null;
		const section = sectionId ? document.getElementById(sectionId) : null;

		if(!section) {
			return;
		}

		const container = target();
		const scroller = container === document ? window : container && viewportOf(container);

		if(scroller && "scrollTo" in scroller) {
			scroller.scrollTo({
				top: section.offsetTop - offsetFor(anchor),
				left: 0,
				behavior: smooth ? "smooth" : "auto"
			});
		}

		setActive(sectionId, true);
	};

	root.addEventListener("click", (event) => {
		const anchor = event.target.closest && event.target.closest(`[${anchorAttr}]`);

		if(anchor && root.contains(anchor)) {
			event.preventDefault();
			scrollToAnchor(anchor);
		}
	});

	const onScroll = (event) => {
		const container = target();

		if(!container) {
			return;
		}

		if(container === document || (container instanceof Element && container.contains(event.target))) {
			sync();
		}
	};

	// Capture on window: scroll does not bubble, and the target may be built later.
	window.addEventListener("scroll", onScroll, true);

	const initial = setTimeout(() => {
		const hash = window.location.hash.replace("#", "");
		const anchor = hash ? root.querySelector(`[${anchorAttr}="${escapeValue(hash)}"]`) : null;

		if(anchor) {
			scrollToAnchor(anchor);
		}

		sync();
	}, INITIAL_SYNC_MS);

	onDispose(() => {
		window.removeEventListener("scroll", onScroll, true);
		clearTimeout(initial);
	});

	return root;
};
