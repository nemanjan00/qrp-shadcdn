// Renders ReUI examples in the React reference app and stores DOM + screenshot
// per scenario step under snapshots/reference/. These are the ground truth.
// Usage: node bin/snapshot.js [name...]
import { wrapper } from "queue-promised";
import servers from "../src/servers/index.js";
import browser from "../src/browser/index.js";
import store from "../src/store/index.js";

const CONCURRENCY = 6;

const only = process.argv.slice(2);

const snapshotOne = (baseUrl, name) => {
	return store.loadScenario(name)
		.then((steps) => browser.run(baseUrl, name, steps))
		.then((run) => store.saveRun("reference", run).then(() => run));
};

Promise.all([servers.start("reference"), browser.open()])
	.then(([baseUrl]) => {
		const limited = wrapper((name) => snapshotOne(baseUrl, name), CONCURRENCY);
		const names = only.length ? Promise.resolve(only) : store.listExamples("reference");
		return names.then((list) => Promise.all(list.map((name) => limited(name).then((run) => {
			const status = run.errors.length ? `${run.errors.length} errors` : "ok";
			console.log(`[snapshot] ${name}: ${run.states.length} states, ${status}`);
			return run;
		}))));
	})
	.then((runs) => {
		const failed = runs.filter((run) => run.errors.length);
		console.log(`[snapshot] ${runs.length} examples, ${failed.length} with errors`);
	})
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.then(() => Promise.all([browser.close(), servers.stopAll()]))
	// Vite's file watcher can keep the event loop alive after close().
	.then(() => process.exit());
