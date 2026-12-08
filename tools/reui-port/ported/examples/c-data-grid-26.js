// Ported from ReUI's c-data-grid-26 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridPagination, DataGridScrollArea, DataGridTable, DataGridTableFootRow, DataGridTableFootRowCell, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Download } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const demoData = [{
	id: "1",
	name: "Alex Johnson",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	status: "Active",
	balance: 5143.03,
	transactions: 48
}, {
	id: "2",
	name: "Sarah Chen",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	balance: 4321.87,
	transactions: 31
}, {
	id: "3",
	name: "Michael Rodriguez",
	avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
	status: "Blocked",
	balance: 7654.98,
	transactions: 67
}, {
	id: "4",
	name: "Emma Wilson",
	avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	balance: 3456.45,
	transactions: 22
}, {
	id: "5",
	name: "David Kim",
	avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	status: "Active",
	balance: 9876.54,
	transactions: 93
}, {
	id: "6",
	name: "Aron Thompson",
	avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
	status: "Pending",
	balance: 6214.22,
	transactions: 55
}, {
	id: "7",
	name: "James Brown",
	avatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	balance: 5321.77,
	transactions: 40
}, {
	id: "8",
	name: "Maria Garcia",
	avatar: "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=96&h=96&dpr=2&q=80",
	status: "Blocked",
	balance: 8452.39,
	transactions: 74
}, {
	id: "9",
	name: "Nick Johnson",
	avatar: "https://images.unsplash.com/photo-1485206412256-701ccc5b93ca?w=96&h=96&dpr=2&q=80",
	status: "Pending",
	balance: 7345.1,
	transactions: 61
}, {
	id: "10",
	name: "Liam Thompson",
	avatar: "https://images.unsplash.com/photo-1542595913-85d69b0edbaf?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	balance: 5214.88,
	transactions: 37
}];
export default function Pattern() {
	const aggregates = (() => {
		const n = demoData.length;
		const balances = demoData.map(r => r.balance);
		const txns = demoData.map(r => r.transactions);
		return {
			avgBalance: balances.reduce((a, b) => a + b, 0) / n,
			minBalance: Math.min(...balances),
			maxBalance: Math.max(...balances),
			avgTxns: Math.round(txns.reduce((a, b) => a + b, 0) / n),
			minTxns: Math.min(...txns),
			maxTxns: Math.max(...txns)
		};
	})();
	const fmt = n => "$" + n.toLocaleString("en-US", {
		minimumFractionDigits: 2
	});
	const columns = (() => [{
		accessorKey: "name",
		id: "name",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "User",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => el("div", {
			class: "flex items-center gap-3"
		}, Avatar({
			class: "size-8"
		}, AvatarImage({
			src: row.original.avatar,
			alt: row.original.name
		}), AvatarFallback(row.original.name.split(" ").map(n => n[0]).join(""))), el("div", {
			class: "text-foreground font-medium"
		}, row.original.name)),
		minSize: 200,
		meta: {
			autoSize: true
		},
		enableSorting: true,
		enableHiding: false,
		enableResizing: true
	}, {
		accessorKey: "status",
		id: "status",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Status",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => {
			const s = row.original.status;
			if (s === "Active") return Badge({
				variant: "success-outline"
			}, "Active");
			if (s === "Blocked") return Badge({
				variant: "destructive-outline"
			}, "Blocked");
			if (s === "Inactive") return Badge({
				variant: "info-outline"
			}, "Inactive");
			return Badge({
				variant: "warning-outline"
			}, "Pending");
		},
		size: 150,
		enableSorting: true,
		enableHiding: true,
		enableResizing: true
	}, {
		accessorKey: "balance",
		id: "balance",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Balance",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => el("div", {
			class: "text-foreground font-medium tabular-nums"
		}, fmt(row.original.balance)),
		size: 150,
		enableSorting: true,
		enableHiding: true,
		enableResizing: true
	}, {
		accessorKey: "transactions",
		id: "transactions",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Transactions",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => el("div", {
			class: "text-foreground font-medium tabular-nums"
		}, row.original.transactions),
		size: 150,
		enableSorting: true,
		enableHiding: true,
		enableResizing: true
	}])();
	const s = state({
		pagination: {
			pageIndex: 0,
			pageSize: 5
		},
		sorting: [{
			id: "name",
			desc: false
		}],
		columnOrder: columns.map(c => c.id)
	});
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: demoData,
		pageCount: () => Math.ceil(demoData.length / s.pagination.pageSize),
		getRowId: row => row.id,
		state: {
			pagination: [s, "pagination"],
			sorting: [s, "sorting"],
			columnOrder: [s, "columnOrder"]
		}
	});
	// Built inside the grid.
	const footer = () => DataGridTableFootRow(DataGridTableFootRowCell({
		colspan: 2
	}, el("div", {
		class: "flex flex-col gap-0.5"
	}, el("span", {
		class: "text-muted-foreground"
	}, "Summary"), el("span", {
		class: "text-foreground font-medium"
	}, "Across all members"), el("span", {
		class: "text-muted-foreground tabular-nums"
	}, demoData.length, " members"))), DataGridTableFootRowCell(el("div", {
		class: "flex flex-col gap-0.5"
	}, el("span", {
		class: "text-muted-foreground"
	}, "Avg"), el("span", {
		class: "tabular-nums"
	}, fmt(aggregates.avgBalance)), el("span", {
		class: "text-muted-foreground tabular-nums"
	}, fmt(aggregates.minBalance), " - ", fmt(aggregates.maxBalance)))), DataGridTableFootRowCell(el("div", {
		class: "flex flex-col gap-0.5"
	}, el("span", {
		class: "text-muted-foreground"
	}, "Avg"), el("span", {
		class: "tabular-nums"
	}, aggregates.avgTxns), el("span", {
		class: "text-muted-foreground tabular-nums"
	}, aggregates.minTxns, " - ", aggregates.maxTxns))));
	return DataGrid({
		table: table,
		recordCount: demoData.length,
		tableLayout: {
			columnsPinnable: true,
			columnsResizable: true,
			columnsVisibility: true
		}
	}, () => Card({
		class: "w-full gap-0 p-0"
	}, CardHeader({
		class: "flex items-center justify-between gap-3 px-4 py-2"
	}, CardTitle({
		class: "text-sm font-medium"
	}, "Column Aggregates"), CardAction(Button({
		variant: "outline",
		size: "sm"
	}, lucideIcon("download", Download, {}), "Export"))), CardContent({
		class: "border-y px-0"
	}, DataGridScrollArea(DataGridTable({
		footerContent: footer
	}))), CardFooter({
		class: "border-none bg-transparent! px-3.5 py-2"
	}, DataGridPagination())));
}
