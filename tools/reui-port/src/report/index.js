// Turns comparison results into a summary an agent (or a person) can act on.
const MAX_DIFFS_PER_STATE = 25;

const describe = (entry) => {
	switch (entry.kind) {
		case "class":
		case "shadcn-class":
			return `${entry.kind} ${entry.path}: missing [${entry.missing.join(" ")}] extra [${entry.extra.join(" ")}]`;
		case "attribute":
			return `attribute ${entry.path} ${entry.name}: expected ${JSON.stringify(entry.expected)} got ${JSON.stringify(entry.actual)}`;
		case "visual":
		case "visual-drift":
			return `${entry.kind}: ${(entry.ratio * 100).toFixed(2)}% pixels differ`;
		default:
			return `${entry.kind} ${entry.path || ""}: expected ${JSON.stringify(entry.expected)} got ${JSON.stringify(entry.actual)}`;
	}
};

// An example listed in known-reference-bugs.json that does not pass is a
// "reference-bug": its diffs are still listed, but it does not fail the run.
// One that passes anyway is reported as a stale entry to remove.
const statusOf = (result) => {
	if (result.pass) {
		return "pass";
	}
	return result.referenceBug ? "reference-bug" : "fail";
};

const report = {
	summarize: (results) => {
		const statuses = results.map(statusOf);
		const count = (status) => statuses.filter((entry) => entry === status).length;
		return {
			total: results.length,
			passed: count("pass"),
			failed: count("fail"),
			referenceBugs: count("reference-bug"),
			results: results.map((result, index) => ({
				name: result.name,
				pass: result.pass,
				status: statuses[index],
				...(result.referenceBug ? { referenceBug: result.referenceBug } : {}),
				summary: result.summary,
				errors: result.errors,
				referenceErrors: result.referenceErrors,
				states: result.states.map((state) => ({
					index: state.index,
					step: state.step,
					pixelRatio: Number(state.pixelRatio.toFixed(4)),
					// Failing kinds first: the cap would otherwise spend itself on
					// the non-failing shadcn-class drift a stock slot always has.
					diffs: state.diffs.slice().sort((a, b) => Number(a.kind === "shadcn-class") - Number(b.kind === "shadcn-class"))
						.slice(0, MAX_DIFFS_PER_STATE).map(describe),
					more: Math.max(0, state.diffs.length - MAX_DIFFS_PER_STATE)
				}))
			}))
		};
	},

	format: (summary) => {
		const lines = summary.results.flatMap((result) => {
			const label = { pass: "PASS", fail: "FAIL", "reference-bug": "REFERENCE-BUG" }[result.status];
			const head = `${label} ${result.name} ${JSON.stringify(result.summary)}`;
			if (result.pass) {
				return result.referenceBug ? [`${head} (listed in known-reference-bugs.json but passes: remove it)`] : [head];
			}
			const reason = result.referenceBug ? [`  reference bug: ${result.referenceBug}`] : [];
			const errors = result.errors.map((message) => `  error: ${message}`);
			const states = result.states.filter((state) => state.diffs.length).flatMap((state) => [
				`  state ${state.index}${state.step ? ` after ${JSON.stringify(state.step)}` : ""}:`,
				...state.diffs.map((line) => `    ${line}`),
				...(state.more ? [`    … ${state.more} more`] : [])
			]);
			return [head, ...reason, ...errors, ...states];
		});
		const bugs = summary.referenceBugs ? `, ${summary.referenceBugs} reference bugs` : "";
		return [...lines, "", `${summary.passed}/${summary.total} passed${bugs}`].join("\n");
	}
};

export default report;
