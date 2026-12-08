// Renders ported blocks on the qrp side, runs the same scenario as the
// reference, and diffs DOM + screenshots per step with tools/reui-port's
// harness (browser, diff, report). Exit code 1 if any block fails.
// Usage: node bin/compare.js [--json] [--fresh-reference] [name...]
//
// Like tools/reui-port's compare: run folders are swapped in whole, a full
// run writes snapshots/report.json, a run of named blocks its own
// snapshots/reports/<time>-<pid>.json.
import { access } from "node:fs/promises";
import { join } from "node:path";
import { wrapper } from "queue-promised";
import browser from "../../reui-port/src/browser/index.js";
import diff from "../../reui-port/src/diff/index.js";
import report from "../../reui-port/src/report/index.js";
import servers from "../src/servers/index.js";
import store from "../src/store/index.js";
import stockDrift from "../src/stock-drift/index.js";

const CONCURRENCY = 4;
// Every slot in a shadcn block is a stock shadcn slot: qrp-shadcdn's own
// new-york v4 classes are the port of the very sources the reference
// installs, so no slot is "ReUI's own" (compared verbatim). Unslotted nodes,
// the block's own markup, are always compared verbatim.
const OWN_SLOTS = new Set();

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const freshReference = args.includes("--fresh-reference");
const only = args.filter((arg) => !arg.startsWith("--"));
const REPORT = only.length
	? join(store.paths.SNAPSHOTS, "reports", `${new Date().toISOString().replace(/[:.]/g, "-")}-${process.pid}.json`)
	: join(store.paths.SNAPSHOTS, "report.json");

const exists = (path) => access(path).then(() => true, () => false);

// Reference runs are cached; they only change when shadcn or a scenario changes.
const referenceRun = (urls, name, steps) => {
	const cached = join(store.runDir("reference", name), "run.json");
	return exists(cached).then((hit) => {
		const render = () => browser.run(urls.reference, name, steps).then((run) => store.saveRun("reference", run));
		if (hit && !freshReference) {
			return store.loadRun("reference", name).catch(render);
		}
		return render();
	});
};

const compareOne = (urls, name) => {
	return store.loadScenario(name)
		.then((steps) => Promise.all([
			referenceRun(urls, name, steps),
			browser.run(urls.qrp, name, steps).then((run) => store.saveRun("qrp", run))
		]))
		.then(([reference, port]) => diff.compareRuns(stockDrift(reference), stockDrift(port), OWN_SLOTS))
		.then((result) => {
			const images = result.states.filter((state) => state.diffImage)
				.map((state) => ({ name: `${state.index}.png`, data: state.diffImage }));
			return store.replaceDir(join(store.paths.SNAPSHOTS, "diff", name), images).then(() => result);
		});
};

// Names become paths under snapshots/: anything that is not a ported block is refused.
const checkNames = (names) => store.listExamples("qrp").then((known) => {
	const unknown = names.filter((name) => !known.includes(name));
	return unknown.length ? Promise.reject(new Error(`not a ported block: ${unknown.join(" ")}`)) : names;
});

checkNames(only)
	// loadReuiSlots also loads the stock class lists the diff uses to
	// recognise stock parts without a slot; its ReUI slot set is not used.
	.then(() => Promise.all([servers.startAll(), browser.open(), diff.loadReuiSlots(), store.loadReferenceBugs()]))
	.then(([urls, _browser, _reuiSlots, referenceBugs]) => {
		const limited = wrapper((name) => compareOne(urls, name)
			.then((result) => ({ ...result, referenceBug: referenceBugs[name] || null })), CONCURRENCY);
		const names = only.length ? Promise.resolve(only) : store.listExamples("qrp");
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
