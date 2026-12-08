// Renders ported examples on the qrp side, runs the same scenario as the
// reference, and diffs DOM + screenshots per step. Exit code 1 if any fails.
// Usage: node bin/compare.js [--json] [--fresh-reference] [name...]
//
// Several runs may share snapshots/ (one per agent). Run and diff folders are
// swapped in whole (store.replaceDir), and only a full run (no names) writes
// snapshots/report.json; a run of named examples writes its own
// snapshots/reports/<time>-<pid>.json and prints that path to stderr.
import { access } from "node:fs/promises";
import { join } from "node:path";
import { wrapper } from "queue-promised";
import servers from "../src/servers/index.js";
import browser from "../src/browser/index.js";
import store from "../src/store/index.js";
import diff from "../src/diff/index.js";
import report from "../src/report/index.js";
import look from "../src/look/index.js";

const CONCURRENCY = 6;

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const freshReference = args.includes("--fresh-reference");
const only = args.filter((arg) => !arg.startsWith("--"));
const REPORT = only.length
	? join(store.paths.SNAPSHOTS, "reports", `${new Date().toISOString().replace(/[:.]/g, "-")}-${process.pid}.json`)
	: join(store.paths.SNAPSHOTS, "report.json");

const exists = (path) => access(path).then(() => true, () => false);

// Reference runs are cached; they only change when ReUI or a scenario changes.
const referenceRun = (urls, name, steps) => {
	const cached = join(store.runDir("reference", name), "run.json");
	return exists(cached).then((hit) => {
		const render = () => browser.run(urls.reference, name, steps).then((run) => store.saveRun("reference", run));
		if (hit && !freshReference) {
			// Unreadable (another run was swapping it in): render it afresh.
			return store.loadRun("reference", name).catch(render);
		}
		return render();
	});
};

const compareOne = (urls, reuiSlots, name) => {
	return store.loadScenario(name)
		.then((steps) => Promise.all([
			referenceRun(urls, name, steps),
			browser.run(urls.qrp, name, steps).then((run) => store.saveRun("qrp", run))
		]))
		.then(([reference, port]) => diff.compareRuns(reference, port, reuiSlots))
		.then((result) => {
			const images = result.states.filter((state) => state.diffImage)
				.map((state) => ({ name: `${state.index}.png`, data: state.diffImage }));
			return store.replaceDir(join(store.paths.SNAPSHOTS, "diff", name), images).then(() => result);
		});
};

// Names become paths under snapshots/ (and URLs), so anything that is not a
// ported example is refused before a run touches the disk: a stray argument
// such as "../../index.js" would otherwise be created, or replaced, outside it.
const checkNames = (names) => store.listExamples("qrp").then((known) => {
	const unknown = names.filter((name) => !known.includes(name));
	return unknown.length ? Promise.reject(new Error(`not a ported example: ${unknown.join(" ")}`)) : names;
});

checkNames(only)
	.then(() => Promise.all([servers.startAll(), browser.open(), diff.loadReuiSlots(), store.loadReferenceBugs()]))
	.then(([urls, _browser, reuiSlots, referenceBugs]) => {
		const limited = wrapper((name) => compareOne(urls, reuiSlots, name)
			.then((result) => ({ ...result, referenceBug: referenceBugs[name] || null })), CONCURRENCY);
		// A look's reference app may hold only a sample (bin/look-reference.js):
		// a full run of a look covers the ported examples it has.
		const names = only.length ? Promise.resolve(only) : store.listExamples("qrp")
			.then((ported) => (look.name ? store.listExamples("reference").then((installed) => ported.filter((name) => installed.includes(name))) : ported));
		return names.then((list) => Promise.all(list.map((name) => limited(name))));
	})
	.then((results) => {
		const summary = report.summarize(results);
		return store.replaceFile(REPORT, JSON.stringify(summary, null, "\t"))
			.then(() => {
				console.error(`[compare] report: ${REPORT}`);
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
