// Mounts one ported example, picked by `?example=c-rating-3`, in the same
// frame the React reference uses, so the two DOMs line up for comparison.
import { el, mount } from "@nemanjan00/qrp";
import "./host.css";

const modules = import.meta.glob("../ported/examples/*.js");

const exampleName = new URLSearchParams(location.search).get("example") || "";
const loader = modules[`../ported/examples/${exampleName}.js`];
const root = document.getElementById("root");

if (loader) {
	loader()
		.then((mod) => {
			mount(root, () => el("div", { id: "example-root", class: "flex min-h-svh items-center justify-center p-10" }, mod.default()));
			return document.fonts.ready;
		})
		.then(() => {
			document.body.dataset.ready = "true";
		});
} else {
	const names = Object.keys(modules).map((key) => key.replace(/^.*\/|\.js$/g, ""));
	root.append(el("pre", { id: "example-list" }, JSON.stringify(names)));
}
