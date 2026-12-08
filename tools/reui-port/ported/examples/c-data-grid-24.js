// Ported from ReUI's c-data-grid-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardContent, CardFooter, CardHeader, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, toast, uid } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridPagination, DataGridScrollArea, DataGridTable, DataGridTableFootRow, DataGridTableFootRowCell, DataGridTableRowSelect, DataGridTableRowSelectAll, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Download, MoreHorizontal, Table } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const demoData = [{
	id: "1",
	name: "Alex Johnson",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	role: "CEO",
	status: "Active",
	balance: 5143.03
}, {
	id: "2",
	name: "Sarah Chen",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	role: "CTO",
	status: "Inactive",
	balance: 4321.87
}, {
	id: "3",
	name: "Michael Rodriguez",
	avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
	role: "Designer",
	status: "Blocked",
	balance: 7654.98
}, {
	id: "4",
	name: "Emma Wilson",
	avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
	role: "Developer",
	status: "Inactive",
	balance: 3456.45
}, {
	id: "5",
	name: "David Kim",
	avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	role: "Lawyer",
	status: "Active",
	balance: 9876.54
}, {
	id: "6",
	name: "Aron Thompson",
	avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
	role: "Director",
	status: "Pending",
	balance: 6214.22
}, {
	id: "7",
	name: "James Brown",
	avatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80",
	role: "Product Manager",
	status: "Inactive",
	balance: 5321.77
}, {
	id: "8",
	name: "Maria Garcia",
	avatar: "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=96&h=96&dpr=2&q=80",
	role: "Marketing Lead",
	status: "Blocked",
	balance: 8452.39
}, {
	id: "9",
	name: "Nick Johnson",
	avatar: "https://images.unsplash.com/photo-1485206412256-701ccc5b93ca?w=96&h=96&dpr=2&q=80",
	role: "Data Scientist",
	status: "Pending",
	balance: 7345.1
}, {
	id: "10",
	name: "Liam Thompson",
	avatar: "https://images.unsplash.com/photo-1542595913-85d69b0edbaf?w=96&h=96&dpr=2&q=80",
	role: "Engineer",
	status: "Inactive",
	balance: 5214.88
}];
function ActionsCell({
	row
}) {
	const copyToClipboard = value => navigator.clipboard?.writeText && navigator.clipboard.writeText(value);
	const handleCopyId = () => {
		copyToClipboard(row.original.id);
		toast.success("Employee ID copied", {
			description: row.original.id
		});
	};
	return DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger",
		id: uid("row-actions")
	}, Button({
		class: "size-7",
		size: "icon",
		variant: "ghost"
	}, lucideIcon("more-horizontal", MoreHorizontal, {}))), DropdownMenuContent({
		side: "bottom",
		align: "start"
	}, DropdownMenuItem({
		onclick: () => {}
	}, "Edit"), DropdownMenuItem({
		onclick: handleCopyId
	}, "Copy ID"), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive",
		onclick: () => {}
	}, "Delete")));
}
export default function Pattern() {
	const totalBalance = (() => demoData.reduce((sum, row) => sum + row.balance, 0))();
	const columns = (() => [{
		accessorKey: "id",
		id: "id",
		header: () => DataGridTableRowSelectAll(),
		cell: ({
			row
		}) => DataGridTableRowSelect({
			row: row
		}),
		enableSorting: false,
		size: 35,
		enableResizing: false
	}, {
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
		accessorKey: "role",
		id: "role",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Role",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => el("div", {
			class: "text-foreground font-medium"
		}, row.original.role),
		size: 150,
		enableSorting: true,
		enableHiding: true,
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
		size: 110,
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
		}, "$", row.original.balance.toLocaleString("en-US", {
			minimumFractionDigits: 2
		})),
		size: 130,
		enableSorting: true,
		enableHiding: true,
		enableResizing: true
	}, {
		id: "actions",
		header: "",
		cell: ({
			row
		}) => ActionsCell({
			row: row
		}),
		size: 60,
		enableSorting: false,
		enableHiding: false,
		enableResizing: false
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
	// Built inside the grid and rebuilt when the visible columns change.
	const footer = () => {
		const visibleCount = table.getVisibleLeafColumns().length;
		return DataGridTableFootRow(DataGridTableFootRowCell({
			colspan: visibleCount - 2
		}, el("span", {
			class: "text-muted-foreground"
		}, "Total balance")), DataGridTableFootRowCell({
			class: "font-bold tabular-nums"
		}, "$", totalBalance.toLocaleString("en-US", {
			minimumFractionDigits: 2
		})), DataGridTableFootRowCell());
	};
	return DataGrid({
		table: table,
		recordCount: demoData.length,
		tableLayout: {
			columnsPinnable: true,
			columnsResizable: true,
			columnsVisibility: true
		}
	}, () => Card({
		class: "w-full gap-0 py-0"
	}, CardHeader({
		class: "flex items-center justify-between px-3.5 py-2"
	}, el("div", {
		class: "flex items-center gap-2"
	}, lucideIcon("table", Table, {
		class: "text-muted-foreground size-4"
	}), el("span", {
		class: "text-foreground text-sm font-medium"
	}, "Employee Balances")), CardAction(Button({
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
