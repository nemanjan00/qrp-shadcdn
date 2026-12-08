import { readFile, writeFile, mkdir, readdir, rm, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import look from "../look/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
// Per look (REUI_STYLE, see src/look): its own snapshots and reference app.
const SNAPSHOTS = look.snapshots;
const SCENARIOS = join(ROOT, "scenarios");
const EXAMPLES = {
	reference: join(look.reference, "src/components/examples"),
	qrp: join(ROOT, "ported/examples")
};

// How often a directory swap is retried when another run swaps the same
// directory in between (see replaceDir).
const SWAP_ATTEMPTS = 5;

/**
 * Replaces `dir` with a directory holding exactly `files`, atomically for
 * readers: the files are written to a private temp directory, which is then
 * renamed into place. Several compare runs (one per agent) write the same
 * snapshots/<side>/<name> and diff/<name>; written in place, the run that
 * finished last could leave a mix of both runs' states, or delete files
 * another run was reading. Now the last whole run wins.
 * @param {string} dir
 * @param {Array<{name: string, data: string|Buffer}>} files
 */
const replaceDir = (dir, files) => {
	const tag = `${process.pid}-${randomUUID()}`;
	const tmp = `${dir}.tmp-${tag}`;
	const swap = (attempt) => {
		const old = `${dir}.old-${tag}-${attempt}`;
		return rename(dir, old).catch(() => null)
			.then(() => rename(tmp, dir))
			.then(() => rm(old, { recursive: true, force: true }), (error) => {
				// Another run renamed its own directory into place between our two
				// renames: move it aside too and try again.
				return rm(old, { recursive: true, force: true })
					.then(() => (attempt + 1 < SWAP_ATTEMPTS ? swap(attempt + 1) : Promise.reject(error)));
			});
	};
	return mkdir(tmp, { recursive: true })
		.then(() => Promise.all(files.map((file) => writeFile(join(tmp, file.name), file.data))))
		.then(() => swap(0))
		.catch((error) => rm(tmp, { recursive: true, force: true }).then(() => Promise.reject(error)));
};

/**
 * Writes a file atomically (temp file + rename), so a concurrent reader never
 * sees it half written.
 * @param {string} path
 * @param {string|Buffer} data
 */
const replaceFile = (path, data) => {
	const tmp = `${path}.tmp-${process.pid}-${randomUUID()}`;
	return mkdir(dirname(path), { recursive: true })
		.then(() => writeFile(tmp, data))
		.then(() => rename(tmp, path));
};

/**
 * Where snapshots, scenarios and example sources live on disk.
 * A run is stored as snapshots/<side>/<name>/<state>.json + <state>.png.
 */
const store = {
	paths: { ROOT, SNAPSHOTS, SCENARIOS, EXAMPLES },

	runDir: (side, name) => join(SNAPSHOTS, side, name),

	replaceDir,
	replaceFile,

	/**
	 * Stores a run and resolves to it as loadRun would read it back (step and
	 * dom through JSON), without reading the files again: another run may have
	 * replaced them by then.
	 */
	saveRun: (side, run) => {
		const states = run.states.map((state) => ({ ...JSON.parse(JSON.stringify({ step: state.step, dom: state.dom })), screenshot: state.screenshot }));
		const meta = { name: run.name, errors: run.errors, states: run.states.length };
		const files = states.flatMap((state, index) => [
			{ name: `${index}.json`, data: JSON.stringify({ step: state.step, dom: state.dom }, null, "\t") },
			{ name: `${index}.png`, data: state.screenshot }
		]).concat([{ name: "run.json", data: JSON.stringify(meta, null, "\t") }]);
		return mkdir(join(SNAPSHOTS, side), { recursive: true })
			.then(() => replaceDir(store.runDir(side, run.name), files))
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

	/**
	 * Examples whose React reference is itself wrong (a radix-vega bug, a
	 * reference that throws), from known-reference-bugs.json: name -> reason.
	 * They are still compared, and reported as "reference-bug" instead of
	 * failing the run.
	 * @returns {Promise<Record<string, string>>}
	 */
	loadReferenceBugs: () => {
		return readFile(join(ROOT, "known-reference-bugs.json"), "utf8")
			.then((body) => JSON.parse(body))
			.catch((error) => (error.code === "ENOENT" ? {} : Promise.reject(error)));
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
