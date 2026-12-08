// The docs site's browser code. Pages are static HTML; this wires up the
// parts that move: theme and look switchers, preview frames (look, theme,
// height), Preview/Code tabs, copy buttons, install command tabs, filters,
// the search dialog, the "View code" sheet and the table of contents.
import { el, state, scoped, effect } from "@nemanjan00/qrp";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, switchTheme } from "@nemanjan00/qrp-shadcdn";
import prefs from "../prefs/index.js";
import code from "../code/index.js";
import { createSearch } from "../search/index.js";

const HEIGHT_MESSAGE = "qrp-preview:height";
const THEME_MESSAGE = "qrp-preview:theme";

const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const current = { look: prefs.look() };

// --- preview frames ------------------------------------------------------------------

/** The src of a preview frame in the current look and theme. */
const frameSrc = (iframe) => {
	const extra = [
		current.look !== "new-york" ? `look=${current.look}` : "",
		prefs.isDark() ? "theme=dark" : ""
	].filter(Boolean).join("&");
	return extra ? `${iframe.dataset.src}&${extra}` : iframe.dataset.src;
};

const setFrameSrc = (iframe) => {
	const src = frameSrc(iframe);
	if(iframe.getAttribute("src") !== src) {
		iframe.setAttribute("src", src);
	}
};

// Preview frames load lazily: a frame gets its src when it nears the
// viewport, so pages with many thumbnails (e.g. /blocks/) stay light.
// Look/theme changes only refresh frames that already loaded; unloaded
// frames pick up the current look when they come into view.
const frameObserver = "IntersectionObserver" in window
	? new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if(entry.isIntersecting) {
				setFrameSrc(entry.target);
				frameObserver.unobserve(entry.target);
			}
		});
	}, { rootMargin: "200px" })
	: null;

const loadFrames = () => $$("iframe[data-src]").forEach((iframe) => {
	if(iframe.hasAttribute("src") || !frameObserver) {
		setFrameSrc(iframe);
	} else {
		frameObserver.observe(iframe);
	}
});

const updateOpenLinks = () => $$("[data-open-preview]").forEach((link) => {
	const preview = link.closest("[data-preview]");
	const iframe = preview && preview.querySelector("iframe[data-src]");
	if(iframe) {
		link.setAttribute("href", frameSrc(iframe));
	}
});

window.addEventListener("message", (event) => {
	if(!event.data || event.data.type !== HEIGHT_MESSAGE) {
		return;
	}
	const iframe = $$("iframe[data-src]").find((frame) => frame.contentWindow === event.source);
	if(!iframe || iframe.hasAttribute("data-fixed") || iframe.hasAttribute("data-thumb")) {
		return;
	}
	const min = Number(iframe.dataset.min) || 0;
	iframe.style.height = `${Math.max(min, Number(event.data.height) || 0)}px`;
});

// Same-origin frames are switched directly too, so they change in the same
// frame as the page and land inside the theme reveal; the message covers the rest.
const broadcastTheme = () => $$("iframe").forEach((iframe) => {
	const frameDoc = iframe.contentDocument;
	if(frameDoc && frameDoc.documentElement) {
		frameDoc.documentElement.classList.toggle("dark", prefs.isDark());
	}
	if(iframe.contentWindow) {
		iframe.contentWindow.postMessage({ type: THEME_MESSAGE, dark: prefs.isDark() }, "*");
	}
});

// --- previews: tabs, code, viewports ---------------------------------------------------

const showTab = (preview, tab) => {
	$$("[data-tab]", preview).forEach((button) => button.setAttribute("aria-selected", String(button.dataset.tab === tab)));
	$$("[data-pane]", preview).forEach((pane) => {
		pane.hidden = pane.dataset.pane !== tab;
	});
	if(tab === "code") {
		loadCode(preview);
	}
};

const loadCode = (preview) => {
	const target = preview.querySelector("[data-code-target]");
	if(!target || target.dataset.look === current.look) {
		return;
	}
	target.dataset.look = current.look;
	const inline = preview.querySelector("script[data-inline-source]");
	if(inline) {
		code.renderFiles(target, [{ target: inline.dataset.file, content: inline.textContent.replace(/<\\\/script/gi, "</script") }]);
		return;
	}
	code.showItem(target, preview.dataset.codeItem, current.look);
};

document.addEventListener("click", (event) => {
	const tab = event.target.closest("[data-preview] [data-tab]");
	if(tab) {
		showTab(tab.closest("[data-preview]"), tab.dataset.tab);
		return;
	}
	const viewport = event.target.closest("[data-viewport]");
	if(viewport) {
		const preview = viewport.closest("[data-preview]");
		$$("[data-viewport]", preview).forEach((button) => button.setAttribute("aria-pressed", String(button === viewport)));
		preview.querySelector("[data-viewport-box]").style.maxWidth = viewport.dataset.viewport;
	}
});

// --- copying -------------------------------------------------------------------------------

document.addEventListener("click", (event) => {
	const text = event.target.closest("[data-copy-text]");
	if(text) {
		code.copyText(text.dataset.copyText, text);
		return;
	}
	const block = event.target.closest("[data-copy]");
	if(block) {
		const figure = block.closest("[data-code]");
		code.copyText(figure.querySelector("pre").textContent, block);
		return;
	}
	const command = event.target.closest("[data-pm-copy]");
	if(command) {
		code.copyText(command.closest("[data-pm]").querySelector("[data-pm-command]").textContent, command);
		return;
	}
	const markdown = event.target.closest("[data-copy-markdown]");
	if(markdown) {
		fetch(markdown.dataset.copyMarkdown).then((response) => response.text()).then((body) => code.copyText(body, markdown));
	}
});

// --- package manager tabs ---------------------------------------------------------------------

const showPm = (pm) => $$("[data-pm]").forEach((block) => {
	$$("[data-pm-tab]", block).forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.pmTab === pm)));
	const target = block.querySelector("[data-pm-command]");
	const command = target.getAttribute(`data-cmd-${pm}`);
	if(command) {
		target.textContent = command;
	}
});

document.addEventListener("click", (event) => {
	const tab = event.target.closest("[data-pm-tab]");
	if(tab) {
		prefs.setPm(tab.dataset.pmTab);
		showPm(tab.dataset.pmTab);
	}
});

// --- look and theme ------------------------------------------------------------------------------

const setLook = (look) => {
	current.look = look;
	prefs.setLook(look);
	$$("[data-look-select]").forEach((select) => {
		select.value = look;
	});
	loadFrames();
	updateOpenLinks();
	$$("[data-preview]").forEach((preview) => {
		const pane = preview.querySelector("[data-pane=\"code\"]");
		if(pane && !pane.hidden) {
			loadCode(preview);
		}
	});
	sheetUi.look = look;
};

document.addEventListener("change", (event) => {
	if(event.target.matches("[data-look-select]")) {
		setLook(event.target.value);
	}
});

document.addEventListener("click", (event) => {
	const toggle = event.target.closest("[data-theme-toggle]");
	if(toggle) {
		const dark = !prefs.isDark();
		switchTheme(() => {
			prefs.setDark(dark);
			broadcastTheme();
			updateOpenLinks();
		}, { origin: toggle });
	}
});

// --- filters ----------------------------------------------------------------------------------------

document.addEventListener("input", (event) => {
	if(event.target.matches("[data-filter]")) {
		const query = event.target.value.trim().toLowerCase();
		const scope = event.target.closest("aside, [data-mobile-nav]") || document;
		$$("[data-filter-item]", scope).forEach((item) => {
			item.hidden = Boolean(query) && !item.dataset.filterItem.includes(query);
		});
		return;
	}
	if(event.target.matches("[data-grid-search]")) {
		const words = event.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
		$$("[data-card]").forEach((card) => {
			card.hidden = words.length > 0 && !words.every((word) => card.dataset.keywords.includes(word));
		});
		$$("[data-card-grid]").forEach((grid) => {
			const empty = grid.querySelectorAll("[data-card]:not([hidden])").length === 0;
			const message = grid.nextElementSibling && grid.nextElementSibling.matches("[data-empty]") ? grid.nextElementSibling : null;
			if(empty && !message) {
				grid.insertAdjacentHTML("afterend", "<p data-empty class=\"py-10 text-center text-sm text-muted-foreground\">Nothing matches.</p>");
			} else if(!empty && message) {
				message.remove();
			}
		});
	}
});

// --- mobile nav ---------------------------------------------------------------------------------------

document.addEventListener("click", (event) => {
	const toggle = event.target.closest("[data-mobile-toggle]");
	if(toggle) {
		const nav = document.querySelector("[data-mobile-nav]");
		const slot = nav.querySelector("[data-mobile-sidebar]");
		const aside = document.querySelector("aside[aria-label=\"Section\"]");
		if(slot && aside && !slot.children.length) {
			slot.innerHTML = aside.innerHTML;
		}
		const open = nav.classList.toggle("hidden") === false;
		toggle.setAttribute("aria-expanded", String(open));
	}
});

// --- "View code" sheet ------------------------------------------------------------------------------------

const sheetUi = state({ open: false, name: "", title: "", look: current.look });
const sheetCode = el("div", { class: "min-h-0 flex-1 overflow-hidden text-sm text-muted-foreground" });
const sheetCommand = el("code", { class: "min-w-0 flex-1 truncate font-mono text-xs" }, () => `npx shadcn@latest add @qrp/${sheetUi.name}`);

effect(() => {
	if(sheetUi.open && sheetUi.name) {
		code.showItem(sheetCode, sheetUi.name, sheetUi.look);
	}
});

const sheet = scoped(() => Sheet({ open: [sheetUi, "open"] },
	SheetContent({ side: "right", class: "w-full gap-0 sm:max-w-2xl" },
		SheetHeader({ class: "border-b" },
			SheetTitle(() => sheetUi.title || sheetUi.name),
			SheetDescription({ class: "font-mono text-xs" }, () => `@qrp/${sheetUi.name}`)),
		el("div", { class: "flex items-center gap-2 border-b px-4 py-2" },
			sheetCommand,
			el("button", {
				type: "button",
				class: "inline-flex h-7 items-center rounded-md border px-2 text-xs hover:bg-accent",
				onclick: (event) => code.copyText(sheetCommand.textContent, event.currentTarget)
			}, "Copy")),
		el("div", { class: "flex min-h-0 flex-1 flex-col p-4" }, sheetCode))));
document.body.appendChild(sheet.value);

document.addEventListener("click", (event) => {
	const trigger = event.target.closest("[data-view-code]");
	if(trigger) {
		sheetUi.name = trigger.dataset.viewCode;
		sheetUi.title = trigger.dataset.viewTitle || "";
		sheetUi.look = current.look;
		sheetUi.open = true;
	}
});

// --- search -------------------------------------------------------------------------------------------------

const search = createSearch();

document.addEventListener("click", (event) => {
	if(event.target.closest("[data-search-open]")) {
		search.open();
	}
});

document.addEventListener("keydown", (event) => {
	const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
	if((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
		event.preventDefault();
		search.open();
	}
});

// --- table of contents ------------------------------------------------------------------------------------

const tocLinks = $$("[data-toc] a");
if(tocLinks.length && "IntersectionObserver" in window) {
	const byId = new Map(tocLinks.map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
	const observer = new IntersectionObserver((entries) => {
		const visible = entries.filter((entry) => entry.isIntersecting);
		if(visible.length) {
			tocLinks.forEach((link) => link.removeAttribute("data-active"));
			const link = byId.get(visible[0].target.id);
			if(link) {
				link.setAttribute("data-active", "true");
			}
		}
	}, { rootMargin: "0px 0px -70% 0px" });
	byId.forEach((link, id) => {
		const heading = document.getElementById(id);
		if(heading) {
			observer.observe(heading);
		}
	});
}

// --- start ----------------------------------------------------------------------------------------------------

$$("[data-look-select]").forEach((select) => {
	select.value = current.look;
});
showPm(prefs.pm());
loadFrames();
updateOpenLinks();
