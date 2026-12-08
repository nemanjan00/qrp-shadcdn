/**
 * @block filter-sidebar-01
 * @title Faceted filter sidebar
 * @description A catalogue filter rail: collapsible facet groups with checkboxes and counts, a price range slider, active filter chips and clear-all; results update live.
 * @categories filter-sidebar, ecommerce, search
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Checkbox, Collapsible, CollapsibleContent, CollapsibleTrigger, Label, Separator, Slider } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown, X } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ChevronDown, X });
const PRODUCTS = [
	{ id: 1, name: "Trail jacket", brand: "Northline", color: "Green", price: 180 },
	{ id: 2, name: "City parka", brand: "Fjell", color: "Black", price: 260 },
	{ id: 3, name: "Rain shell", brand: "Northline", color: "Blue", price: 140 },
	{ id: 4, name: "Fleece hoodie", brand: "Ridge & Co", color: "Green", price: 90 },
	{ id: 5, name: "Insulated vest", brand: "Fjell", color: "Blue", price: 120 },
	{ id: 6, name: "Wind shirt", brand: "Ridge & Co", color: "Black", price: 70 }
];
const FACETS = [{ key: "brand", label: "Brand" }, { key: "color", label: "Colour" }];

export default function FilterSidebar01() {
	const s = state({ brand: [], color: [], price: [60, 270] });
	const matches = (product) => FACETS.every((facet) => !s[facet.key].length || s[facet.key].includes(product[facet.key])) &&
		product.price >= s.price[0] && product.price <= s.price[1];
	const results = () => PRODUCTS.filter(matches);
	const toggle = (key, value, on) => {
		s[key] = on ? s[key].concat([value]) : s[key].filter((entry) => entry !== value);
	};
	const active = () => FACETS.flatMap((facet) => s[facet.key].map((value) => ({ key: facet.key, value })));
	const values = (key) => Array.from(new Set(PRODUCTS.map((product) => product[key]))).sort();
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 md:grid-cols-[240px_1fr]" },
		el("aside", { class: "flex flex-col gap-4", "aria-label": "Filters" },
			el("div", { class: "flex items-center justify-between" },
				el("h2", { class: "font-semibold" }, "Filters"),
				Button({ variant: "ghost", size: "sm", disabled: () => active().length === 0, onclick: () => {
					s.brand = [];
					s.color = [];
				} }, "Clear all")),
			FACETS.map((facet) => [
				Separator(),
				Collapsible({ defaultOpen: true, class: "group/facet" },
					CollapsibleTrigger(el("button", { type: "button", class: "flex w-full items-center justify-between text-sm font-medium" },
						facet.label, I.ChevronDown({ class: "size-4 transition-transform group-data-[state=open]/facet:rotate-180" }))),
					CollapsibleContent(el("div", { class: "flex flex-col gap-2 pt-3" }, values(facet.key).map((value) => el("div", { class: "flex items-center gap-2" },
						Checkbox({ id: `filter-01-${facet.key}-${value}`, checked: () => s[facet.key].includes(value), onCheckedChange: (on) => toggle(facet.key, value, on === true) }),
						Label({ for: `filter-01-${facet.key}-${value}`, class: "flex-1 font-normal" }, value),
						el("span", { class: "text-xs text-muted-foreground tabular-nums" }, String(PRODUCTS.filter((product) => product[facet.key] === value).length)))))))
			]),
			Separator(),
			el("div", { class: "flex flex-col gap-3" },
				el("div", { class: "flex justify-between text-sm" }, el("span", { class: "font-medium" }, "Price"), el("span", { class: "text-muted-foreground tabular-nums" }, () => `$${s.price[0]}–$${s.price[1]}`)),
				Slider({ value: [s, "price"], min: 60, max: 270, step: 10, "aria-label": "Price range" }))),
		el("div", { class: "flex flex-col gap-4" },
			el("div", { class: "flex flex-wrap items-center gap-2" },
				el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => `${results().length} results`),
				list(active, (chip) => `${chip.key}:${chip.value}`, (chip) => Badge({ variant: "secondary", class: "gap-1" }, chip.value,
					el("button", { type: "button", "aria-label": `Remove ${chip.value}`, onclick: () => toggle(chip.key, chip.value, false) }, I.X({ class: "size-3" }))))),
			el("ul", { class: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" }, list(results, (product) => product.id, (product) => el("li", { class: "rounded-lg border p-4" },
				el("div", { class: "font-medium" }, product.name),
				el("div", { class: "text-sm text-muted-foreground" }, `${product.brand} · ${product.color}`),
				el("div", { class: "mt-2 text-sm font-medium tabular-nums" }, `$${product.price}`))))));
}
