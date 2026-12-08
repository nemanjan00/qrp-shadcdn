import { readFile, readdir, mkdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import reuiStore from "../../../reui-port/src/store/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SNAPSHOTS = join(ROOT, "snapshots");
const SCENARIOS = join(ROOT, "scenarios");
const EXAMPLES = {
	reference: join(ROOT, "reference/src/blocks"),
	qrp: join(ROOT, "ported/blocks")
};

const exists = (path) => access(path).then(() => true, () => false);

/**
 * Where snapshots, scenarios and block sources live, laid out like
 * tools/reui-port's store (whose atomic writers it reuses): a run is
 * snapshots/<side>/<name>/<state>.json + <state>.png.
 *
 * A reference block is a folder (reference/src/blocks/<name>/). A port is
 * ported/blocks/<name>.js (one-component blocks: charts, calendars) or
 * ported/blocks/<name>/index.js (pages with components/ of their own).
 */
const store = {
	paths: { ROOT, SNAPSHOTS, SCENARIOS, EXAMPLES },

	runDir: (side, name) => join(SNAPSHOTS, side, name),

	replaceDir: reuiStore.replaceDir,
	replaceFile: reuiStore.replaceFile,

	/** Same contract as tools/reui-port's store.saveRun. */
	saveRun: (side, run) => {
		const states = run.states.map((state) => ({ ...JSON.parse(JSON.stringify({ step: state.step, dom: state.dom })), screenshot: state.screenshot }));
		const meta = { name: run.name, errors: run.errors, states: run.states.length };
		const files = states.flatMap((state, index) => [
			{ name: `${index}.json`, data: JSON.stringify({ step: state.step, dom: state.dom }, null, "\t") },
			{ name: `${index}.png`, data: state.screenshot }
		]).concat([{ name: "run.json", data: JSON.stringify(meta, null, "\t") }]);
		return mkdir(join(SNAPSHOTS, side), { recursive: true })
			.then(() => reuiStore.replaceDir(store.runDir(side, run.name), files))
			.then(() => ({ ...meta, states }));
	},

	loadRun: (side, name) => {
		const dir = store.runDir(side, name);
		return readFile(join(dir, "run.json"), "utf8")
			.then((body) => JSON.parse(body))
			.then((meta) => Promise.all(Array.from({ length: meta.states }, (_, index) => Promise.all([
				readFile(join(dir, `${index}.json`), "utf8").then((body) => JSON.parse(body)),
				readFile(join(dir, `${index}.png`))
			]).then(([state, screenshot]) => ({ ...state, screenshot })))).then((states) => ({ ...meta, states })));
	},

	/** Blocks whose React reference is itself wrong: name -> reason. */
	loadReferenceBugs: () => {
		return readFile(join(ROOT, "known-reference-bugs.json"), "utf8")
			.then((body) => JSON.parse(body))
			.catch((error) => (error.code === "ENOENT" ? {} : Promise.reject(error)));
	},

	/** Interaction steps for a block; none means "compare the first render only". */
	loadScenario: (name) => {
		return readFile(join(SCENARIOS, `${name}.json`), "utf8")
			.then((body) => JSON.parse(body))
			.catch(() => []);
	},

	/**
	 * The entry file of a reference block: page.tsx, else <name>.tsx.
	 * @param {string} name
	 */
	referenceEntry: (name) => {
		const page = join(EXAMPLES.reference, name, "page.tsx");
		return exists(page).then((hit) => (hit ? page : join(EXAMPLES.reference, name, `${name}.tsx`)));
	},

	listExamples: (side) => {
		return readdir(EXAMPLES[side], { withFileTypes: true })
			.then((entries) => Promise.all(entries.map((entry) => {
				if (side === "reference") {
					return entry.isDirectory() ? entry.name : null;
				}
				if (entry.isFile() && entry.name.endsWith(".js")) {
					return entry.name.replace(/\.js$/, "");
				}
				return entry.isDirectory()
					? exists(join(EXAMPLES[side], entry.name, "index.js")).then((hit) => (hit ? entry.name : null))
					: null;
			})))
			.then((names) => names.filter(Boolean).sort())
			.catch(() => []);
	}
};

export default store;
