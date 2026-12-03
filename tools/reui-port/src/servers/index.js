import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SIDES = {
	reference: { root: join(ROOT, "reference"), port: 5310 },
	qrp: { root: join(ROOT, "host"), resolveFrom: ROOT, port: 5311 }
};

// Each app runs its own Vite: the reference app has its own node_modules,
// the host uses this tool's.
const loadVite = (root) => {
	return import(pathToFileURL(createRequire(join(root, "package.json")).resolve("vite")).href);
};

/**
 * The two dev servers: `reference` renders ReUI's React examples, `qrp` the ports.
 */
const servers = {
	_running: {},

	start: (side) => {
		const config = SIDES[side];
		return loadVite(config.resolveFrom || config.root)
			.then((vite) => vite.createServer({
				root: config.root,
				configFile: undefined,
				logLevel: "warn",
				server: { port: config.port, strictPort: true }
			}))
			.then((server) => server.listen())
			.then((server) => {
				servers._running[side] = server;
				return `http://localhost:${config.port}`;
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
