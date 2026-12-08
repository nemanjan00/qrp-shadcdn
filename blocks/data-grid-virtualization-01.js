/**
 * @block data-grid-virtualization-01
 * @title 10,000-row log grid
 * @description A virtualized DataGrid of 10k log events: only visible rows render, with sticky headers, a level badge and monospace messages.
 * @categories data-grid-virtualization, data-grid, devops
 */
import { el } from "@nemanjan00/qrp";
import { Badge } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTableVirtual, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const LEVELS = ["info", "info", "info", "warn", "error"];
const MESSAGES = ["GET /api/orders 200", "cache miss orders:list", "slow query 812ms", "retrying webhook delivery", "POST /api/login 401"];
const START = Date.UTC(2026, 0, 15, 9, 0, 0);
const ROWS = Array.from({ length: 10000 }, (_, index) => ({
	id: String(index),
	time: new Date(START + index * 1370).toISOString().slice(11, 19),
	level: LEVELS[(index * 7) % LEVELS.length],
	service: ["api", "worker", "auth"][index % 3],
	message: MESSAGES[(index * 3) % MESSAGES.length]
}));
const VARIANT = { info: "secondary", warn: "warning-light", error: "destructive-light" };

export default function DataGridVirtualization01() {
	const columns = [
		{ accessorKey: "time", header: "Time", cell: (info) => el("span", { class: "font-mono text-xs tabular-nums" }, info.getValue()), size: 100 },
		{ accessorKey: "level", header: "Level", cell: (info) => Badge({ variant: VARIANT[info.getValue()] }, info.getValue()), size: 90 },
		{ accessorKey: "service", header: "Service", size: 90 },
		{ accessorKey: "message", header: "Message", cell: (info) => el("span", { class: "font-mono text-xs" }, info.getValue()), size: 320 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: ROWS, getRowId: (row) => row.id, manualPagination: true });
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-2 px-4 py-8" },
		el("p", { class: "text-sm text-muted-foreground" }, `${ROWS.length.toLocaleString("en-US")} events · scroll to browse`),
		DataGrid({ table, recordCount: ROWS.length, tableLayout: { headerSticky: true } },
			() => DataGridContainer(DataGridScrollArea({ class: "h-[420px]" }, DataGridTableVirtual({ estimateSize: 37 })))));
}
