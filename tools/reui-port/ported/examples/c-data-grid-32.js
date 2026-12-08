// Ported from ReUI's c-data-grid-32 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridColumnHeader, DataGridContainer, DataGridScrollArea, DataGridTableVirtual, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { ChevronLeft, ChevronRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const METRIC_COLUMN_COUNT = 36;
const ROW_COUNT = 1000;
const COLUMN_JUMP_SIZE = 8;
const METRIC_IDS = Array.from({
	length: METRIC_COLUMN_COUNT
}, (_, metricIndex) => `metric-${metricIndex + 1}`);
const COLUMN_IDS = ["id", "name", ...METRIC_IDS, "total"];
const columnVirtualizerOptions = {
	enabled: true,
	overscan: 3
};
const numberFormatter = new Intl.NumberFormat("en-US");
const PEOPLE = [{
	name: "Alex Johnson",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	initials: "AJ"
}, {
	name: "Sarah Chen",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	initials: "SC"
}, {
	name: "Michael Rodriguez",
	avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
	initials: "MR"
}, {
	name: "Emma Wilson",
	avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
	initials: "EW"
}, {
	name: "David Kim",
	avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	initials: "DK"
}, {
	name: "Aron Thompson",
	avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
	initials: "AT"
}, {
	name: "James Brown",
	avatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80",
	initials: "JB"
}, {
	name: "Maria Garcia",
	avatar: "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=96&h=96&dpr=2&q=80",
	initials: "MG"
}, {
	name: "Nick Johnson",
	avatar: "https://images.unsplash.com/photo-1485206412256-701ccc5b93ca?w=96&h=96&dpr=2&q=80",
	initials: "NJ"
}, {
	name: "Liam Thompson",
	avatar: "https://images.unsplash.com/photo-1542595913-85d69b0edbaf?w=96&h=96&dpr=2&q=80",
	initials: "LT"
}];

// Deterministic pseudo-data: the same grid on every load, no Math.random.
function generateData(count) {
	return Array.from({
		length: count
	}, (_, rowIndex) => {
		const metrics = Array.from({
			length: METRIC_COLUMN_COUNT
		}, (_, metricIndex) => 100 + (rowIndex * 37 + metricIndex * 19) % 900);
		return {
			id: String(rowIndex + 1),
			person: PEOPLE[rowIndex % PEOPLE.length],
			metrics,
			total: metrics.reduce((sum, value) => sum + value, 0)
		};
	});
}
const allData = generateData(ROW_COUNT);
export default function Pattern() {
	const s = state({ targetMetricIndex: 0 });
	const metricColumns = Array.from({ length: METRIC_COLUMN_COUNT }, (_, metricIndex) => {
		const metricLabel = `Metric ${String(metricIndex + 1).padStart(2, "0")}`;

		return {
			id: METRIC_IDS[metricIndex],
			accessorFn: (row) => row.metrics[metricIndex],
			header: ({ column }) => DataGridColumnHeader({ title: metricLabel, column }),
			cell: ({ row }) => el("span", { class: "block text-right font-mono tabular-nums" }, numberFormatter.format(row.original.metrics[metricIndex])),
			size: 124
		};
	});
	const columns = [{
		accessorKey: "id",
		id: "id",
		header: ({ column }) => DataGridColumnHeader({ title: "#", column }),
		cell: ({ row }) => el("span", { class: "text-muted-foreground tabular-nums" }, row.original.id),
		size: 72,
		enableSorting: false,
		enableHiding: false
	}, {
		id: "name",
		accessorFn: (row) => row.person.name,
		header: ({ column }) => DataGridColumnHeader({ title: "Team member", column }),
		cell: ({ row }) => el("div", { class: "flex items-center gap-2" },
			Avatar({ class: "size-6" },
				AvatarImage({ src: row.original.person.avatar, alt: row.original.person.name }),
				AvatarFallback({ class: "text-[10px]" }, row.original.person.initials)),
			el("span", { class: "text-foreground truncate font-medium" }, row.original.person.name)),
		size: 190,
		enableHiding: false
	}, ...metricColumns, {
		accessorKey: "total",
		id: "total",
		header: ({ column }) => DataGridColumnHeader({ title: "Total", column }),
		cell: ({ row }) => el("span", { class: "block text-right font-medium tabular-nums" }, numberFormatter.format(row.original.total)),
		size: 132,
		enableHiding: false
	}];
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: allData,
		enableColumnPinning: true,
		getRowId: (row) => row.id,
		initialState: { sorting: [], columnPinning: { start: ["id", "name"], end: ["total"] } },
		// The whole set is already client-side: without this, the paginated
		// row model would clip the virtual grid to one page.
		manualPagination: true
	});

	// The jump scrolls by CENTER column index; a pinned metric is already in view.
	const centerMetricIndex = () => {
		const pinning = table.atoms.columnPinning.get();

		return COLUMN_IDS.filter((id) => !(pinning.start || []).includes(id) && !(pinning.end || []).includes(id))
			.indexOf(METRIC_IDS[s.targetMetricIndex]);
	};

	return DataGrid({
		table,
		recordCount: allData.length,
		tableLayout: { width: "fixed", dense: true, columnsPinnable: true, columnsResizable: true, headerSticky: true },
		tableClassNames: { headerSticky: "sticky top-0 z-40 bg-muted/90 backdrop-blur-xs" }
	}, () => Card({ class: "w-full gap-3 overflow-hidden py-3.5 pb-0" },
		CardHeader({ class: "items-center px-3.5" },
			CardTitle("Performance Matrix"),
			CardAction({ class: "flex items-center gap-2" },
				el("span", { class: "text-muted-foreground hidden text-xs tabular-nums sm:inline" },
					"Metric ", () => String(s.targetMetricIndex + 1).padStart(2, "0"), " of", " ", METRIC_COLUMN_COUNT),
				Button({
					"aria-label": "Show previous metric columns",
					title: "Show previous metric columns",
					class: "size-8",
					disabled: () => s.targetMetricIndex === 0,
					size: "icon",
					variant: "outline",
					onclick: () => {
						s.targetMetricIndex = Math.max(0, s.targetMetricIndex - COLUMN_JUMP_SIZE);
					}
				}, lucideIcon("chevron-left", ChevronLeft, { "aria-hidden": "true" })),
				Button({
					"aria-label": "Show next metric columns",
					title: "Show next metric columns",
					class: "size-8",
					disabled: () => s.targetMetricIndex === METRIC_COLUMN_COUNT - 1,
					size: "icon",
					variant: "outline",
					onclick: () => {
						s.targetMetricIndex = Math.min(METRIC_COLUMN_COUNT - 1, s.targetMetricIndex + COLUMN_JUMP_SIZE);
					}
				}, lucideIcon("chevron-right", ChevronRight, { "aria-hidden": "true" })))),
		DataGridContainer({ class: "border-t" },
			DataGridScrollArea({ class: "h-[480px]" },
				DataGridTableVirtual({
					estimateSize: 41,
					overscan: 8,
					columnVirtualizerOptions,
					scrollBehavior: "smooth",
					scrollToColumnAlign: "center",
					scrollToColumnIndex: () => {
						const index = centerMetricIndex();

						return index >= 0 ? index : undefined;
					}
				})))));
}
