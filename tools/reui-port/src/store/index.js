import { readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SNAPSHOTS = join(ROOT, "snapshots");
const SCENARIOS = join(ROOT, "scenarios");
const EXAMPLES = {
	reference: join(ROOT, "reference/src/components/examples"),
	qrp: join(ROOT, "ported/examples")
};

/**
 * Where snapshots, scenarios and example sources live on disk.
 * A run is stored as snapshots/<side>/<name>/<state>.json + <state>.png.
 */
const store = {
	paths: { ROOT, SNAPSHOTS, SCENARIOS, EXAMPLES },

	runDir: (side, name) => join(SNAPSHOTS, side, name),

	saveRun: (side, run) => {
		const dir = store.runDir(side, run.name);
		return rm(dir, { recursive: true, force: true })
			.then(() => mkdir(dir, { recursive: true }))
			.then(() => Promise.all(run.states.map((state, index) => Promise.all([
				writeFile(join(dir, `${index}.json`), JSON.stringify({ step: state.step, dom: state.dom }, null, "\t")),
				writeFile(join(dir, `${index}.png`), state.screenshot)
			]))))
			.then(() => writeFile(join(dir, "run.json"), JSON.stringify({ name: run.name, errors: run.errors, states: run.states.length }, null, "\t")));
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

	/** Interaction steps for an example; none means "compare the first render only". */
	loadScenario: (name) => {
		return readFile(join(SCENARIOS, `${name}.json`), "utf8")
			.then((body) => JSON.parse(body))
			.catch(() => []);
	},

	listExamples: (side) => {
		return readdir(EXAMPLES[side])
			.then((files) => files.filter((file) => /\.(tsx|js)$/.test(file)).map((file) => file.replace(/\.(tsx|js)$/, "")).sort())
			.catch(() => []);
	}
};

export default store;
