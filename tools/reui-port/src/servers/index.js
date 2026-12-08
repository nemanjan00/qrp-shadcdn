import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import look from "../look/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SIDES = {
	reference: {
		// REUI_STYLE / REUI_REFERENCE pick another look's app (src/look).
		root: look.reference,
		// ReUI's examples import types without `type` (`import { ColumnDef }
		// from "@tanstack/react-table"`), and the reference tsconfig sets
		// verbatimModuleSyntax, so oxc kept them as value imports and the page
		// died on a missing export before rendering. Let oxc drop imports only
		// used as types, as tsc's default would.
		config: { oxc: { typescript: { onlyRemoveTypeImports: false } } }
	},
	qrp: { root: join(ROOT, "host"), resolveFrom: ROOT }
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

	/**
	 * @param {string} side  "reference" or "qrp"
	 * @param {object} [options]
	 * @param {number} [options.port]  fixed port (default: a free one, so parallel runs never collide)
	 * @param {boolean} [options.hmr]  live reload, for browsing by hand
	 */
	start: (side, options = {}) => {
		const config = SIDES[side];
		return loadVite(config.resolveFrom || config.root)
			.then((vite) => vite.createServer({
				...config.config,
				root: config.root,
				configFile: undefined,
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
