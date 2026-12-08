// Item file contents per style. The snapshot carries every item's files in
// its own style (new-york); another style, or any style when --registry is
// given, is read from the registry: a URL like
// https://qrp-shadcdn.onrender.com/r or a local folder holding
// {style}/{name}.json. Reads are cached for the life of the server.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const DEFAULT_REGISTRY = "https://qrp-shadcdn.onrender.com/r";
// Styles that serve the very same files as another (docs/registry.md).
const SAME_FILES = { "new-york-v4": "new-york" };

const isUrl = (value) => /^https?:\/\//.test(value);

/** `base-nova` and `radix-nova` serve the same files; so do new-york and new-york-v4. */
const canonicalStyle = (style) => SAME_FILES[style] || style.replace(/^base-/, "radix-");

/**
 * @param {object} options
 * @param {object} options.data the snapshot
 * @param {string|null} [options.registry] base URL or folder; null: snapshot, then the default URL
 * @param {boolean} [options.offline] never fetch
 * @param {typeof fetch} [options.fetch]
 */
const create = (options) => {
	const snapshotData = options.data;
	const base = options.registry ? options.registry.replace(/\/+$/, "") : null;
	const doFetch = options.fetch || globalThis.fetch;
	const cache = new Map();
	const byName = new Map(snapshotData.items.map((item) => [item.name, item]));

	const readRemote = (root, style, name) => {
		if(isUrl(root)) {
			return doFetch(`${root}/${style}/${name}.json`).then((response) => {
				if(!response.ok) {
					throw new Error(`${root}/${style}/${name}.json: ${response.status}`);
				}
				return response.json();
			});
		}
		return readFile(join(root, style, `${name}.json`), "utf8").then((body) => JSON.parse(body));
	};

	const fromSnapshot = (name) => {
		const item = byName.get(name);
		const contents = snapshotData.contents[name];
		if(!item || !contents) {
			return null;
		}
		return Object.assign({}, item, { files: (item.files || []).map((file, index) => Object.assign({}, file, { content: contents[index] || "" })) });
	};

	const registry = {
		DEFAULT_REGISTRY,
		base,

		/** The registry root URLs/folders are read from, for messages. */
		describe: () => base || `snapshot (${snapshotData.style}), then ${DEFAULT_REGISTRY}`,

		has: (name) => byName.has(name),

		index: () => snapshotData.items,

		item: (name) => byName.get(name) || null,

		/**
		 * The item with its files' contents, in `style`.
		 * @returns {Promise<{item: object, style: string, source: string, note?: string}>}
		 */
		read: (name, style) => {
			const wanted = style || snapshotData.style;
			const key = `${canonicalStyle(wanted)}/${name}`;
			if(cache.has(key)) {
				return cache.get(key);
			}
			const local = fromSnapshot(name);
			const sameAsSnapshot = canonicalStyle(wanted) === canonicalStyle(snapshotData.style);
			const pending = (() => {
				if(!base && sameAsSnapshot && local) {
					return Promise.resolve({ item: local, style: wanted, source: "snapshot" });
				}
				if(options.offline) {
					if(!local) {
						return Promise.reject(new Error(`${name} is not in the snapshot`));
					}
					return Promise.resolve({ item: local, style: snapshotData.style, source: "snapshot", note: `offline: showing the ${snapshotData.style} files, not ${wanted}` });
				}
				const root = base || DEFAULT_REGISTRY;
				return readRemote(root, wanted, name)
					.then((item) => ({ item, style: wanted, source: root }))
					.catch((error) => {
						if(!local) {
							throw error;
						}
						return { item: local, style: snapshotData.style, source: "snapshot", note: `${error.message}; showing the ${snapshotData.style} files from the snapshot instead` };
					});
			})();
			cache.set(key, pending);
			pending.catch(() => cache.delete(key));
			return pending;
		}
	};
	return registry;
};

export default {
	DEFAULT_REGISTRY,
	canonicalStyle,
	create
};
