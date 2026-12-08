import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Vite keys its pre-bundled deps on this folder's lockfile, which does not
// change when the repository's qrp does: a qrp upgrade kept serving the old
// core from the cache. The cache folder carries the installed qrp's version.
const QRP_VERSION = (() => {
	try {
		return JSON.parse(readFileSync(new URL("../../../node_modules/@nemanjan00/qrp/package.json", import.meta.url), "utf8")).version;
	} catch {
		return "unknown";
	}
})();

// The host imports qrp-shadcdn from source, so a port is tested the moment it is written.
export default defineConfig({
	plugins: [tailwindcss()],
	cacheDir: fileURLToPath(new URL(`../node_modules/.vite-qrp-${QRP_VERSION}`, import.meta.url)),
	// The look the ports render in (REUI_STYLE, see src/look); "" is new-york.
	define: {
		__REUI_STYLE__: JSON.stringify(process.env.REUI_STYLE || "")
	},
	resolve: {
		alias: [
			{ find: /^@nemanjan00\/qrp-shadcdn\/reui$/, replacement: fileURLToPath(new URL("../../../reui/index.js", import.meta.url)) },
			// A primitive's own entry (`/reui/rating`): reui/<name>.js.
			{ find: /^@nemanjan00\/qrp-shadcdn\/reui\/([a-z0-9-]+)$/, replacement: `${fileURLToPath(new URL("../../../reui/", import.meta.url))}$1.js` },
			{ find: /^@nemanjan00\/qrp-shadcdn$/, replacement: fileURLToPath(new URL("../../../index.js", import.meta.url)) }
		],
		dedupe: ["@nemanjan00/qrp"]
	},
	server: {
		fs: { allow: [fileURLToPath(new URL("../../..", import.meta.url))] }
	}
});
