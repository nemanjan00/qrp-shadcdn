// get_thumbnail: a screenshot of an example, block or template. Screenshots
// are not in the registry, so they come from (first hit wins):
//   1. --thumbnails <dir>: <dir>/<name>.png (`npm run thumbnails` fills
//      mcp/thumbnails/ from a checkout), or a URL template with {name};
//   2. mcp/thumbnails/ next to the package;
//   3. a qrp-shadcdn checkout's own captures: the reui-port and
//      shadcn-blocks harness snapshots and templates/<name>/screenshot.png.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const OWN_DIR = "thumbnails";
const MAX_BYTES = 2 * 1024 * 1024;

/** Where a checkout keeps a capture of `name`, by kind. */
const checkoutPaths = (repo, record) => {
	const name = record.name;
	if(record.kind === "template") {
		return [join(repo, "templates", name.replace(/^template-/, ""), "screenshot.png")];
	}
	return [
		join(repo, "tools", "reui-port", "snapshots", "qrp", name, "0.png"),
		join(repo, "tools", "shadcn-blocks", "snapshots", "originals", name, "desktop-light.png"),
		join(repo, "tools", "shadcn-blocks", "snapshots", "qrp", name, "0.png")
	];
};

/**
 * @param {object} options
 * @param {string|null} [options.source] a folder or a URL template with {name}
 * @param {string} options.packageRoot
 * @param {string|null} [options.repo] a qrp-shadcdn checkout
 * @param {typeof fetch} [options.fetch]
 */
const create = (options) => {
	const doFetch = options.fetch || globalThis.fetch;
	const source = options.source || null;
	const ownDir = join(options.packageRoot, OWN_DIR);

	const candidates = (record) => {
		const files = [];
		if(source && !/^https?:\/\//.test(source)) {
			files.push(join(source, `${record.name}.png`));
		}
		files.push(join(ownDir, `${record.name}.png`));
		if(options.repo) {
			checkoutPaths(options.repo, record).forEach((path) => files.push(path));
		}
		return files;
	};

	return {
		describe: () => [source, existsSync(ownDir) ? ownDir : null, options.repo ? `${options.repo} (harness captures)` : null].filter(Boolean),

		/**
		 * The PNG for a record, or null.
		 * @returns {Promise<{data: string, mimeType: string, from: string}|null>}
		 */
		find: (record) => {
			const local = candidates(record).find((path) => existsSync(path));
			if(local) {
				return readFile(local).then((buffer) => (buffer.length > MAX_BYTES ? null : { data: buffer.toString("base64"), mimeType: "image/png", from: local }));
			}
			if(source && /^https?:\/\//.test(source)) {
				const url = source.replace("{name}", record.name);
				return doFetch(url).then((response) => {
					if(!response.ok) {
						return null;
					}
					return response.arrayBuffer().then((buffer) => ({ data: Buffer.from(buffer).toString("base64"), mimeType: response.headers.get("content-type") || "image/png", from: url }));
				}).catch(() => null);
			}
			return Promise.resolve(null);
		}
	};
};

export default {
	checkoutPaths,
	create
};
