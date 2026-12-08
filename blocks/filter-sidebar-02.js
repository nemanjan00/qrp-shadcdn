/**
 * @block filter-sidebar-02
 * @title Mobile filter drawer
 * @description On small screens filters open in a bottom drawer with sort and availability options and an apply button showing the result count.
 * @categories filter-sidebar, ecommerce, search, drawer
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger, Label, RadioGroup, RadioGroupItem, Switch } from "@nemanjan00/qrp-shadcdn";
import { SlidersHorizontal } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ SlidersHorizontal });
const TOTAL = 48;
const IN_STOCK = 31;
const SORTS = [["relevance", "Most relevant"], ["new", "Newest first"], ["price", "Lowest price"]];

export default function FilterSidebar02() {
	const s = state({ sort: "relevance", inStock: false, applied: "relevance · all items" });
	const count = () => (s.inStock ? IN_STOCK : TOTAL);
	return el("div", { class: "flex items-center justify-between gap-2 border-b px-4 py-3" },
		el("span", { class: "text-sm text-muted-foreground" }, () => s.applied),
		Drawer(
			DrawerTrigger(Button({ variant: "outline", size: "sm" }, I.SlidersHorizontal(), "Filter & sort")),
			DrawerContent(
				el("div", { class: "mx-auto w-full max-w-sm" },
					DrawerHeader(DrawerTitle("Filter & sort"), DrawerDescription("Narrow down the catalogue.")),
					el("div", { class: "flex flex-col gap-6 px-4" },
						RadioGroup({ value: [s, "sort"], "aria-label": "Sort" }, SORTS.map(([value, label]) => el("div", { class: "flex items-center gap-2" },
							RadioGroupItem({ value, id: `filter-02-${value}` }), Label({ for: `filter-02-${value}`, class: "font-normal" }, label)))),
						el("div", { class: "flex items-center justify-between" },
							Label({ for: "filter-02-stock" }, "In stock only"),
							Switch({ id: "filter-02-stock", checked: [s, "inStock"] }))),
					DrawerFooter(
						DrawerClose(Button({ onclick: () => {
							s.applied = `${s.sort} · ${s.inStock ? "in stock" : "all items"}`;
						} }, () => `Show ${count()} results`)),
						DrawerClose(Button({ variant: "outline" }, "Cancel")))))));
}
