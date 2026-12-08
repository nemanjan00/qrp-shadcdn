import { readFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import reuiStore from "../../../reui-port/src/store/index.js";

const ORIGIN = "https://ui.shadcn.com/r/styles";
// shadcn/ui's v4 registry: the style qrp-shadcdn's components port.
const STYLE = "new-york-v4";
// The calendar blocks (calendar-01…32) are only published under the v3
// "new-york" style; their sources import nothing but stock ui parts, which
// the reference app installs from new-york-v4 like every other block's.
const LEGACY_STYLE = "new-york";
const LEGACY_PREFIX = "calendar-";
const CACHE = join(dirname(fileURLToPath(import.meta.url)), "../../snapshots/registry");
const USER_AGENT = "shadcn";

const download = (url, cacheFile) => {
	return fetch(url, { headers: { "user-agent": USER_AGENT } })
		.then((response) => {
			if (!response.ok) {
				throw new Error(`registry: ${response.status} from ${url}`);
			}
			return response.text();
		})
		.then((body) => {
			return mkdir(dirname(cacheFile), { recursive: true })
				.then(() => reuiStore.replaceFile(cacheFile, body))
				.then(() => body);
		});
};

// Cached under snapshots/ so repeated runs work offline and see one version.
const cached = (url, cacheFile, refresh) => {
	const load = refresh
		? download(url, cacheFile)
		: readFile(cacheFile, "utf8").catch(() => download(url, cacheFile));
	return load.then((body) => JSON.parse(body));
};

/**
 * shadcn/ui's official blocks (MIT): dashboard, sidebar, login, signup, the
 * chart blocks, and the legacy calendar blocks.
 */
const registry = {
	style: STYLE,

	/**
	 * Every `registry:block` item of a style's index (no file contents).
	 * @param {string} style
	 * @param {{refresh?: boolean}} [options]
	 */
	getIndex: (style, options = {}) => {
		return cached(`${ORIGIN}/${style}/registry.json`, join(CACHE, `${style}.json`), options.refresh)
			.then((index) => (Array.isArray(index) ? index : index.items))
			.then((items) => items.filter((item) => item.type === "registry:block"));
	},

	/**
	 * The block catalog: new-york-v4's blocks plus the calendar blocks from
	 * new-york. Each item carries the `style` it is fetched from.
	 * @param {{refresh?: boolean}} [options]
	 */
	getBlocks: (options = {}) => {
		return Promise.all([registry.getIndex(STYLE, options), registry.getIndex(LEGACY_STYLE, options)])
			.then(([current, legacy]) => {
				const names = new Set(current.map((item) => item.name));
				const calendars = legacy.filter((item) => item.name.startsWith(LEGACY_PREFIX) && !names.has(item.name));
				return current.map((item) => ({ ...item, style: STYLE }))
					.concat(calendars.map((item) => ({ ...item, style: LEGACY_STYLE })));
			});
	},

	getBlocksMap: (options) => {
		return registry.getBlocks(options).then((items) => {
			return Object.fromEntries(items.map((item) => [item.name, item]));
		});
	},

	/**
	 * One block with its files' contents.
	 * @param {{name: string, style: string}} block
	 * @param {{refresh?: boolean}} [options]
	 */
	getItem: (block, options = {}) => {
		return cached(`${ORIGIN}/${block.style}/${block.name}.json`, join(CACHE, block.style, `${block.name}.json`), options.refresh);
	}
};

export default registry;
