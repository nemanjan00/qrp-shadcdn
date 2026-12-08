// Downloads the registry sources a look is extracted from, one request at a
// time with a pause in between (reui.io throttles bursts), cached under
// tools/styles/cache/ so a re-run works offline and sees one version.
//
// - shadcn/ui's stock items, per look:  https://ui.shadcn.com/r/styles/radix-<look>/<name>.json
// - shadcn/ui's new-york v4 (qrp-shadcdn's default look): …/styles/new-york-v4/<name>.json
// - ReUI's primitives, per look:          https://reui.io/r/radix-<look>/<name>.json
// - A look's theme (tokens, fonts):       https://ui.shadcn.com/init?… (the preset `shadcn init` applies)
// - Fonts:                                 …/styles/radix-<look>/<font-item>.json
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import registry from "../../../reui-port/src/registry/index.js";

const CACHE = join(dirname(fileURLToPath(import.meta.url)), "../../cache");
const SHADCN = "https://ui.shadcn.com";
const REUI = "https://reui.io/r";
const PAUSE_MS = { shadcn: 120, reui: 400 };
const RETRIES = 3;
const BACKOFF_MS = 5000;

// shadcn create's presets for each look (shadcn CLI, `J` in dist/index.js):
// the font, heading font and base color the look ships with. Radius is
// "default" (0.625rem) for all of them.
const PRESETS = {
	vega: { font: "inter", baseColor: "neutral" },
	nova: { font: "geist", baseColor: "neutral" },
	maia: { font: "figtree", baseColor: "neutral" },
	lyra: { font: "jetbrains-mono", baseColor: "neutral" },
	mira: { font: "inter", baseColor: "neutral" },
	luma: { font: "inter", baseColor: "neutral" },
	sera: { font: "noto-sans", fontHeading: "playfair-display", baseColor: "taupe" },
	rhea: { font: "inter", baseColor: "neutral" }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Serialises calls per host so the pauses add up instead of overlapping.
const queues = {};
const throttled = (host, fn) => {
	const run = (queues[host] || Promise.resolve()).then(() => sleep(PAUSE_MS[host])).then(fn);
	queues[host] = run.catch(() => null);
	return run;
};

const withRetry = (fn) => {
	const attempt = (left, wait) => fn().catch((error) => {
		if (left === 0 || error.status === 404) {
			throw error;
		}
		return sleep(wait).then(() => attempt(left - 1, wait + BACKOFF_MS));
	});
	return attempt(RETRIES, BACKOFF_MS);
};

const cacheFile = (key) => join(CACHE, `${key.replace(/[^a-z0-9.-]+/gi, "_")}.json`);

const sources = {
	PRESETS,

	/**
	 * GET a JSON document, cached by `key`. Resolves to null on a 404 (an item
	 * a look does not have).
	 * @param {string} key cache key
	 * @param {string} url
	 * @param {"shadcn"|"reui"} host throttle bucket
	 * @param {object} [options]
	 * @param {boolean} [options.refresh] ignore the cache
	 */
	_get: (key, url, host, options = {}) => {
		const file = cacheFile(key);
		const download = () => withRetry(() => throttled(host, () => fetch(url, { headers: { "user-agent": "shadcn" } })
			.then((response) => {
				if (response.status === 404) {
					return "null";
				}
				if (!response.ok) {
					const error = new Error(`${response.status} from ${url}`);
					error.status = response.status;
					throw error;
				}
				return response.text();
			})))
			.then((body) => mkdir(CACHE, { recursive: true }).then(() => writeFile(file, body)).then(() => body));
		const load = options.refresh ? download() : readFile(file, "utf8").catch(download);
		return load.then((body) => JSON.parse(body));
	},

	/** shadcn/ui's stock ui item names (radix styles list the newest set). */
	shadcnNames: (options) => {
		return sources._get("shadcn-index-radix-vega", `${SHADCN}/r/styles/radix-vega/registry.json`, "shadcn", options)
			.then((index) => index.items.filter((item) => item.type === "registry:ui").map((item) => item.name));
	},

	/** ReUI's primitives (registry:ui, including split files like data-grid-table). */
	reuiNames: (options) => {
		return registry.getPrimitives(options).then((items) => items.map((item) => item.name));
	},

	/** @param {string} style e.g. "radix-nova", "new-york-v4" */
	shadcnItem: (style, name, options) => {
		return sources._get(`shadcn-${style}-${name}`, `${SHADCN}/r/styles/${style}/${name}.json`, "shadcn", options);
	},

	/** @param {string} style e.g. "radix-nova" */
	reuiItem: (style, name, options) => {
		return sources._get(`reui-${style}-${name}`, `${REUI}/${style}/${name}.json`, "reui", options);
	},

	/** The registry:base item `shadcn init` applies for a look's preset: cssVars, css, fonts. */
	theme: (look, options) => {
		const preset = PRESETS[look];
		const params = new URLSearchParams({
			base: "radix",
			style: look,
			baseColor: preset.baseColor,
			theme: preset.baseColor,
			iconLibrary: "lucide",
			font: preset.font,
			rtl: "false",
			menuAccent: "subtle",
			menuColor: "default",
			radius: "default"
		});
		if (preset.baseColor !== "neutral") {
			params.set("chartColor", preset.baseColor);
		}
		if (preset.fontHeading) {
			params.set("fontHeading", preset.fontHeading);
		}
		return sources._get(`theme-${look}`, `${SHADCN}/init?${params}`, "shadcn", options);
	},

	/** A registry:font item, e.g. font-geist. */
	font: (look, name, options) => {
		return sources._get(`font-${name}`, `${SHADCN}/r/styles/radix-${look}/${name}.json`, "shadcn", options);
	}
};

export default sources;
