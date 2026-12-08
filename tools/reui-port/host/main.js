// Mounts one ported example, picked by `?example=c-rating-3`, in the same
// frame the React reference uses, so the two DOMs line up for comparison.
// Without `?example` it is the gallery of every port (see gallery.js).
import { el, mount, scoped } from "@nemanjan00/qrp";
import { Toaster } from "@nemanjan00/qrp-shadcdn";
import { gallery } from "./gallery.js";

const modules = import.meta.glob("../ported/examples/*.js");
// A look (REUI_STYLE when the harness starts the host, or `?style=nova` by
// hand): qrp-shadcdn's styles/<look>.js plus host/looks/<look>.css, applied
// before anything renders. Without one, qrp-shadcdn's default new-york.
// eslint-disable-next-line no-undef
const lookName = new URLSearchParams(location.search).get("style") || __REUI_STYLE__;
const lookModules = import.meta.glob("../../../styles/*.js");
const lookStyles = import.meta.glob("./looks/*.css");
const styled = lookName && lookStyles[`./looks/${lookName}.css`]
	? Promise.all([lookModules[`../../../styles/${lookName}.js`](), lookStyles[`./looks/${lookName}.css`]()])
	: import("./host.css");

const exampleName = new URLSearchParams(location.search).get("example") || "";
const loader = modules[`../ported/examples/${exampleName}.js`];
const root = document.getElementById("root");

if (loader) {
	styled
		.then(() => loader())
		.then((mod) => {
			mount(root, () => el("div", { id: "example-root", class: "flex min-h-svh items-center justify-center p-10" }, mod.default()));
			// The app-level Toaster ReUI's examples assume (the reference mounts
			// shadcn's stock one the same way, straight into <body>), so toast()
			// shows up under /portals. An empty one is dropped by the diff.
			document.body.appendChild(scoped(() => Toaster()).value);
			return document.fonts.ready;
		})
		.then(() => {
			document.body.dataset.ready = "true";
		});
} else {
	const names = Object.keys(modules).map((key) => key.replace(/^.*\/|\.js$/g, ""));
	const referenceOrigin = new URLSearchParams(location.search).get("ref");
	mount(root, () => gallery(names, referenceOrigin));
}
