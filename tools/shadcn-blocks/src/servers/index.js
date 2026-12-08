import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
// Each app runs its own Vite: the reference app has its own node_modules,
// the host uses this tool's. Both read their vite.config.
const SIDES = {
	reference: { root: join(ROOT, "reference") },
	qrp: { root: join(ROOT, "host"), resolveFrom: ROOT }
};

const loadVite = (root) => {
	return import(pathToFileURL(createRequire(join(root, "package.json")).resolve("vite")).href);
};

/**
 * The two dev servers: `reference` renders shadcn's React blocks, `qrp` the
 * ports. Same contract as tools/reui-port's servers.
 */
const servers = {
	_running: {},

	/**
	 * @param {string} side  "reference" or "qrp"
	 * @param {object} [options]
	 * @param {number} [options.port]  fixed port (default: a free one)
	 * @param {boolean} [options.hmr]  live reload, for browsing by hand
	 */
	start: (side, options = {}) => {
		const config = SIDES[side];
		return loadVite(config.resolveFrom || config.root)
			.then((vite) => vite.createServer({
				root: config.root,
				logLevel: "warn",
				server: { port: options.port || 0, strictPort: Boolean(options.port), hmr: Boolean(options.hmr) }
			}))
			.then((server) => server.listen())
			.then((server) => {
				servers._running[side] = server;
				return `http://localhost:${server.httpServer.address().port}`;
			});
	},

	startAll: () => {
		return Promise.all(Object.keys(SIDES).map((side) => servers.start(side).then((url) => [side, url])))
			.then((entries) => Object.fromEntries(entries));
	},

	stopAll: () => {
		return Promise.all(Object.values(servers._running).map((server) => server.close()));
	}
};

export default servers;
