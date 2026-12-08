// The preview frame (/preview/?name=<item>&look=<look>&h=<px>&theme=dark):
// applies the look, loads one example, block or demo, mounts it, and tells
// the docs page how tall it is. The build generates the item table (every
// example, block and demo as a lazy chunk) and calls start() with it.
import { el, mount, scoped } from "@nemanjan00/qrp";
import { Toaster } from "@nemanjan00/qrp-shadcdn";

const HEIGHT_MESSAGE = "qrp-preview:height";
const THEME_MESSAGE = "qrp-preview:theme";

const params = new URLSearchParams(location.search);

const report = (root) => {
	if(window.parent === window) {
		return;
	}
	let last = 0;
	const send = () => {
		const height = Math.ceil(root.getBoundingClientRect().height);
		if(height !== last) {
			last = height;
			window.parent.postMessage({ type: HEIGHT_MESSAGE, height }, "*");
		}
	};
	new ResizeObserver(send).observe(root);
	send();
};

const listenForTheme = () => window.addEventListener("message", (event) => {
	if(event.data && event.data.type === THEME_MESSAGE) {
		document.documentElement.classList.toggle("dark", Boolean(event.data.dark));
	}
});

/**
 * The element an item renders into, framed the way the item's kind expects.
 * @param {object} entry the item table entry
 * @param {Node} node what the item rendered
 * @param {number} min minimum height in px (0 in a tab of its own)
 */
const frame = (entry, node, min) => {
	const style = min ? `min-height:${min}px` : null;
	if(entry.kind === "block" && entry.frame) {
		return el("div", { id: "example-root", class: entry.frame.outer, style }, entry.frame.inner ? el("div", { class: entry.frame.inner }, node) : node);
	}
	if(entry.kind === "block") {
		return el("div", { id: "example-root", class: "min-h-svh bg-background text-foreground", style }, node);
	}
	return el("div", { id: "example-root", class: min ? "flex w-full items-center justify-center p-6 sm:p-10" : "flex min-h-svh w-full items-center justify-center p-6 sm:p-10", style }, node);
};

const fail = (root, message) => {
	root.replaceChildren(el("pre", { class: "m-6 rounded-md border border-destructive/40 bg-destructive/5 p-4 font-mono text-xs whitespace-pre-wrap text-destructive" }, message));
	document.body.dataset.ready = "error";
};

/**
 * Renders the item the URL names.
 * @param {object} table
 * @param {Object<string, Function>} table.looks look name → import of styles/<look>.js
 * @param {Object<string, object>} table.items name → { kind, frame?, load: () => Promise<Function> }
 */
export const start = (table) => {
	const name = params.get("name") || "";
	const look = params.get("look") || "new-york";
	const min = Math.max(0, Number(params.get("h")) || 0);
	const root = document.getElementById("root");
	const entry = table.items[name];

	document.documentElement.classList.toggle("dark", params.get("theme") === "dark");
	listenForTheme();

	if(!entry) {
		fail(root, `No preview named "${name}".`);
		return;
	}

	const lookReady = table.looks[look] ? table.looks[look]() : Promise.resolve();

	lookReady
		.then(() => entry.load())
		.then((build) => {
			mount(root, () => frame(entry, build(), min));
			document.body.appendChild(scoped(() => Toaster()).value);
			report(root);
			return document.fonts ? document.fonts.ready : null;
		})
		.then(() => {
			document.body.dataset.ready = "true";
		})
		.catch((error) => {
			console.error(error);
			fail(root, String(error && error.stack ? error.stack : error));
		});
};

export default { start };
