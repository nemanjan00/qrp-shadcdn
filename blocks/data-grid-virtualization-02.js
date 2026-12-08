/**
 * @block data-grid-virtualization-02
 * @title Virtual product catalogue
 * @description A virtualized DataGrid of 5,000 products with a live search that filters the full set instantly and keeps scrolling smooth.
 * @categories data-grid-virtualization, data-grid, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Input } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTableVirtual, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const ADJECTIVES = ["Compact", "Classic", "Travel", "Studio", "Outdoor", "Mini", "Pro"];
const NOUNS = ["lamp", "kettle", "backpack", "chair", "speaker", "notebook", "jacket", "bottle"];
const PRODUCTS = Array.from({ length: 5000 }, (_, index) => ({
	id: String(index),
	sku: `P-${String(index + 1).padStart(5, "0")}`,
	name: `${ADJECTIVES[index % ADJECTIVES.length]} ${NOUNS[(index * 3) % NOUNS.length]}`,
	price: 9 + ((index * 37) % 290)
}));

export default function DataGridVirtualization02() {
	const s = state({ query: "" });
	const rows = () => {
		const query = s.query.trim().toLowerCase();
		return query ? PRODUCTS.filter((product) => product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query)) : PRODUCTS;
	};
	const columns = [
		{ accessorKey: "sku", header: "SKU", cell: (info) => el("span", { class: "font-mono text-xs" }, info.getValue()), size: 110 },
		{ accessorKey: "name", header: "Product", size: 240 },
		{ accessorKey: "price", header: "Price", cell: (info) => el("span", { class: "block text-right tabular-nums" }, `$${info.getValue()}`), size: 90 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: rows, getRowId: (row) => row.id, manualPagination: true });
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex items-center justify-between gap-3" },
			Input({ type: "search", placeholder: "Search 5,000 products", "aria-label": "Search products", class: "max-w-xs", bind: [s, "query"] }),
			el("span", { class: "text-sm text-muted-foreground tabular-nums", "aria-live": "polite" }, () => `${rows().length.toLocaleString("en-US")} results`)),
		DataGrid({ table, recordCount: () => rows().length, tableLayout: { headerSticky: true } },
			() => DataGridContainer(DataGridScrollArea({ class: "h-[400px]" }, DataGridTableVirtual({ estimateSize: 37 })))));
}
