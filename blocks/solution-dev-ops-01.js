/**
 * @block solution-dev-ops-01
 * @title Deployments dashboard
 * @description A deployments list per environment with commit, author, duration and status, environment tabs and a rollback action on the latest production deploy.
 * @categories solution-dev-ops, devops, list
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { GitCommitHorizontal, RotateCcw } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ GitCommitHorizontal, RotateCcw });
const DEPLOYS = [
	{ id: 1, env: "production", sha: "4f2c91a", message: "Fix invoice rounding", author: "nora", duration: "2m 14s", status: "ready", when: "12 min ago" },
	{ id: 2, env: "preview", sha: "b81d0e3", message: "Try new pricing layout", author: "sam", duration: "1m 52s", status: "building", when: "3 min ago" },
	{ id: 3, env: "production", sha: "a19be47", message: "Bump chart library", author: "ivy", duration: "2m 03s", status: "ready", when: "yesterday" },
	{ id: 4, env: "preview", sha: "77c3f10", message: "Experiment: onboarding v2", author: "nora", duration: "—", status: "failed", when: "yesterday" }
];
const VARIANT = { ready: "secondary", building: "outline", failed: "destructive" };

export default function SolutionDevOps01() {
	const s = state({ env: "production", rolledBack: false });
	const visible = () => DEPLOYS.filter((deploy) => deploy.env === s.env);
	return el("section", { class: "mx-auto w-full max-w-4xl px-4 py-8" },
		Card(
			CardHeader({ class: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" },
				CardTitle("Deployments"),
				Tabs({ value: [s, "env"] }, TabsList(TabsTrigger({ value: "production" }, "Production"), TabsTrigger({ value: "preview" }, "Preview")))),
			CardContent(el("ul", { class: "flex flex-col divide-y" }, list(visible, (deploy) => deploy.id, (deploy) => el("li", { class: "flex flex-wrap items-center gap-3 py-3" },
				I.GitCommitHorizontal({ class: "size-4 text-muted-foreground" }),
				el("div", { class: "flex min-w-0 flex-1 flex-col" },
					el("span", { class: "truncate text-sm font-medium" }, deploy.message),
					el("span", { class: "text-xs text-muted-foreground" }, el("code", {}, deploy.sha), ` · ${deploy.author} · ${deploy.when} · ${deploy.duration}`)),
				Badge({ variant: VARIANT[deploy.status], class: "capitalize" }, deploy.status),
				deploy.id === 3 ? Button({ size: "sm", variant: "outline", disabled: () => s.rolledBack, onclick: () => {
					s.rolledBack = true;
				} }, I.RotateCcw(), () => (s.rolledBack ? "Rolled back" : "Roll back")) : null))))));
}
