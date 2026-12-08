// Ported from ReUI's c-data-grid-34 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onChange, onDispose, state, untracked, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton, uid } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridPagination, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const avatars = ["https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80"];
const names = ["Alex Johnson", "Sarah Chen", "Michael Rodriguez", "Emma Wilson", "David Kim", "Aron Thompson", "James Brown", "Maria Garcia", "Nick Johnson", "Liam Thompson"];
const companies = ["Apple", "OpenAI", "Meta", "Tesla", "SAP", "Keenthemes", "BBVA", "Sony", "LVMH", "ENI"];
const statuses = ["Active", "Inactive", "Pending"];

// Deterministic, so sorting and paging are reproducible across fetches. A
// non-round total makes the "1 - 5 of 487" info text read like a real API.
const TOTAL_SERVER_RECORDS = 487;
const serverRecords = Array.from({
	length: TOTAL_SERVER_RECORDS
}, (_, index) => {
	const name = names[index % names.length];
	return {
		id: String(index + 1),
		name,
		avatar: avatars[index % avatars.length],
		email: `${name.toLowerCase().replace(" ", ".")}${index + 1}@company.com`,
		company: companies[index * 3 % companies.length],
		status: statuses[index % statuses.length],
		balance: Math.round((1000 + index * 137.17 % 9000) * 100) / 100
	};
});

/**
 * The simulated server. Everything inside this function is what a real
 * backend does with the query string of a paged endpoint: filter, sort, count,
 * slice. Replace the whole body with a fetch to your own API and keep the
 * return shape - one page of rows plus the total AFTER filtering.
 */
async function fetchServerPage(params) {
	// Latency, so the built-in skeleton state is actually visible in the demo.
	await new Promise(resolve => setTimeout(resolve, 500));
	const search = params.search.toLowerCase();
	let rows = serverRecords;
	if (params.status !== "all") {
		rows = rows.filter(record => record.status === params.status);
	}
	if (search) {
		rows = rows.filter(record => [record.name, record.email, record.company].some(value => value.toLowerCase().includes(search)));
	}
	const sort = params.sorting[0];
	if (sort) {
		const direction = sort.desc ? -1 : 1;
		rows = [...rows].sort((a, b) => {
			const left = a[sort.id];
			const right = b[sort.id];
			if (typeof left === "number" && typeof right === "number") {
				return (left - right) * direction;
			}
			return String(left).localeCompare(String(right)) * direction;
		});
	}
	const start = params.pageIndex * params.pageSize;
	return {
		rows: rows.slice(start, start + params.pageSize),
		total: rows.length
	};
}
export default function Pattern() {
	const s = state({
		pagination: {
			pageIndex: 0,
			pageSize: 5
		},
		sorting: [],
		searchInput: "",
		search: "",
		status: "all",
		data: [],
		total: 0,
		isLoading: true
	});
	const hasActiveFilters = () => s.searchInput.trim() !== "" || s.status !== "all";
	const resetToFirstPage = () => {
		if(s.pagination.pageIndex !== 0) {
			s.pagination = { ...s.pagination, pageIndex: 0 };
		}
	};

	// Debounce typing into one server query, and return to the first page: the
	// old page index is meaningless against a different filtered set.
	const debounce = { id: 0 };

	onChange(() => s.searchInput, (input) => {
		window.clearTimeout(debounce.id);
		debounce.id = window.setTimeout(() => {
			s.search = input.trim();
			resetToFirstPage();
		}, 350);
	});
	onDispose(() => window.clearTimeout(debounce.id));

	// One fetch per settled query state. The request id guards against a slow
	// response landing after a newer one and overwriting fresher rows.
	const requests = { id: 0 };

	effect(() => {
		const query = {
			pageIndex: s.pagination.pageIndex,
			pageSize: s.pagination.pageSize,
			sorting: s.sorting,
			search: s.search,
			status: s.status
		};

		untracked(() => {
			requests.id += 1;
			const requestId = requests.id;

			s.isLoading = true;
			fetchServerPage(query).then((response) => {
				if(requestId !== requests.id) {
					return;
				}

				s.data = response.rows;
				s.total = response.total;
				s.isLoading = false;
			});
		});
	});
	const columns = (() => [{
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
		}), AvatarFallback(row.original.name.split(" ").map(namePart => namePart[0]).join(""))), el("div", {}, el("div", {
			class: "text-foreground font-medium"
		}, row.original.name), el("div", {
			class: "text-muted-foreground text-xs"
		}, row.original.email))),
		minSize: 220,
		meta: {
			autoSize: true,
			skeleton: el("div", {
				class: "flex items-center gap-3"
			}, Skeleton({
				class: "size-7 rounded-full"
			}), el("div", {
				class: "space-y-1.5"
			}, Skeleton({
				class: "h-3.5 w-24"
			}), Skeleton({
				class: "h-3 w-36"
			})))
		},
		enableSorting: true
	}, {
		accessorKey: "company",
		id: "company",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Company",
			column: column
		}),
		cell: ({
			row
		}) => el("span", {
			class: "text-foreground"
		}, row.original.company),
		size: 130,
		meta: {
			skeleton: Skeleton({
				class: "h-4 w-20"
			})
		},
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
			const rowStatus = row.original.status;
			if (rowStatus === "Active") {
				return Badge({
					variant: "success-outline"
				}, "Active");
			}
			if (rowStatus === "Inactive") {
				return Badge({
					variant: "info-outline"
				}, "Inactive");
			}
			return Badge({
				variant: "warning-outline"
			}, "Pending");
		},
		size: 120,
		meta: {
			skeleton: Skeleton({
				class: "h-5 w-16"
			})
		},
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
		meta: {
			skeleton: Skeleton({
				class: "h-4 w-24"
			})
		},
		enableSorting: true
	}])();
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: () => s.data,
		// Server-side mode: `data` is exactly one page, so paging and sorting are
		// the server's job instead of the row models'.
		manualPagination: true,
		manualSorting: true,
		// The server-side total. REQUIRED alongside recordCount below: without it
		// getPageCount() is derived from the one loaded page and the pagination
		// buttons collapse to a single page, while the info text still claims the
		// full count. recordCount only drives the "1 - 5 of N" text.
		rowCount: () => s.total,
		getRowId: row => row.id,
		state: {
			pagination: [s, "pagination"],
			sorting: [s, "sorting"]
		}
	});
	return DataGrid({
		table: table,
		recordCount: () => s.total,
		isLoading: () => s.isLoading,
		tableLayout: {
			columnsResizable: true
		}
	}, () => Card({
		class: "w-full gap-3 py-3.5"
	}, CardHeader({
		class: "items-center px-3.5"
	}, CardTitle({
		class: "flex items-center gap-2"
	}, "Users", Badge({
		variant: "secondary",
		size: "sm",
		class: "tabular-nums"
	}, () => s.total)), CardAction({
		class: "flex flex-wrap items-center justify-end gap-2"
	}, Input({
		value: () => s.searchInput,
		oninput: event => s.searchInput = event.target.value,
		"aria-label": "Search users",
		placeholder: "Search name, email, company...",
		class: "w-56"
	}), Select({
		value: () => s.status,
		onValueChange: next => {
			s.status = next ?? "all";
			resetToFirstPage();
		}
	}, SelectTrigger({
		id: uid("status-filter"),
		class: "w-32",
		"aria-label": "Filter by status"
	}, SelectValue({
		placeholder: "Status"
	}, () => s.status === "all" ? "All statuses" : s.status)), SelectContent(SelectItem({
		value: "all"
	}, "All statuses"), SelectItem({
		value: "Active"
	}, "Active"), SelectItem({
		value: "Inactive"
	}, "Inactive"), SelectItem({
		value: "Pending"
	}, "Pending"))), when(hasActiveFilters, () => Button({
		variant: "ghost",
		size: "sm",
		onclick: () => {
			s.searchInput = "";
			s.search = "";
			s.status = "all";
			resetToFirstPage();
		}
	}, lucideIcon("x", X, {
		class: "size-4"
	}), "Clear")))), CardContent({
		class: "border-t p-0"
	}, DataGridScrollArea(DataGridTable())), CardFooter({
		class: "border-none bg-transparent! px-3.5 py-0"
	}, DataGridPagination())));
}
