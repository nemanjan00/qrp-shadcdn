// Mounts one ported block, picked by `?example=login-01`, in the same frame
// the React reference uses (frames.json), so the two DOMs line up for
// comparison. Without `?example` it is the gallery of every port.
import { el, mount, scoped } from "@nemanjan00/qrp";
import { Toaster } from "@nemanjan00/qrp-shadcdn";
import frames from "../frames.json";
import { gallery } from "./gallery.js";
import "./host.css";

const modules = import.meta.glob(["../ported/blocks/*.js", "../ported/blocks/*/index.js"]);
// qrp-shadcdn's own blocks (repo-root blocks/), rendered by `?block=<name>`
// (and `&theme=dark`) for bin/check-originals.js and the gallery.
const originals = import.meta.glob("../../../blocks/*.js");

const nameOf = (key) => key.replace(/^\.\.\/ported\/blocks\//, "").replace(/(\/index)?\.js$/, "");
const loaders = Object.fromEntries(Object.entries(modules).map(([key, loader]) => [nameOf(key), loader]));

const params = new URLSearchParams(location.search);
const exampleName = params.get("example") || "";
const loader = loaders[exampleName];
const blockName = params.get("block") || "";
const originalLoader = originals[`../../../blocks/${blockName}.js`];
const root = document.getElementById("root");

// A page renders bare; a chart or calendar is framed like the reference frames it.
const framed = (node) => {
	const frame = frames.find((entry) => new RegExp(entry.match).test(exampleName));
	if (!frame) {
		return el("div", { id: "example-root" }, node);
	}
	return el("div", { id: "example-root", class: frame.outer }, frame.inner ? el("div", { class: frame.inner }, node) : node);
};

if (loader) {
	loader()
		.then((mod) => {
			mount(root, () => framed(mod.default()));
			// The app-level Toaster the blocks assume (the reference mounts
			// shadcn's stock one the same way, straight into <body>).
			document.body.appendChild(scoped(() => Toaster()).value);
			return document.fonts.ready;
		})
		.then(() => {
			document.body.dataset.ready = "true";
		});
} else if (originalLoader) {
	document.documentElement.classList.toggle("dark", params.get("theme") === "dark");
	originalLoader()
		.then((mod) => {
			mount(root, () => el("div", { id: "example-root", class: "min-h-svh bg-background text-foreground" }, mod.default()));
			document.body.appendChild(scoped(() => Toaster()).value);
			return document.fonts.ready;
		})
		.then(() => {
			document.body.dataset.ready = "true";
		});
} else {
	const referenceOrigin = new URLSearchParams(location.search).get("ref");
	mount(root, () => gallery(Object.keys(loaders).sort(), referenceOrigin));
}
