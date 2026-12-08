/**
 * @block empty-state-01
 * @title First-run empty state
 * @description An empty project list with an icon stack, friendly explanation, primary create action, secondary import action and a docs link.
 * @categories empty-state, onboarding
 */
import { el } from "@nemanjan00/qrp";
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@nemanjan00/qrp-shadcdn";
import { FolderPlus, Upload, ArrowUpRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ FolderPlus, Upload, ArrowUpRight });

export default function EmptyState01() {
	return el("div", { class: "flex justify-center px-4 py-12" },
		Empty({ class: "w-full max-w-xl border border-dashed" },
			EmptyHeader(
				EmptyMedia({ variant: "icon" }, I.FolderPlus()),
				EmptyTitle("No projects yet"),
				EmptyDescription("Projects keep dashboards, data sources and teammates together. Start one from scratch or bring an existing setup.")),
			EmptyContent(
				el("div", { class: "flex flex-wrap justify-center gap-2" }, Button("Create project"), Button({ variant: "outline" }, I.Upload(), "Import")),
				Button({ variant: "link", class: "text-muted-foreground", as: "a", href: "#" }, "Read the guide", I.ArrowUpRight()))));
}
