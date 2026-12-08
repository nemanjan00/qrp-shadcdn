// Ported from ReUI's c-data-grid-27 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardContent, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridScrollArea, DataGridTableVirtual, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { RefreshCw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const avatars = ["https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80"];
const names = ["Alex Johnson", "Sarah Chen", "Michael Rodriguez", "Emma Wilson", "David Kim", "Aron Thompson", "James Brown", "Maria Garcia", "Nick Johnson", "Liam Thompson"];
const departments = ["Engineering", "Marketing", "Design", "Sales", "Finance", "Operations", "Legal", "Support"];
const statuses = ["Active", "Inactive", "Pending"];
function generateData(count) {
	return Array.from({
		length: count
	}, (_, i) => ({
		id: String(i + 1),
		name: names[i % names.length],
		avatar: avatars[i % avatars.length],
		department: departments[i % departments.length],
		status: statuses[i % statuses.length],
		balance: Math.round((Math.random() * 9000 + 1000) * 100) / 100
	}));
}
const allData = generateData(200);
export default function Pattern() {
	const s = state({
		sorting: []
	});
	const columns = (() => [{
		accessorKey: "id",
		id: "id",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "#",
			column: column
		}),
		cell: ({
			row
		}) => el("span", {
			class: "text-muted-foreground tabular-nums"
		}, row.original.id),
		size: 70,
		enableSorting: false
	}, {
		accessorKey: "name",
		id: "name",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "User",
			column: column
		}),
		cell: ({
			row
		}) => el("div", {
			class: "flex items-center gap-3"
		}, Avatar({
			class: "size-7"
		}, AvatarImage({
			src: row.original.avatar,
			alt: row.original.name
		}), AvatarFallback(row.original.name.split(" ").map(n => n[0]).join(""))), el("span", {
			class: "text-foreground font-medium"
		}, row.original.name)),
		minSize: 150,
		meta: {
			autoSize: true
		},
		enableSorting: true
	}, {
		accessorKey: "department",
		id: "department",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Department",
			column: column
		}),
		cell: ({
			row
		}) => row.original.department,
		size: 150,
		enableSorting: true
	}, {
		accessorKey: "status",
		id: "status",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Status",
			column: column
		}),
		cell: ({
			row
		}) => {
			const s = row.original.status;
			if (s === "Active") return Badge({
				variant: "success-outline"
			}, "Active");
			if (s === "Inactive") return Badge({
				variant: "info-outline"
			}, "Inactive");
			return Badge({
				variant: "warning-outline"
			}, "Pending");
		},
		size: 120,
		enableSorting: true
	}, {
		accessorKey: "balance",
		id: "balance",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Balance",
			column: column
		}),
		cell: ({
			row
		}) => el("span", {
			class: "tabular-nums"
		}, "$", row.original.balance.toLocaleString("en-US", {
			minimumFractionDigits: 2
		})),
		size: 140,
		enableSorting: true,
		enableResizing: true
	}])();
	const table = useDataGridTable({
		features: dataGridFeatures,
		// No pagination row model on v8, so every row rendered. The shared
		// bundle registers one, and manualPagination is v9's way to say the
		// data is already the page - it keeps the pagination APIs while
		// leaving the rows unsliced.
		manualPagination: true,
		columns,
		data: allData,
		getRowId: row => row.id,
		state: {
			sorting: [s, "sorting"]
		}
	});
	return DataGrid({
		table: table,
		recordCount: allData.length,
		tableLayout: {
			columnsResizable: true,
			headerSticky: true
		},
		tableClassNames: {
			headerSticky: "sticky top-0 z-10 bg-muted/90 backdrop-blur-xs"
		}
	}, () => Card({
		class: "w-full gap-0 p-0"
	}, CardHeader({
		class: "flex items-center justify-between gap-3 px-4 py-2"
	}, CardTitle({
		class: "text-sm font-medium"
	}, "Virtualized Directory"), CardAction(Button({
		variant: "outline",
		size: "sm"
	}, lucideIcon("refresh-cw", RefreshCw, {}), "Refresh"))), CardContent({
		class: "border-t p-0"
	}, DataGridScrollArea({
		class: "h-[480px]"
	}, DataGridTableVirtual({
		estimateSize: 49
	})))));
}
