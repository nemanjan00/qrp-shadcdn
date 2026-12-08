/**
 * @block flow-02
 * @title Pipeline graph
 * @description A left-to-right deployment pipeline drawn as stage nodes joined by connectors, each with status, duration and a re-run action on failure.
 * @categories flow, devops, workflow
 */
import { el, state, onDispose } from "@nemanjan00/qrp";
import { Button, Card, Spinner } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck, CircleX, Clock, RotateCcw } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ CircleCheck, CircleX, Clock, RotateCcw });
const STAGES = [
	{ id: "build", title: "Build", duration: "1m 12s" },
	{ id: "test", title: "Test", duration: "3m 40s" },
	{ id: "staging", title: "Deploy staging", duration: "48s" },
	{ id: "prod", title: "Deploy production", duration: "—" }
];
const RETRY_MS = 1200;

export default function Flow02() {
	const s = state({ status: { build: "passed", test: "passed", staging: "failed", prod: "queued" } });
	let timer = null;
	onDispose(() => clearTimeout(timer));
	const retry = (id) => {
		s.status = { ...s.status, [id]: "running" };
		timer = setTimeout(() => {
			s.status = { ...s.status, [id]: "passed", prod: "running" };
		}, RETRY_MS);
	};
	const icon = (status) => {
		if (status === "passed") {
			return I.CircleCheck({ class: "size-4 text-emerald-600 dark:text-emerald-400" });
		}
		if (status === "failed") {
			return I.CircleX({ class: "size-4 text-destructive" });
		}
		return status === "running" ? Spinner({ class: "size-4" }) : I.Clock({ class: "size-4 text-muted-foreground" });
	};
	return el("section", { class: "w-full overflow-x-auto px-4 py-8" },
		el("ol", { class: "mx-auto flex w-max items-center" }, STAGES.map((stage, index) => el("li", { class: "flex items-center" },
			index > 0 ? el("div", { class: "h-px w-8 bg-border md:w-12", "aria-hidden": "true" }) : null,
			Card({ class: () => `w-44 gap-2 p-3 ${s.status[stage.id] === "failed" ? "border-destructive/60" : ""}` },
				el("div", { class: "flex items-center gap-2 text-sm font-medium" }, () => icon(s.status[stage.id]), stage.title),
				el("div", { class: "flex items-center justify-between text-xs text-muted-foreground" },
					el("span", { class: "capitalize" }, () => s.status[stage.id]),
					el("span", { class: "tabular-nums" }, stage.duration)),
				() => (s.status[stage.id] === "failed" ? Button({ size: "xs", variant: "outline", onclick: () => retry(stage.id) }, I.RotateCcw(), "Re-run") : null))))));
}
