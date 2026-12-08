// Source views: a registry item's files (fetched from /r/<style>/<name>.json,
// so the code is the one the selected look installs) or an inline source,
// shown with file tabs, highlighting and a copy button.
import { highlight } from "../highlight/index.js";
import prefs from "../prefs/index.js";

const cache = new Map();

/**
 * The files of a registry item in a look.
 * @param {string} name
 * @param {string} look
 * @returns {Promise<{target: string, content: string}[]>}
 */
export const loadFiles = (name, look) => {
	const key = `${prefs.styleOf(look)}/${name}`;
	if(!cache.has(key)) {
		cache.set(key, fetch(`/r/${key}.json`)
			.then((response) => {
				if(!response.ok) {
					throw new Error(`/r/${key}.json: ${response.status}`);
				}
				return response.json();
			})
			.then((item) => item.files.map((file) => ({ target: file.target || file.path, content: file.content }))
				.sort((a, b) => Number(/index\.js$|registry:block/.test(b.target)) - Number(/index\.js$|registry:block/.test(a.target))))
			.catch((error) => {
				cache.delete(key);
				throw error;
			}));
	}
	return cache.get(key);
};

const languageOf = (path) => {
	const extension = (path.match(/\.(\w+)$/) || [])[1] || "js";
	return extension === "mjs" ? "js" : extension;
};

const copyIcon = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"size-3.5\" aria-hidden=\"true\"><rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/></svg>";

/**
 * Draws files into `target`: one tab per file, the first one shown.
 * @param {Element} target
 * @param {{target: string, content: string}[]} files
 */
export const renderFiles = (target, files) => {
	const shell = document.createElement("div");
	shell.className = "code-view";
	const bar = document.createElement("div");
	bar.className = "code-view-bar";
	const tabs = document.createElement("div");
	tabs.className = "code-view-tabs";
	tabs.setAttribute("role", "tablist");
	const copy = document.createElement("button");
	copy.type = "button";
	copy.className = "code-view-copy";
	copy.setAttribute("aria-label", "Copy code");
	copy.title = "Copy code";
	copy.innerHTML = copyIcon;
	const pre = document.createElement("pre");
	const code = document.createElement("code");
	pre.appendChild(code);

	let current = 0;
	const show = (index) => {
		current = index;
		code.innerHTML = highlight(files[index].content, languageOf(files[index].target));
		Array.from(tabs.children).forEach((tab, position) => tab.setAttribute("aria-selected", String(position === index)));
	};

	files.forEach((file, index) => {
		const tab = document.createElement("button");
		tab.type = "button";
		tab.setAttribute("role", "tab");
		tab.className = "code-view-tab";
		tab.textContent = file.target;
		tab.title = file.target;
		tab.addEventListener("click", () => show(index));
		tabs.appendChild(tab);
	});
	copy.addEventListener("click", () => {
		copyText(files[current].content, copy);
	});

	bar.append(tabs, copy);
	shell.append(bar, pre);
	target.replaceChildren(shell);
	show(0);
};

const CHECK = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"size-3.5\" aria-hidden=\"true\"><path d=\"M20 6 9 17l-5-5\"/></svg>";

/**
 * Copies text and briefly shows a check mark on the button.
 * @param {string} text
 * @param {Element} [button]
 */
export const copyText = (text, button) => {
	const done = () => {
		if(!button || button.dataset.copying) {
			return;
		}
		const before = button.innerHTML;
		const svg = button.querySelector("svg");
		button.dataset.copying = "true";
		if(svg) {
			svg.outerHTML = CHECK;
		} else {
			button.textContent = "Copied";
		}
		setTimeout(() => {
			button.innerHTML = before;
			delete button.dataset.copying;
		}, 1500);
	};
	if(navigator.clipboard && navigator.clipboard.writeText) {
		return navigator.clipboard.writeText(text).then(done, () => {});
	}
	return Promise.resolve();
};

/**
 * Fills a code target with a registry item's files, or a message on failure.
 * @param {Element} target
 * @param {string} name registry item
 * @param {string} look
 */
export const showItem = (target, name, look) => {
	target.textContent = "Loading…";
	return loadFiles(name, look)
		.then((files) => renderFiles(target, files))
		.catch((error) => {
			target.textContent = `Could not load the source (${error.message}).`;
		});
};

export default { loadFiles, renderFiles, showItem, copyText };
