/**
 * @block ai-usage-02
 * @title API key limits
 * @description A list of API keys with per-key monthly spend, a limit you can edit inline, usage bars that turn amber near the limit, and pause toggles.
 * @categories ai-usage, ai, settings
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Progress, Switch } from "@nemanjan00/qrp-shadcdn";

export default function AiUsage02() {
	const s = state({ keys: [
		{ id: "k1", name: "Production", prefix: "sk-live-4f2…", spent: 412, limit: 500, active: true },
		{ id: "k2", name: "Staging", prefix: "sk-test-91c…", spent: 38, limit: 100, active: true },
		{ id: "k3", name: "Data backfill", prefix: "sk-live-0ab…", spent: 96, limit: 100, active: false }
	] });
	const update = (id, patch) => {
		s.keys = s.keys.map((key) => (key.id === id ? { ...key, ...patch } : key));
	};
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		Card(
			CardHeader(CardTitle("Spend limits"), CardDescription("Requests stop when a key reaches its monthly limit.")),
			CardContent({ class: "flex flex-col divide-y" }, list(() => s.keys, (key) => key.id, (key) => {
				const ratio = () => Math.min(100, (key.spent / Math.max(1, key.limit)) * 100);
				return el("div", { class: "flex flex-col gap-3 py-4 first:pt-0 last:pb-0" },
					el("div", { class: "flex flex-wrap items-center gap-3" },
						el("div", { class: "flex min-w-0 flex-1 flex-col" },
							el("span", { class: "font-medium" }, key.name),
							el("code", { class: "text-xs text-muted-foreground" }, key.prefix)),
						() => (ratio() >= 90 ? Badge({ variant: "outline", class: "border-amber-500 text-amber-700 dark:text-amber-400" }, "Near limit") : null),
						el("label", { class: "flex items-center gap-2 text-sm" }, "$",
							Input({ type: "number", min: "0", class: "h-8 w-24", "aria-label": `${key.name} monthly limit`, value: String(key.limit), onchange: (event) => update(key.id, { limit: Number(event.target.value) || 0 }) })),
						Switch({ checked: () => key.active, onCheckedChange: (on) => update(key.id, { active: on }), "aria-label": `${key.name} enabled` })),
					Progress({ value: ratio, class: () => (ratio() >= 90 ? "[&>*]:bg-amber-500" : ""), "aria-label": `${key.name} usage` }),
					el("span", { class: "text-xs text-muted-foreground tabular-nums" }, () => `$${key.spent} of $${key.limit} used${key.active ? "" : " · paused"}`));
			}))));
}
