import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Inside the qrp-shadcdn repository (templates/<name>/) the template runs on
// the repo's own source and blocks/. A downloaded copy has its blocks
// vendored in src/blocks/ and uses the published npm package.
const REPO_MARKERS = ["../../index.js", "../../blocks/lib/lucide.js"];
const IN_REPO = REPO_MARKERS.every((path) => existsSync(new URL(path, import.meta.url)));
const at = (path) => fileURLToPath(new URL(path, import.meta.url));

const REPO_ALIASES = [
	{ find: /^@blocks\//, replacement: at("../../blocks/") },
	{ find: /^@nemanjan00\/qrp-shadcdn\/reui$/, replacement: at("../../reui/index.js") },
	{ find: /^@nemanjan00\/qrp-shadcdn\/reui\/([a-z0-9-]+)$/, replacement: `${at("../../reui/")}$1.js` },
	{ find: /^@nemanjan00\/qrp-shadcdn\/theme\.css$/, replacement: at("../../styles/theme.css") },
	{ find: /^@nemanjan00\/qrp-shadcdn$/, replacement: at("../../index.js") }
];
const LOCAL_ALIASES = [{ find: /^@blocks\//, replacement: at("./src/blocks/") }];

export default defineConfig({
	plugins: [tailwindcss()],
	resolve: {
		alias: IN_REPO ? REPO_ALIASES : LOCAL_ALIASES,
		// One reactive core: the repo's source must use the template's qrp.
		dedupe: ["@nemanjan00/qrp", "lucide", "@tanstack/table-core", "@tanstack/virtual-core", "date-fns"]
	},
	server: {
		fs: { allow: [IN_REPO ? at("../../") : at("./")] }
	}
});
