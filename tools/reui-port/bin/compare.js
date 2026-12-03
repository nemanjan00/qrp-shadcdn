// Renders ported examples on the qrp side, runs the same scenario as the
// reference, and diffs DOM + screenshots per step. Exit code 1 if any fails.
// Usage: node bin/compare.js [--json] [--fresh-reference] [name...]
import { mkdir, writeFile, access } from "node:fs/promises";
import { join } from "node:path";
import { wrapper } from "queue-promised";
import servers from "../src/servers/index.js";
import browser from "../src/browser/index.js";
import store from "../src/store/index.js";
import diff from "../src/diff/index.js";
import report from "../src/report/index.js";

const CONCURRENCY = 6;

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const freshReference = args.includes("--fresh-reference");
const only = args.filter((arg) => !arg.startsWith("--"));

const exists = (path) => access(path).then(() => true, () => false);

// Reference runs are cached; they only change when ReUI or a scenario changes.
const referenceRun = (urls, name, steps) => {
	const cached = join(store.runDir("reference", name), "run.json");
	return exists(cached).then((hit) => {
		if (hit && !freshReference) {
			return store.loadRun("reference", name);
		}
		return browser.run(urls.reference, name, steps)
			.then((run) => store.saveRun("reference", run).then(() => store.loadRun("reference", name)));
	});
};

const compareOne = (urls, reuiSlots, name) => {
	return store.loadScenario(name)
		.then((steps) => Promise.all([
			referenceRun(urls, name, steps),
			browser.run(urls.qrp, name, steps)
				.then((run) => store.saveRun("qrp", run).then(() => store.loadRun("qrp", name)))
		]))
		.then(([reference, port]) => diff.compareRuns(reference, port, reuiSlots))
		.then((result) => {
			const dir = join(store.paths.SNAPSHOTS, "diff", name);
			return mkdir(dir, { recursive: true })
				.then(() => Promise.all(result.states.filter((state) => state.diffImage).map((state) => {
					return writeFile(join(dir, `${state.index}.png`), state.diffImage);
				})))
				.then(() => result);
		});
};

Promise.all([servers.startAll(), browser.open(), diff.loadReuiSlots()])
	.then(([urls, _browser, reuiSlots]) => {
		const limited = wrapper((name) => compareOne(urls, reuiSlots, name), CONCURRENCY);
		const names = only.length ? Promise.resolve(only) : store.listExamples("qrp");
		return names.then((list) => Promise.all(list.map((name) => limited(name))));
	})
	.then((results) => {
		const summary = report.summarize(results);
		return writeFile(join(store.paths.SNAPSHOTS, "report.json"), JSON.stringify(summary, null, "\t"))
			.then(() => {
				console.log(asJson ? JSON.stringify(summary, null, "\t") : report.format(summary));
				process.exitCode = summary.failed ? 1 : 0;
			});
	})
	.catch((error) => {
		console.error(error);
		process.exitCode = 2;
	})
	.then(() => Promise.all([browser.close(), servers.stopAll()]))
	.then(() => process.exit());
