import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Vite keys its pre-bundled deps on this folder's lockfile, which does not
// change when the repository's qrp does: the cache folder carries the
// installed qrp's version, so a qrp upgrade is never served from a stale cache.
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
	resolve: {
		alias: [
			{ find: /^@nemanjan00\/qrp-shadcdn\/reui$/, replacement: fileURLToPath(new URL("../../../reui/index.js", import.meta.url)) },
			{ find: /^@nemanjan00\/qrp-shadcdn$/, replacement: fileURLToPath(new URL("../../../index.js", import.meta.url)) },
			// The original blocks (repo-root blocks/) import `lucide`, which only this tool installs.
			{ find: /^lucide$/, replacement: fileURLToPath(new URL("../node_modules/lucide/dist/esm/lucide.mjs", import.meta.url)) }
		],
		dedupe: ["@nemanjan00/qrp"]
	},
	server: {
		fs: { allow: [fileURLToPath(new URL("../../..", import.meta.url))] }
	}
});
