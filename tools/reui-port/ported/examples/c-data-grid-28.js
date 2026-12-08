// Ported from ReUI's c-data-grid-28 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, onDispose, state, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardContent, CardHeader } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridScrollArea, DataGridTableVirtual, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { CloudDownload, Download, RefreshCw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const avatars = ["https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80", "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80"];
const names = ["Alex Johnson", "Sarah Chen", "Michael Rodriguez", "Emma Wilson", "David Kim", "Aron Thompson", "James Brown", "Maria Garcia", "Nick Johnson", "Liam Thompson"];
const statuses = ["Active", "Inactive", "Pending"];
const TOTAL_SERVER_RECORDS = 200;
const PAGE_SIZE = 20;
function simulateRow(index) {
	const name = names[index % names.length];
	return {
		id: String(index + 1),
		name,
		avatar: avatars[index % avatars.length],
		email: `${name.toLowerCase().replace(" ", ".")}${index}@company.com`,
		status: statuses[index % statuses.length],
		balance: Math.round((Math.random() * 9000 + 1000) * 100) / 100
	};
}
function createInitialData() {
	return Array.from({
		length: PAGE_SIZE
	}, (_, index) => simulateRow(index));
}
export default function Pattern() {
	const initialData = createInitialData();
	const s = state({
		sorting: [],
		data: initialData,
		isFetching: false,
		resetVersion: 0
	});
	const pending = { timeout: null };
	const hasMore = () => s.data.length < TOTAL_SERVER_RECORDS;
	const clearPendingFetch = () => {
		if(pending.timeout !== null) {
			window.clearTimeout(pending.timeout);
			pending.timeout = null;
		}
	};

	onDispose(clearPendingFetch);

	const handleReset = () => {
		clearPendingFetch();
		s.sorting = [];
		s.data = initialData;
		s.isFetching = false;
		s.resetVersion += 1;
	};
	const fetchMore = () => {
		if(s.isFetching || !hasMore()) {
			return;
		}

		clearPendingFetch();
		s.isFetching = true;
		pending.timeout = window.setTimeout(() => {
			const prev = s.data;

			s.data = [...prev, ...Array.from({ length: PAGE_SIZE }, (_, index) => simulateRow(prev.length + index))];
			s.isFetching = false;
			pending.timeout = null;
		}, 800);
	};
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
		}), AvatarFallback(row.original.name.split(" ").map(namePart => namePart[0]).join(""))), el("div", {}, el("div", {
			class: "text-foreground font-medium"
		}, row.original.name), el("div", {
			class: "text-muted-foreground text-xs"
		}, row.original.email))),
		minSize: 200,
		meta: {
			autoSize: true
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
			const status = row.original.status;
			if (status === "Active") {
				return Badge({
					variant: "success-outline"
				}, "Active");
			}
			if (status === "Inactive") {
				return Badge({
					variant: "info-outline"
				}, "Inactive");
			}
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
		enableSorting: true
	}])();
	const table = useDataGridTable({
		features: dataGridFeatures,
		// No pagination row model on v8, so every row rendered. The shared
		// bundle registers one, and manualPagination is v9's way to say the
		// data is already the page - it keeps the pagination APIs while
		// leaving the rows unsliced.
		manualPagination: true,
		columns,
		data: () => s.data,
		getRowId: row => row.id,
		state: {
			sorting: [s, "sorting"]
		}
	});
	return DataGrid({
		table: table,
		recordCount: () => s.data.length,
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
	}, el("div", {
		class: "flex items-center gap-2"
	}, lucideIcon("cloud-download", CloudDownload, {
		class: "text-muted-foreground size-4"
	}), el("span", {
		class: "text-foreground text-sm font-medium"
	}, "Remote Data"), Badge({
		variant: "secondary",
		size: "sm"
	}, () => s.data.length, " / ", TOTAL_SERVER_RECORDS)), CardAction({
		class: "flex items-center gap-2"
	}, Button({
		variant: "outline",
		size: "sm",
		onclick: handleReset
	}, lucideIcon("refresh-cw", RefreshCw, {
		class: "size-4"
	}), "Start over"), Button({
		variant: "ghost",
		size: "icon",
		class: "size-8",
		"aria-label": "Download snapshot",
		title: "Download snapshot"
	}, lucideIcon("download", Download, {
		class: "size-4"
	})))), CardContent({
		class: "border-t p-0"
	// Keyed on the reset version, like the React key: "Start over" remounts
	// the scroll area at the top.
	}, when(() => s.resetVersion + 1, () => DataGridScrollArea({
		class: "h-[480px]"
	}, DataGridTableVirtual({
		estimateSize: 57,
		onFetchMore: fetchMore,
		isFetchingMore: () => s.isFetching,
		hasMore
	}))))));
}
