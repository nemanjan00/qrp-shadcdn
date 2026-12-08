// Loads the data the server answers from: the snapshot bundled in data/
// (bin/build-snapshot.js, run by prepack), or, in a qrp-shadcdn checkout with
// no snapshot, the same data built live from the checkout's sources and its
// built registry (site/r/new-york, from `npm run build:registry`).
import { existsSync } from "node:fs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { gunzipSync, gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import snapshot from "../snapshot/index.js";

const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SNAPSHOT_FILE = join(PACKAGE_ROOT, "data", "snapshot.json.gz");
const REPO_ROOT = join(PACKAGE_ROOT, "..");
const REPO_REGISTRY = join(REPO_ROOT, "site", "r", "new-york");

/** True when `dir` is a qrp-shadcdn checkout. */
const isCheckout = (dir) => readFile(join(dir, "package.json"), "utf8")
	.then((body) => JSON.parse(body).name === "@nemanjan00/qrp-shadcdn" && existsSync(join(dir, "index.d.ts")), () => false);

const readSnapshot = (file) => readFile(file).then((buffer) => JSON.parse(gunzipSync(buffer).toString("utf8")));

const writeSnapshot = (file, data) => mkdir(dirname(file), { recursive: true })
	.then(() => writeFile(file, gzipSync(Buffer.from(JSON.stringify(data)), { level: 9 })));

const data = {
	PACKAGE_ROOT,
	SNAPSHOT_FILE,
	REPO_ROOT,
	readSnapshot,
	writeSnapshot,

	/**
	 * The snapshot: `options.file`, else the bundled one, else built live from
	 * the checkout this package sits in.
	 * @param {object} [options]
	 * @param {string} [options.file] a snapshot.json.gz to read
	 * @param {string} [options.repo] a checkout to build from
	 * @param {string} [options.registryDir] its built r/new-york folder
	 * @returns {Promise<object>}
	 */
	load: (options) => {
		const own = options || {};
		if(own.file) {
			return readSnapshot(own.file);
		}
		if(!own.repo && existsSync(SNAPSHOT_FILE)) {
			return readSnapshot(SNAPSHOT_FILE);
		}
		const repo = own.repo || REPO_ROOT;
		const registryDir = own.registryDir || join(repo, "site", "r", "new-york");
		return isCheckout(repo).then((checkout) => {
			if(!checkout || !existsSync(join(registryDir, "registry.json"))) {
				throw new Error(`no snapshot at ${SNAPSHOT_FILE}, and no qrp-shadcdn checkout with a built registry (${registryDir}). `
					+ "In a checkout run `npm run build:registry` in the repository, or `npm run snapshot` in mcp/.");
			}
			return snapshot.build({ root: repo, registryDir });
		});
	},

	REPO_REGISTRY
};

export default data;
