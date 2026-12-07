/**
 * components/message-scroller.js — MessageScroller: the scroll frame of a chat
 * transcript. It opens at a chosen position, follows streamed output while the
 * reader is at the live edge, lands a new question at the top of the view
 * (anchored turns, with a peek of the turn before), keeps the reader's place
 * when history is prepended, and shows a jump-to-latest button.
 *
 *   MessageScrollerProvider({ autoScroll: true },
 *     MessageScroller(
 *       MessageScrollerViewport({ "aria-label": "Transcript" },
 *         MessageScrollerContent(
 *           list(() => s.turns, (t) => t.id, (t) =>
 *             MessageScrollerItem({ messageId: t.id, scrollAnchor: t.role === "user" }, …)))),
 *       MessageScrollerButton()))
 *
 * MessageScrollerProvider props (plain values or thunks): `autoScroll`
 * (false), `defaultScrollPosition` ("end" | "start" | "last-anchor"; re-applied
 * when it changes), `scrollEdgeThreshold` (8), `scrollPreviousItemPeek` (64),
 * `scrollMargin` (0). It renders no element: its children are provided the
 * scroller controller through qrp `context`.
 *
 * React's hooks become lookups: `useMessageScroller(node?)`,
 * `useMessageScrollerScrollable(node?)`, `useMessageScrollerVisibility(node?)`
 * resolve the provider around `node`, or the most recently created provider.
 * Their getters are reactive (read them in a thunk or effect).
 *
 * Port of @shadcn/react's message-scroller primitive (MIT).
 * https://ui.shadcn.com/docs/components/message-scroller
 */

import { el, state, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, read, fragmentOf } from "../utils/index.js";
import { ArrowDownIcon } from "../icons/index.js";
import { Button } from "./button.js";

const SCROLL_EDGE_THRESHOLD = 8;
const SCROLL_PREVIOUS_ITEM_PEEK = 64;
const SCROLL_MARGIN = 0;
const EPSILON = 0.5;
const AUTOSCROLLING_MS = 180;
const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "End", "Home", "PageDown", "PageUp", " "];
const NO_EDGES = Object.freeze({ start: false, end: false });

// --- geometry -------------------------------------------------------------------

const px = (value) => {
	const parsed = Number.parseFloat(value || "");

	return Number.isFinite(parsed) ? parsed : 0;
};

const paddingOf = (node) => {
	const style = window.getComputedStyle(node);

	return {
		start: px(style.paddingBlockStart || style.paddingTop),
		end: px(style.paddingBlockEnd || style.paddingBottom)
	};
};

const spacerPadding = (spacer) => (spacer && spacer.parentElement ? paddingOf(spacer.parentElement) : { start: 0, end: 0 });

const rowGapOf = (node) => {
	if(!node) {
		return 0;
	}

	const style = window.getComputedStyle(node);

	return px(style.rowGap === "normal" ? style.gap : style.rowGap);
};

/** The content's rows: element children other than the spacer. */
const itemsOf = (content, spacer) => [...content.children].filter((node) => node !== spacer);

const isAnchor = (node) => Boolean(node) && node.getAttribute("data-scroll-anchor") === "true";

const firstAnchorFrom = (items, index) => items.slice(index).find(isAnchor) || null;

const firstUnhandledAnchor = (items, handled) => items.find((node) => isAnchor(node) && !handled.has(node)) || null;

const severalAnchorsFrom = (items, index) => items.slice(index).filter(isAnchor).length > 1;

const lastAnchor = (items) => items.slice().reverse().find(isAnchor) || null;

/** Offset of `node` from the top of the viewport's scrolled content. */
const offsetIn = (node, viewport) => node.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;

/** Distance of `node` from the viewport's visible top edge. */
const topIn = (node, viewport) => node.getBoundingClientRect().top - viewport.getBoundingClientRect().top;

/** Height of the real content (rows + padding), ignoring the spacer. */
const contentExtent = (content, spacer, viewport) => {
	const padding = paddingOf(content);
	const top = viewport.getBoundingClientRect().top;

	return itemsOf(content, spacer).reduce((extent, node) => {
		return Math.max(extent, node.getBoundingClientRect().bottom - top + viewport.scrollTop + padding.end);
	}, padding.start + padding.end);
};

const maxScroll = (viewport) => Math.max(0, viewport.scrollHeight - viewport.clientHeight);

const edgesOf = (els, threshold) => {
	if(!els.viewport || !els.content) {
		return NO_EDGES;
	}

	const extent = contentExtent(els.content, els.spacer, els.viewport);

	return {
		start: els.viewport.scrollTop > threshold,
		end: extent - els.viewport.scrollTop - els.viewport.clientHeight > threshold
	};
};

/**
 * @param {object} options
 * @param {string} options.align "start" | "center" | "end" | "nearest"
 * @param {Element} options.element
 * @param {number} options.margin
 * @param {Element} options.spacer
 * @param {Element} options.viewport
 * @returns {number} the scrollTop that puts `element` at `align`
 */
const scrollTopFor = (options) => {
	const viewport = options.viewport;
	const offset = offsetIn(options.element, viewport);
	const height = options.element.getBoundingClientRect().height;
	const padding = spacerPadding(options.spacer);

	if(options.align === "center") {
		const room = Math.max(0, viewport.clientHeight - padding.start - padding.end);

		return offset - padding.start - (room - height) / 2 - options.margin;
	}

	if(options.align === "end") {
		return offset - viewport.clientHeight + height + padding.end + options.margin;
	}

	if(options.align === "nearest") {
		const bottom = offset + height;
		const viewTop = viewport.scrollTop + padding.start;
		const viewBottom = viewport.scrollTop + viewport.clientHeight - padding.end;

		if(offset >= viewTop && bottom <= viewBottom) {
			return viewport.scrollTop;
		}

		if(offset < viewTop) {
			return offset - padding.start - options.margin;
		}

		return bottom - viewport.clientHeight + padding.end + options.margin;
	}

	return offset - padding.start - options.margin;
};

const sameVisibility = (a, b) => a.currentAnchorId === b.currentAnchorId &&
	a.visibleMessageIds.length === b.visibleMessageIds.length &&
	a.visibleMessageIds.every((id, index) => id === b.visibleMessageIds[index]);

// --- controller -----------------------------------------------------------------

/**
 * The scroll engine one MessageScrollerProvider owns. Parts register their
 * elements; everything else is internal.
 *
 * @param {object} own the provider's props (plain values or thunks)
 * @returns {object}
 */
const createScroller = (own) => {
	const option = (key, fallback) => {
		const value = read(own[key]);

		return value === undefined ? fallback : value;
	};
	const autoScroll = () => Boolean(option("autoScroll", false));
	const position = () => option("defaultScrollPosition", "end");
	const threshold = () => option("scrollEdgeThreshold", SCROLL_EDGE_THRESHOLD);
	const peek = () => option("scrollPreviousItemPeek", SCROLL_PREVIOUS_ITEM_PEEK);
	const margin = () => option("scrollMargin", SCROLL_MARGIN);

	const initialPosition = untracked(position);
	const ui = state({
		start: false,
		end: false,
		pending: initialPosition === "end" || initialPosition === "last-anchor",
		currentAnchorId: null,
		visibleMessageIds: []
	});
	const els = { root: null, viewport: null, content: null, spacer: null };
	const messages = new Map();
	const visibleIds = new Set();
	const frames = { state: 0, visibility: 0, pending: 0 };
	const vars = {
		mode: untracked(autoScroll) ? "following-bottom" : "free-scrolling",
		autoscrolling: false,
		autoscrollingTimer: null,
		anchored: null,
		itemCount: 0,
		firstItem: null,
		lastScrollTop: 0,
		prependRestore: null,
		preserveScrollOnPrepend: true,
		pendingScrollToMessage: null,
		spacerGap: 0,
		spacerHeight: 0,
		defaultApplied: false,
		position: initialPosition,
		mounted: false,
		visibilityWanted: false,
		observer: null,
		handledAnchors: new WeakSet()
	};

	const clearPending = () => {
		ui.pending = false;
	};

	const markDefaultApplied = () => {
		vars.defaultApplied = true;
		clearPending();
	};

	const applyAttributes = (edges) => {
		const value = [edges.start && "start", edges.end && "end"].filter(Boolean).join(" ");

		[els.root, els.viewport].filter(Boolean).forEach((node) => {
			if(value) {
				node.setAttribute("data-scrollable", value);
			} else {
				node.removeAttribute("data-scrollable");
			}

			node.toggleAttribute("data-autoscrolling", vars.autoscrolling);
		});
	};

	const updateMode = (edges) => {
		const top = els.viewport ? els.viewport.scrollTop : 0;
		const movedUp = top < vars.lastScrollTop - EPSILON;

		vars.lastScrollTop = top;

		if(autoScroll() && !edges.end && vars.mode !== "settling-jump" && vars.mode !== "anchored-to-message") {
			vars.mode = "following-bottom";
		} else if(vars.mode === "following-bottom" && edges.end && movedUp && !vars.autoscrolling) {
			vars.mode = "free-scrolling";
		}
	};

	/** Measure the edges and publish them (attributes + reactive state). */
	const commit = () => {
		const edges = edgesOf(els, threshold());

		updateMode(edges);

		const shown = vars.mode === "following-bottom" ? { start: edges.start, end: false } : edges;

		applyAttributes(shown);

		if(ui.start !== shown.start) {
			ui.start = shown.start;
		}

		if(ui.end !== shown.end) {
			ui.end = shown.end;
		}
	};

	const scheduleCommit = () => {
		if(!frames.state) {
			frames.state = window.requestAnimationFrame(() => {
				frames.state = 0;
				commit();
			});
		}
	};

	const visibilityNow = () => {
		const content = els.content;
		const viewport = els.viewport;

		if(!content || !viewport) {
			return { currentAnchorId: null, visibleMessageIds: [] };
		}

		const box = viewport.getBoundingClientRect();
		const line = box.top + margin() + peek();
		const noObserver = typeof IntersectionObserver === "undefined";

		return itemsOf(content, els.spacer).reduce((result, node) => {
			const id = node.getAttribute("data-message-id");

			if(!id) {
				return result;
			}

			const anchor = isAnchor(node);
			const rect = anchor || noObserver ? node.getBoundingClientRect() : null;
			const visible = noObserver && rect ? rect.bottom > line && rect.top < box.bottom : visibleIds.has(id);

			return {
				currentAnchorId: anchor && rect && rect.top <= line + EPSILON ? id : result.currentAnchorId,
				visibleMessageIds: visible ? result.visibleMessageIds.concat(id) : result.visibleMessageIds
			};
		}, { currentAnchorId: null, visibleMessageIds: [] });
	};

	const scheduleVisibility = () => {
		if(!vars.visibilityWanted || frames.visibility) {
			return;
		}

		frames.visibility = window.requestAnimationFrame(() => {
			frames.visibility = 0;

			const next = visibilityNow();

			if(!sameVisibility(next, { currentAnchorId: ui.currentAnchorId, visibleMessageIds: ui.visibleMessageIds })) {
				ui.currentAnchorId = next.currentAnchorId;
				ui.visibleMessageIds = next.visibleMessageIds;
			}
		});
	};

	const setAutoscrolling = (flag) => {
		if(vars.autoscrollingTimer !== null) {
			window.clearTimeout(vars.autoscrollingTimer);
			vars.autoscrollingTimer = null;
		}

		if(vars.autoscrolling !== flag) {
			vars.autoscrolling = flag;
			commit();
		}

		if(flag) {
			vars.autoscrollingTimer = window.setTimeout(() => {
				vars.autoscrollingTimer = null;
				vars.autoscrolling = false;
				commit();
			}, AUTOSCROLLING_MS);
		}
	};

	/** Size the spacer that lets a short last turn scroll to the top. */
	const setSpacer = (height) => {
		const spacer = els.spacer;

		if(!spacer) {
			return;
		}

		const value = Math.max(0, Math.ceil(height));

		if(vars.spacerHeight === value) {
			return;
		}

		vars.spacerHeight = value;
		spacer.hidden = value === 0;
		spacer.style.height = `${value}px`;
		spacer.style.marginTop = value > 0 ? `${-vars.spacerGap}px` : "";
	};

	const scrollTo = (top, options = {}) => {
		const viewport = els.viewport;

		if(!viewport) {
			return;
		}

		const target = Math.max(0, top);

		if(Math.abs(viewport.scrollTop - target) <= EPSILON) {
			viewport.scrollTop = target;
			commit();

			return;
		}

		if(options.autoscrolling) {
			setAutoscrolling(true);
		}

		viewport.scrollTo({ top: target, behavior: options.behavior || "auto" });
		scheduleCommit();
	};

	const scrollToStart = (options = {}) => {
		if(!els.viewport) {
			return false;
		}

		setSpacer(0);
		vars.anchored = null;
		vars.mode = "free-scrolling";
		scrollTo(0, { behavior: options.behavior });
		scheduleVisibility();

		return true;
	};

	const scrollToEnd = (options = {}) => {
		const viewport = els.viewport;

		if(!viewport) {
			return false;
		}

		setSpacer(0);
		vars.anchored = null;
		vars.mode = autoScroll() ? "following-bottom" : "free-scrolling";
		scrollTo(maxScroll(viewport), { autoscrolling: true, behavior: options.behavior });
		scheduleVisibility();

		return true;
	};

	const scrollToElement = (element, options = {}, extra = {}) => {
		const content = els.content;
		const viewport = els.viewport;

		if(!content || !viewport || !content.contains(element)) {
			return false;
		}

		const base = options.scrollMargin === undefined ? margin() : options.scrollMargin;
		const top = scrollTopFor({
			align: options.align || "start",
			element,
			margin: extra.keepPreviousPeek ? base + peek() : base,
			spacer: els.spacer,
			viewport
		});

		setSpacer(top + viewport.clientHeight - contentExtent(content, els.spacer, viewport));
		vars.prependRestore = { element, viewportTop: topIn(element, viewport) };
		vars.mode = extra.keepPreviousPeek ? "anchored-to-message" : "settling-jump";
		vars.anchored = extra.keepPreviousPeek ? element : null;
		scrollTo(top, { behavior: options.behavior });
		scheduleVisibility();

		return true;
	};

	const reanchor = () => {
		const element = vars.anchored;

		if(!element || !element.isConnected || vars.mode !== "anchored-to-message") {
			return false;
		}

		return scrollToElement(element, { align: "start" }, { keepPreviousPeek: true });
	};

	const scrollToMessage = (messageId, options) => {
		const element = messages.get(messageId);

		if(element) {
			markDefaultApplied();
			vars.pendingScrollToMessage = scrollToElement(element, options) ? null : { messageId, options };

			return true;
		}

		if(vars.itemCount === 0) {
			vars.pendingScrollToMessage = { messageId, options };
			markDefaultApplied();

			return true;
		}

		return false;
	};

	const flushPendingScrollToMessage = () => {
		const pending = vars.pendingScrollToMessage;

		if(!pending) {
			return false;
		}

		const element = messages.get(pending.messageId);

		if(!element || !scrollToElement(element, pending.options)) {
			return false;
		}

		vars.pendingScrollToMessage = null;
		markDefaultApplied();

		return true;
	};

	/** Keep the remembered row where it was after rows are prepended above it. */
	const restorePrepend = () => {
		const restore = vars.prependRestore;
		const viewport = els.viewport;

		if(!restore || !viewport || !restore.element.isConnected) {
			return false;
		}

		const delta = topIn(restore.element, viewport) - restore.viewportTop;

		if(Math.abs(delta) <= EPSILON) {
			return false;
		}

		viewport.scrollTop += delta;
		restore.viewportTop = topIn(restore.element, viewport);
		scheduleCommit();
		scheduleVisibility();

		return true;
	};

	/** Remember the first visible message row and where it sits. */
	const capturePrepend = () => {
		const content = els.content;
		const viewport = els.viewport;

		if(!content || !viewport) {
			vars.prependRestore = null;

			return;
		}

		const box = viewport.getBoundingClientRect();
		const first = itemsOf(content, els.spacer).find((node) => {
			if(!node.getAttribute("data-message-id")) {
				return false;
			}

			const rect = node.getBoundingClientRect();

			return rect.bottom > box.top && rect.top < box.bottom;
		});

		vars.prependRestore = first ? { element: first, viewportTop: topIn(first, viewport) } : null;
	};

	const schedulePendingFlush = () => {
		if(!frames.pending) {
			frames.pending = window.requestAnimationFrame(() => {
				frames.pending = 0;

				if(flushPendingScrollToMessage()) {
					capturePrepend();
				}
			});
		}
	};

	/** Open the thread at `defaultScrollPosition`, once per position. */
	const applyDefault = () => {
		const where = vars.position;

		if(!where || vars.defaultApplied || vars.itemCount === 0) {
			return false;
		}

		const applied = (() => {
			if(where === "last-anchor") {
				const content = els.content;
				const viewport = els.viewport;
				const anchor = content && viewport ? lastAnchor(itemsOf(content, els.spacer)) : null;

				if(!anchor) {
					return scrollToEnd({ behavior: "auto" });
				}

				const fits = contentExtent(content, els.spacer, viewport) - offsetIn(anchor, viewport) <= viewport.clientHeight;

				return fits
					? scrollToEnd({ behavior: "auto" })
					: scrollToElement(anchor, { align: "start" }, { keepPreviousPeek: true });
			}

			return where === "end" ? scrollToEnd({ behavior: "auto" }) : scrollToStart({ behavior: "auto" });
		})();

		if(applied) {
			markDefaultApplied();
		}

		return applied;
	};

	/** React to rows being added, removed or reordered. */
	const handleContentChange = () => {
		const content = els.content;

		if(!content) {
			return;
		}

		const items = itemsOf(content, els.spacer);
		const previousCount = vars.itemCount;
		const previousFirst = vars.firstItem;

		vars.itemCount = items.length;
		vars.firstItem = items[0] || null;

		const respond = () => {
			if(flushPendingScrollToMessage()) {
				return;
			}

			if(previousCount === 0) {
				if(applyDefault() || (items.length > 0 && autoScroll() && scrollToEnd({ behavior: "auto" }))) {
					return;
				}

				commit();
				scheduleVisibility();

				return;
			}

			const firstMoved = previousFirst ? items.indexOf(previousFirst) : -1;

			if(vars.preserveScrollOnPrepend && firstMoved > 0) {
				restorePrepend();

				return;
			}

			if(items.length > previousCount) {
				const anchor = firstAnchorFrom(items, previousCount);

				if(anchor) {
					if(autoScroll() && vars.mode === "following-bottom" && severalAnchorsFrom(items, previousCount)) {
						scrollToEnd({ behavior: "auto" });

						return;
					}

					scrollToElement(anchor, { align: "start" }, { keepPreviousPeek: true });
					vars.handledAnchors.add(anchor);

					return;
				}
			}

			if(items.length === previousCount) {
				const anchor = firstUnhandledAnchor(items, vars.handledAnchors);

				if(anchor) {
					scrollToElement(anchor, { align: "start" }, { keepPreviousPeek: true });
					vars.handledAnchors.add(anchor);

					return;
				}
			}

			if(vars.mode === "following-bottom" && autoScroll()) {
				scrollToEnd({ behavior: "auto" });
			} else {
				commit();
				scheduleVisibility();
			}
		};

		respond();
		capturePrepend();
	};

	/** The viewport or the content changed size (a streamed row grew). */
	const handleResize = () => {
		if(vars.mode === "following-bottom" && autoScroll()) {
			scrollToEnd({ behavior: "auto" });

			return;
		}

		const spacerBefore = vars.spacerHeight;

		if(reanchor()) {
			if(autoScroll() && spacerBefore > 0 && vars.spacerHeight === 0) {
				scrollToEnd({ behavior: "auto" });
			}

			return;
		}

		scheduleCommit();
		scheduleVisibility();
	};

	const observeVisibility = () => {
		const viewport = els.viewport;

		if(!viewport || !vars.visibilityWanted) {
			return;
		}

		if(typeof IntersectionObserver === "undefined") {
			scheduleVisibility();

			return;
		}

		if(!vars.observer) {
			vars.observer = new IntersectionObserver((entries) => {
				entries.forEach((entry) => {
					const id = entry.target.getAttribute("data-message-id");

					if(id) {
						if(entry.isIntersecting) {
							visibleIds.add(id);
						} else {
							visibleIds.delete(id);
						}
					}
				});
				scheduleVisibility();
			}, {
				root: viewport,
				rootMargin: `${-(margin() + peek())}px 0px 0px 0px`,
				threshold: [0, 0.01, 0.5, 1]
			});
		}

		messages.forEach((node) => vars.observer.observe(node));
		scheduleVisibility();
	};

	const userScrollIntent = () => {
		if(vars.mode === "following-bottom" || vars.mode === "anchored-to-message" || vars.mode === "settling-jump") {
			vars.anchored = null;
			vars.mode = "free-scrolling";
		}
	};

	const syncAfterScroll = () => {
		commit();
		scheduleVisibility();
		capturePrepend();
	};

	/** Start measuring once the viewport is in the document (React's layout effects). */
	const mount = () => {
		if(vars.mounted || !els.viewport || !els.content) {
			return;
		}

		vars.mounted = true;
		vars.spacerGap = rowGapOf(els.content);

		const observers = [];

		if(typeof MutationObserver !== "undefined") {
			const mutations = new MutationObserver(() => handleContentChange());

			mutations.observe(els.content, { childList: true });
			observers.push(mutations);
		}

		if(typeof ResizeObserver !== "undefined") {
			let frame = 0;
			const resize = new ResizeObserver(() => {
				window.cancelAnimationFrame(frame);
				frame = window.requestAnimationFrame(handleResize);
			});

			resize.observe(els.viewport);
			resize.observe(els.content);
			observers.push(resize);
		}

		handleContentChange();

		if(!applyDefault() && vars.itemCount === 0) {
			clearPending();
		}

		if(autoScroll() && vars.mode === "following-bottom" && vars.itemCount > 0) {
			scrollToEnd({ behavior: "auto" });
		} else {
			commit();
		}

		observeVisibility();

		vars.teardown = () => observers.forEach((observer) => observer.disconnect());
	};

	let poll = 0;

	const tryMount = () => {
		poll = 0;

		if(vars.mounted || vars.disposed || !els.viewport || !els.content) {
			return;
		}

		if(!els.viewport.isConnected) {
			poll = window.requestAnimationFrame(tryMount);

			return;
		}

		mount();
	};

	// A microtask first: a tree attached in the same task as it was built (the
	// usual `mount(root, …)`) is measured before the first paint, as React's
	// layout effects measure it, while rows still have their intrinsic
	// (content-visibility) size. Otherwise poll per frame until connected.
	let queued = false;

	const scheduleMount = () => {
		if(queued || poll || vars.mounted) {
			return;
		}

		queued = true;
		queueMicrotask(() => {
			queued = false;

			if(els.viewport && els.content && els.viewport.isConnected) {
				tryMount();
			} else if(!poll && !vars.mounted) {
				poll = window.requestAnimationFrame(tryMount);
			}
		});
	};

	// defaultScrollPosition is re-applied whenever it changes (React re-runs its
	// layout effect on the new value); autoScroll turning on re-follows.
	effect(() => {
		const where = position();
		const follow = autoScroll();

		untracked(() => {
			if(where !== vars.position) {
				vars.position = where;
				vars.defaultApplied = false;
			}

			if(!vars.mounted) {
				return;
			}

			if(!applyDefault() && vars.itemCount === 0) {
				clearPending();
			}

			if(follow && vars.mode === "following-bottom" && vars.itemCount > 0) {
				scrollToEnd({ behavior: "auto" });
			} else {
				commit();
			}
		});
	});

	onDispose(() => {
		vars.disposed = true;
		window.cancelAnimationFrame(poll);
		Object.keys(frames).forEach((key) => window.cancelAnimationFrame(frames[key]));

		if(vars.autoscrollingTimer !== null) {
			window.clearTimeout(vars.autoscrollingTimer);
		}

		if(vars.observer) {
			vars.observer.disconnect();
		}

		if(vars.teardown) {
			vars.teardown();
		}
	});

	// Frozen: stored in qrp state (the parts' lookups) without being proxied.
	return Object.freeze({
		ui,

		setRoot: (node) => {
			els.root = node;
			applyAttributes({ start: ui.start, end: ui.end });
		},

		setViewport: (node, preserveScrollOnPrepend) => {
			els.viewport = node;
			vars.preserveScrollOnPrepend = preserveScrollOnPrepend;
			applyAttributes({ start: ui.start, end: ui.end });
			scheduleMount();
		},

		setContent: (node, spacer) => {
			els.content = node;
			els.spacer = spacer;
			scheduleMount();
		},

		/**
		 * Register (or, with `node` null, drop) the row for `messageId`.
		 *
		 * @param {string} messageId
		 * @param {Element|null} node
		 * @param {Element} [previous] the node being dropped
		 */
		registerMessage: (messageId, node, previous) => {
			if(node) {
				messages.set(messageId, node);

				if(vars.observer) {
					vars.observer.observe(node);
				}

				scheduleVisibility();

				if(vars.pendingScrollToMessage && vars.pendingScrollToMessage.messageId === messageId) {
					schedulePendingFlush();
				}

				return;
			}

			if(previous && messages.get(messageId) === previous) {
				messages.delete(messageId);
				visibleIds.delete(messageId);

				if(vars.observer) {
					vars.observer.unobserve(previous);
				}

				scheduleVisibility();
			}
		},

		wantVisibility: () => {
			if(!vars.visibilityWanted) {
				vars.visibilityWanted = true;

				if(vars.mounted) {
					observeVisibility();
				}
			}
		},

		userScrollIntent,
		syncAfterScroll,
		scrollToEnd,
		scrollToStart,
		scrollToMessage
	});
};

// --- provider lookup ------------------------------------------------------------

const ScrollerContext = createContext(null);

// The most recently created provider, for hooks called without a node. Created
// lazily so importing this module stays free of side effects.
let latestHolder = null;

const latest = () => {
	if(!latestHolder) {
		latestHolder = state({ scroller: null });
	}

	return latestHolder;
};

/** The scroller around `node` (reactive), else the latest provider's. */
const scrollerFor = (node) => {
	const target = typeof node === "function" ? node() : node;

	if(target) {
		return ScrollerContext.read(target);
	}

	return latest().scroller;
};

/** Untracked lookup for event handlers. */
const findScroller = (node) => {
	const target = typeof node === "function" ? node() : node;

	if(target) {
		return ScrollerContext.find(target).value;
	}

	return untracked(() => latest().scroller);
};

/**
 * `{ scrollToEnd(options?), scrollToMessage(messageId, options?),
 * scrollToStart(options?) }` for the provider around `node`. Options:
 * `{ align: "start" | "center" | "end" | "nearest", behavior, scrollMargin }`.
 * Each returns false when no scroller is found.
 *
 * @param {Element|Function} [node] an element inside the provider (or a thunk returning one)
 * @returns {object}
 */
export const useMessageScroller = (node) => {
	const call = (method) => (...args) => {
		const scroller = findScroller(node);

		return scroller ? scroller[method](...args) : false;
	};

	return {
		scrollToEnd: call("scrollToEnd"),
		scrollToMessage: call("scrollToMessage"),
		scrollToStart: call("scrollToStart")
	};
};

/**
 * Reactive `{ start, end }`: whether there is more to scroll above / below.
 *
 * @param {Element|Function} [node]
 * @returns {{ start: boolean, end: boolean }}
 */
export const useMessageScrollerScrollable = (node) => ({
	get start() {
		const scroller = scrollerFor(node);

		return scroller ? scroller.ui.start : false;
	},
	get end() {
		const scroller = scrollerFor(node);

		return scroller ? scroller.ui.end : false;
	}
});

/**
 * Reactive `{ currentAnchorId, visibleMessageIds }`. Visibility tracking
 * starts on the first read, so a transcript nobody asks about pays nothing.
 *
 * @param {Element|Function} [node]
 * @returns {{ currentAnchorId: string|null, visibleMessageIds: string[] }}
 */
export const useMessageScrollerVisibility = (node) => {
	const scroller = () => {
		const found = scrollerFor(node);

		if(found) {
			found.wantVisibility();
		}

		return found;
	};

	return {
		get currentAnchorId() {
			const found = scroller();

			return found ? found.ui.currentAnchorId : null;
		},
		get visibleMessageIds() {
			const found = scroller();

			return found ? found.ui.visibleMessageIds : [];
		}
	};
};

/** Bind `node` to the scroller around it once one is provided. */
const withScroller = (node, attach) => {
	let bound = null;

	ScrollerContext.watch(node, (scroller) => {
		if(scroller && scroller !== bound) {
			bound = scroller;
			untracked(() => attach(scroller));
		}
	});

	return node;
};

// --- parts ----------------------------------------------------------------------

/**
 * Owns the scroll engine; renders no element of its own. Its top-level
 * children (and everything inside them) share one scroller.
 *
 * @param {object} [props]
 * @param {boolean|Function} [props.autoScroll] follow new output at the live edge
 * @param {("end"|"start"|"last-anchor")|Function} [props.defaultScrollPosition] where the thread opens
 * @param {number|Function} [props.scrollEdgeThreshold] px from an edge that still counts as at it (8)
 * @param {number|Function} [props.scrollPreviousItemPeek] px of the previous turn kept above an anchored turn (64)
 * @param {number|Function} [props.scrollMargin] px kept above a jumped-to row (0)
 */
export const MessageScrollerProvider = (...args) => {
	const { props, children } = parseArgs(args);
	const scroller = createScroller(props);
	const fragment = fragmentOf(children);

	[...fragment.childNodes].filter((node) => node.nodeType === 1).forEach((node) => ScrollerContext.provide(node, scroller));
	latest().scroller = scroller;

	return fragment;
};

/** The positioning frame around the viewport and the jump button. */
export const MessageScroller = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const scroller = state({ value: null });
	const node = el("div", Object.assign({ "data-slot": "message-scroller" }, rest, {
		class: cn("group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden", own.class),
		"data-pending-scroll": () => (scroller.value && scroller.value.ui.pending ? true : null)
	}), ...children);

	return withScroller(node, (found) => {
		scroller.value = found;
		found.setRoot(node);
	});
};

/**
 * The scrolling region: `role="region"`, focusable, labelled "Messages" unless
 * `aria-label` says otherwise. Wheel, touch and scroll keys release following.
 *
 * @param {object} [props]
 * @param {boolean} [props.preserveScrollOnPrepend] keep the reader's row in place when history is prepended (true)
 */
export const MessageScrollerViewport = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "preserveScrollOnPrepend", "onkeydown", "onscroll", "onwheel", "ontouchmove"]);
	const scroller = state({ value: null });
	const current = () => untracked(() => scroller.value);
	const intent = (handler) => (event) => {
		if(current()) {
			current().userScrollIntent();
		}

		if(handler) {
			handler(event);
		}
	};
	const node = el("div", Object.assign({
		role: "region",
		"aria-label": "Messages",
		tabindex: "0"
	}, rest, {
		"data-slot": rest["data-slot"] || "message-scroller-viewport",
		class: cn("size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible", own.class),
		"data-pending-scroll": () => (scroller.value && scroller.value.ui.pending ? true : null),
		onkeydown: (event) => {
			if(SCROLL_KEYS.includes(event.key) && current()) {
				current().userScrollIntent();
			}

			if(own.onkeydown) {
				own.onkeydown(event);
			}
		},
		onscroll: (event) => {
			if(current()) {
				current().syncAfterScroll();
			}

			if(own.onscroll) {
				own.onscroll(event);
			}
		},
		onwheel: intent(own.onwheel),
		ontouchmove: intent(own.ontouchmove)
	}), ...children);

	return withScroller(node, (found) => {
		scroller.value = found;
		found.setViewport(node, own.preserveScrollOnPrepend !== false);
	});
};

/**
 * The transcript column: `role="log"`, `aria-relevant="additions"`. Rows are
 * MessageScrollerItems; a trailing spacer (styled by `spacerClassName`) lets a
 * short last turn scroll to the top.
 */
export const MessageScrollerContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "spacerClassName"]);
	const spacer = el("div", {
		"aria-hidden": "true",
		"data-message-scroller-spacer": "",
		hidden: true,
		class: own.spacerClassName
	});
	const node = el("div", Object.assign({
		role: "log",
		"aria-relevant": "additions"
	}, rest, {
		"data-slot": "message-scroller-content",
		class: cn("flex h-max min-h-full flex-col gap-8", own.class)
	}), ...children, spacer);

	return withScroller(node, (found) => found.setContent(node, spacer));
};

/**
 * One row of the transcript. `messageId` makes it addressable by
 * scrollToMessage and visibility tracking; `scrollAnchor` marks the row that
 * starts an exchange (the question, not the answer).
 *
 * @param {object} [props]
 * @param {string} [props.messageId]
 * @param {boolean} [props.scrollAnchor]
 */
export const MessageScrollerItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "messageId", "scrollAnchor"]);
	const node = el("div", Object.assign({}, own.messageId ? { "data-message-id": own.messageId } : {}, {
		"data-scroll-anchor": own.scrollAnchor ? "true" : "false"
	}, rest, {
		"data-slot": "message-scroller-item",
		class: cn("min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]", own.class)
	}), ...children);

	if(!own.messageId) {
		return node;
	}

	let registered = null;

	onDispose(() => {
		if(registered) {
			registered.registerMessage(own.messageId, null, node);
		}
	});

	return withScroller(node, (found) => {
		registered = found;
		found.registerMessage(own.messageId, node);
	});
};

/**
 * Jump to the end (or, with `direction: "start"`, the start) of the
 * transcript. Shown only while there is somewhere to go; a stock Button with
 * `variant` ("secondary") and `size` ("icon-sm").
 *
 * @param {object} [props]
 * @param {("end"|"start")} [props.direction]
 * @param {string} [props.behavior] scroll behavior of the jump ("smooth")
 * @param {string} [props.variant]
 * @param {string} [props.size]
 */
export const MessageScrollerButton = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "direction", "behavior", "variant", "size", "onclick", "tabindex"]);
	const direction = own.direction || "end";
	const variant = own.variant || "secondary";
	const size = own.size || "icon-sm";
	const scroller = state({ value: null });
	const active = () => {
		const found = scroller.value;

		if(!found) {
			return false;
		}

		return direction === "start" ? found.ui.start : found.ui.end;
	};
	const kids = children.length
		? children
		: [ArrowDownIcon(), el("span", { class: "sr-only" }, direction === "end" ? "Scroll to end" : "Scroll to start")];
	const node = Button(Object.assign({ type: "button" }, rest, {
		"data-slot": "message-scroller-button",
		"data-direction": direction,
		"data-variant": variant,
		"data-size": size,
		"data-active": () => (active() ? "true" : "false"),
		variant,
		size,
		class: cn("absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180", own.class),
		onclick: (event) => {
			const found = scroller.value;

			if(!found || !active()) {
				return;
			}

			if(own.onclick) {
				own.onclick(event);
			}

			if(event.defaultPrevented) {
				return;
			}

			event.currentTarget.blur();

			const behavior = own.behavior || "smooth";

			if(direction === "start") {
				found.scrollToStart({ behavior });
			} else {
				found.scrollToEnd({ behavior });
			}
		}
	}), ...kids);

	// Inactive: out of the tab order and inert, as the primitive renders it.
	effect(() => {
		const on = active();

		node.toggleAttribute("inert", !on);

		if(on) {
			if(own.tabindex === undefined) {
				node.removeAttribute("tabindex");
			} else {
				node.setAttribute("tabindex", String(own.tabindex));
			}
		} else {
			node.setAttribute("tabindex", "-1");
		}
	});

	return withScroller(node, (found) => {
		scroller.value = found;
	});
};
