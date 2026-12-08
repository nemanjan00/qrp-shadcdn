import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STYLE = "radix-vega";
// Only base-nova's index lists the examples; every name in it resolves for any style.
const REGISTRY_URL = "https://reui.io/r/base-nova/registry.json";
const CACHE = join(dirname(fileURLToPath(import.meta.url)), "../../snapshots/registry.json");
// Free, MIT-licensed examples. Everything else in the index is Pro.
const EXAMPLE_PREFIX = "c-";

/**
 * The ReUI registry index: every item with its type, files and registry deps.
 * Cached under snapshots/ so repeated runs work offline and see one version.
 */
const registry = {
	style: STYLE,

	_download: () => {
		return fetch(REGISTRY_URL, { headers: { "user-agent": "shadcn" } })
			.then((response) => {
				if (!response.ok) {
					throw new Error(`registry: ${response.status} from ${REGISTRY_URL}`);
				}
				return response.text();
			})
			.then((body) => {
				return mkdir(dirname(CACHE), { recursive: true })
					.then(() => writeFile(CACHE, body))
					.then(() => body);
			});
	},

	getItems: (options = {}) => {
		const load = options.refresh
			? registry._download()
			: readFile(CACHE, "utf8").catch(() => registry._download());
		return load.then((body) => JSON.parse(body).items);
	},

	getItemsMap: (options) => {
		return registry.getItems(options).then((items) => {
			return Object.fromEntries(items.map((item) => [item.name, item]));
		});
	},

	/** Free examples, e.g. `c-rating-3`. */
	getExamples: (options) => {
		return registry.getItems(options).then((items) => {
			return items.filter((item) => item.name.startsWith(EXAMPLE_PREFIX));
		});
	},

	/** ReUI's own primitives (`registry:ui`), e.g. `rating`, `data-grid-table`. */
	getPrimitives: (options) => {
		return registry.getItems(options).then((items) => {
			return items.filter((item) => item.type === "registry:ui");
		});
	}
};

export default registry;
