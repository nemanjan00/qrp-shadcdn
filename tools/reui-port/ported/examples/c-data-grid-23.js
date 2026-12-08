// Ported from ReUI's c-data-grid-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Label, Popover, PopoverContent, PopoverTrigger, toast, uid } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridPagination, DataGridScrollArea, DataGridTable, DataGridTableRowSelect, DataGridTableRowSelectAll, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Frame, FrameFooter, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Funnel, MoreHorizontal, Search, UserPlus, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const demoData = [{
	id: "1",
	name: "Alex Johnson",
	availability: "online",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	status: "Active",
	flag: "us",
	email: "alex@apple.com",
	company: "Apple",
	role: "CEO",
	joined: "Jan, 2024",
	location: "United States",
	balance: 5143.03
}, {
	id: "2",
	name: "Sarah Chen",
	availability: "away",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	flag: "gb",
	email: "sarah@openai.com",
	company: "OpenAI",
	role: "CTO",
	joined: "Mar, 2023",
	location: "United Kingdom",
	balance: 4321.87
}, {
	id: "3",
	name: "Michael Rodriguez",
	availability: "busy",
	avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
	status: "Blocked",
	flag: "ca",
	email: "michael@meta.com",
	company: "Meta",
	role: "Designer",
	joined: "Jun, 2022",
	location: "Canada",
	balance: 7654.98
}, {
	id: "4",
	name: "Emma Wilson",
	availability: "offline",
	avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	flag: "au",
	email: "emma@tesla.com",
	company: "Tesla",
	role: "Developer",
	joined: "Sep, 2024",
	location: "Australia",
	balance: 3456.45
}, {
	id: "5",
	name: "David Kim",
	availability: "online",
	avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	status: "Active",
	flag: "de",
	email: "david@sap.com",
	company: "SAP",
	role: "Lawyer",
	joined: "Nov, 2023",
	location: "Germany",
	balance: 9876.54
}, {
	id: "6",
	name: "Aron Thompson",
	availability: "away",
	avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
	status: "Pending",
	flag: "my",
	email: "aron@keenthemes.com",
	company: "Keenthemes",
	role: "Director",
	joined: "Feb, 2022",
	location: "Malaysia",
	balance: 6214.22
}, {
	id: "7",
	name: "James Brown",
	availability: "busy",
	avatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	flag: "es",
	email: "james@bbva.es",
	company: "BBVA",
	role: "Product Manager",
	joined: "Aug, 2024",
	location: "Spain",
	balance: 5321.77
}, {
	id: "8",
	name: "Maria Garcia",
	availability: "offline",
	avatar: "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=96&h=96&dpr=2&q=80",
	status: "Blocked",
	flag: "jp",
	email: "maria@sony.jp",
	company: "Sony",
	role: "Marketing Lead",
	joined: "Dec, 2023",
	location: "Japan",
	balance: 8452.39
}, {
	id: "9",
	name: "Nick Johnson",
	availability: "online",
	avatar: "https://images.unsplash.com/photo-1485206412256-701ccc5b93ca?w=96&h=96&dpr=2&q=80",
	status: "Pending",
	flag: "fr",
	email: "nick@lvmh.fr",
	company: "LVMH",
	role: "Data Scientist",
	joined: "Apr, 2022",
	location: "France",
	balance: 7345.1
}, {
	id: "10",
	name: "Liam Thompson",
	availability: "away",
	avatar: "https://images.unsplash.com/photo-1542595913-85d69b0edbaf?w=96&h=96&dpr=2&q=80",
	status: "Inactive",
	flag: "it",
	email: "liam@eni.it",
	company: "ENI",
	role: "Engineer",
	joined: "Jul, 2024",
	location: "Italy",
	balance: 5214.88
}, {
	id: "11",
	name: "Alex Johnson",
	availability: "busy",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	status: "Blocked",
	flag: "br",
	email: "alex@vale.br",
	company: "Vale",
	role: "Software Engineer",
	joined: "May, 2023",
	location: "Brazil",
	balance: 9421.5
}, {
	id: "12",
	name: "Sarah Chen",
	availability: "offline",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	status: "Active",
	flag: "in",
	email: "sarah@tata.in",
	company: "Tata",
	role: "Sales Manager",
	joined: "Oct, 2024",
	location: "India",
	balance: 4521.67
}];
function ActionsCell({
	row
}) {
	const copyToClipboard = value => navigator.clipboard?.writeText && navigator.clipboard.writeText(value);
	const handleCopyId = () => {
		copyToClipboard(row.original.id);
		toast.success("Employee ID successfully copied", {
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
	const s = state({
		pagination: {
			pageIndex: 0,
			pageSize: 5
		},
		sorting: [{
			id: "name",
			desc: true
		}],
		searchQuery: "",
		selectedStatuses: [],
		columnOrder: []
	});
	const filteredData = () => {
		return demoData.filter(item => {
			// Filter by status
			const matchesStatus = !s.selectedStatuses?.length || s.selectedStatuses.includes(item.status);

			// Filter by search query (case-insensitive)
			const searchLower = s.searchQuery.toLowerCase();
			const matchesSearch = !s.searchQuery || Object.values(item).join(" ") // Combine all fields into a single string
				.toLowerCase().includes(searchLower);
			return matchesStatus && matchesSearch;
		});
	};
	const statusCounts = () => {
		return demoData.reduce((acc, item) => {
			acc[item.status] = (acc[item.status] || 0) + 1;
			return acc;
		}, {});
	};
	const handleStatusChange = (checked, value) => {
		s.selectedStatuses = ((prev = [] // Default to an empty array
		) => checked ? [...prev, value] : prev.filter(v => v !== value))(s.selectedStatuses);
	};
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
		meta: {
			headerClassName: "",
			cellClassName: ""
		},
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
		}) => {
			return el("div", {
				class: "flex items-center gap-3"
			}, Avatar({
				class: "size-8"
			}, AvatarImage({
				src: row.original.avatar,
				alt: row.original.name
			}), AvatarFallback(row.original.name.split(" ").map(n => n[0]).join(""))), el("div", {
				class: "space-y-px"
			}, el("div", {
				class: "text-foreground font-medium"
			}, row.original.name), el("div", {
				class: "text-muted-foreground"
			}, row.original.email)));
		},
		size: 260,
		meta: {
			autoSize: true
		},
		enableSorting: true,
		enableHiding: false,
		enableResizing: true
	}, {
		accessorKey: "location",
		id: "location",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Location",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => {
			return el("div", {
				class: "flex items-center gap-1.5"
			}, el("img", {
				src: `https://flagcdn.com/${row.original.flag.toLowerCase()}.svg`,
				alt: row.original.flag,
				class: "size-4 rounded-full object-cover"
			}), el("div", {
				class: "text-foreground min-w-0 truncate font-medium"
			}, row.original.location));
		},
		size: 150,
		meta: {
			headerClassName: "",
			cellClassName: "text-start"
		},
		enableSorting: true,
		enableHiding: true,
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
		}) => {
			return el("div", {
				class: "text-foreground font-medium"
			}, row.original.role);
		},
		size: 150,
		enableSorting: true,
		enableHiding: true,
		enableResizing: true
	}, {
		accessorKey: "joined",
		id: "joined",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Joined",
			visibility: true,
			column: column
		}),
		cell: ({
			row
		}) => {
			return el("div", {
				class: "text-foreground font-medium"
			}, row.original.joined);
		},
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
			const status = row.original.status;
			if (status == "Active") {
				return Badge({
					variant: "success-outline"
				}, "Approved");
			} else if (status == "Blocked") {
				return Badge({
					variant: "destructive-outline"
				}, "Blocked");
			} else if (status == "Inactive") {
				return Badge({
					variant: "info-outline"
				}, "Inactive");
			} else {
				return Badge({
					variant: "warning-outline"
				}, "Pending");
			}
		},
		size: 100,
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
	s.columnOrder = columns.map((column) => column.id);
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: () => filteredData(),
		pageCount: () => Math.ceil((filteredData().length || 0) / s.pagination.pageSize),
		getRowId: row => row.id,
		state: {
			pagination: [s, "pagination"],
			sorting: [s, "sorting"],
			columnOrder: [s, "columnOrder"]
		}
	});
	return DataGrid({
		table: table,
		recordCount: () => filteredData().length,
		tableLayout: {
			columnsPinnable: true,
			columnsResizable: false,
			columnsMovable: true,
			columnsVisibility: true
		}
	}, () => Frame({
		class: "w-full",
		stacked: true,
		dense: true
	}, FrameHeader({
		class: "flex w-full flex-row flex-wrap items-center justify-between gap-3"
	}, FrameTitle("Team members"), el("div", {
		class: "flex items-center gap-2.5"
	}, InputGroup({
		class: "bg-background w-48"
	}, InputGroupAddon({
		align: "inline-start"
	}, lucideIcon("search", Search, {})), InputGroupInput({
		placeholder: "Search...",
		value: () => s.searchQuery,
		oninput: e => s.searchQuery = e.target.value
	}), () => s.searchQuery.length > 0 && InputGroupAddon({
		align: "inline-end"
	}, InputGroupButton({
		"aria-label": "Clear search",
		title: "Clear",
		size: "icon-xs",
		onclick: () => s.searchQuery = ""
	}, lucideIcon("x", X, {})))), Popover(PopoverTrigger({
		"data-slot": "popover-trigger"
	}, Button({
		variant: "outline"
	}, lucideIcon("funnel", Funnel, {}), "Status", () => s.selectedStatuses.length > 0 && Badge({
		size: "sm",
		variant: "info-outline"
	}, () => s.selectedStatuses.length))), PopoverContent({
		class: "w-40",
		align: "start"
	}, el("div", {
		class: "space-y-3"
	}, el("div", {
		class: "text-muted-foreground text-xs font-medium"
	}, "Filters"), el("div", {
		class: "space-y-3"
	}, Object.keys(statusCounts()).map(status => el("div", {
		class: "flex items-center gap-2.5"
	}, Checkbox({
		id: `${status}-23`,
		checked: () => s.selectedStatuses.includes(status),
		onCheckedChange: checked => handleStatusChange(checked === true, status)
	}), Label({
		for: `${status}-23`,
		class: "flex grow items-center justify-between gap-1.5 font-normal"
	}, status, el("span", {
		class: "text-muted-foreground"
	}, statusCounts()[status])))))))), Button(lucideIcon("user-plus", UserPlus, {}), "Add new"))), FramePanel({
		class: "p-0 shadow-none"
	}, DataGridScrollArea(DataGridTable())), FrameFooter({
		class: "py-1.5 pr-2 pl-2.5"
	}, DataGridPagination())));
}
