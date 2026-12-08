/**
 * @block data-grid-filtering-02
 * @title Faceted column filters
 * @description A DataGrid with ReUI column-filter popovers on the header for category and region, plus a numeric range filter on revenue.
 * @categories data-grid-filtering, data-grid, analytics
 */
import { el, state } from "@nemanjan00/qrp";
import { Label, Slider } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridColumnFilter, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const CATEGORIES = ["Hardware", "Software", "Services"];
const REGIONS = ["EMEA", "Americas", "APAC"];
const DEALS = Array.from({ length: 14 }, (_, index) => ({
	id: `d${index}`, deal: `Deal ${String(index + 1).padStart(2, "0")}`, category: CATEGORIES[index % 3], region: REGIONS[(index * 2) % 3], revenue: 4 + ((index * 23) % 80)
}));
const options = (values) => values.map((value) => ({ label: value, value }));

export default function DataGridFiltering02() {
	const s = state({ columnFilters: [], min: 0 });
	const rows = () => DEALS.filter((row) => row.revenue >= s.min);
	const columns = [
		{ accessorKey: "deal", header: "Deal", size: 120 },
		{ accessorKey: "category", header: ({ column }) => DataGridColumnFilter({ column, title: "Category", options: options(CATEGORIES) }), filterFn: "arrIncludesSome", size: 160 },
		{ accessorKey: "region", header: ({ column }) => DataGridColumnFilter({ column, title: "Region", options: options(REGIONS) }), filterFn: "arrIncludesSome", size: 150 },
		{ accessorKey: "revenue", header: "Revenue (k$)", cell: (info) => el("span", { class: "block text-right tabular-nums" }, String(info.getValue())), size: 120 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: rows, getRowId: (row) => row.id, manualPagination: true, state: { columnFilters: [s, "columnFilters"] } });
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex max-w-sm flex-col gap-2" },
			Label(() => `Minimum revenue: ${s.min}k$`),
			Slider({ value: [s, "min"], min: 0, max: 80, step: 5, "aria-label": "Minimum revenue" })),
		DataGrid({ table, recordCount: () => rows().length }, () => DataGridContainer(DataGridScrollArea(DataGridTable()))));
}
