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

const report = {
	summarize: (results) => {
		const failed = results.filter((result) => !result.pass);
		return {
			total: results.length,
			passed: results.length - failed.length,
			failed: failed.length,
			results: results.map((result) => ({
				name: result.name,
				pass: result.pass,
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
			const head = `${result.pass ? "PASS" : "FAIL"} ${result.name} ${JSON.stringify(result.summary)}`;
			if (result.pass) {
				return [head];
			}
			const errors = result.errors.map((message) => `  error: ${message}`);
			const states = result.states.filter((state) => state.diffs.length).flatMap((state) => [
				`  state ${state.index}${state.step ? ` after ${JSON.stringify(state.step)}` : ""}:`,
				...state.diffs.map((line) => `    ${line}`),
				...(state.more ? [`    … ${state.more} more`] : [])
			]);
			return [head, ...errors, ...states];
		});
		return [...lines, "", `${summary.passed}/${summary.total} passed`].join("\n");
	}
};

export default report;
