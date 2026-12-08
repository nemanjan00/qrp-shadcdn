// Ported from ReUI's c-data-grid-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridContainer, DataGridPagination, DataGridScrollArea, DataGridTableDnd, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
// @dnd-kit/sortable's arrayMove: a copy with one entry moved.
const arrayMove = (array, from, to) => {
	const next = array.slice();
	next.splice(to, 0, next.splice(from, 1)[0]);
	return next;
};
const demoData = [{
	id: "1",
	name: "Alex Johnson",
	availability: "online",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	status: "active",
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
	status: "inactive",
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
	status: "active",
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
	status: "inactive",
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
	status: "inactive",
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
	status: "active",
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
	status: "inactive",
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
	status: "inactive",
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
	status: "inactive",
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
	status: "inactive",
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
	status: "active",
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
	status: "active",
	flag: "in",
	email: "sarah@tata.in",
	company: "Tata",
	role: "Sales Manager",
	joined: "Oct, 2024",
	location: "India",
	balance: 4521.67
}];
export default function Pattern() {
	const columns = (() => [{
		accessorKey: "name",
		id: "name",
		header: "Name",
		cell: ({
			row
		}) => {
			return el("div", {
				class: "flex items-center gap-2"
			}, Avatar({
				class: "size-6"
			}, AvatarImage({
				src: row.original.avatar,
				alt: row.original.name
			}), AvatarFallback(row.original.name.split(" ").map(n => n[0]).join(""))), el("a", {
				href: "#",
				class: "text-foreground hover:text-primary font-medium"
			}, row.original.name));
		},
		size: 175,
		enableSorting: true,
		enableHiding: false
	}, {
		accessorKey: "email",
		id: "email",
		header: "Email",
		cell: info => el("a", {
			href: `mailto:${info.getValue()}`,
			class: "hover:text-primary hover:underline"
		}, info.getValue()),
		size: 140,
		meta: {
			headerClassName: "",
			cellClassName: ""
		}
	}, {
		accessorKey: "status",
		id: "status",
		header: "Status",
		cell: ({
			row
		}) => {
			const status = row.original.status;
			if (status == "active") {
				return Badge({
					variant: "success-light"
				}, "Approved");
			} else {
				return Badge({
					variant: "warning-light"
				}, "Pending");
			}
		},
		size: 100,
		enableColumnOrdering: true
	}])();
	const s = state({
		pagination: {
			pageIndex: 0,
			pageSize: 5
		},
		sorting: [{
			id: "name",
			desc: true
		}],
		columnOrder: columns.map(column => column.id)
	});
	const handleDragEnd = event => {
		const {
			active,
			over
		} = event;
		if (active && over && active.id !== over.id) {
			s.columnOrder = (columnOrder => {
				const oldIndex = columnOrder.indexOf(active.id);
				const newIndex = columnOrder.indexOf(over.id);
				return arrayMove(columnOrder, oldIndex, newIndex);
			})(s.columnOrder);
		}
	};
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: demoData,
		pageCount: () => Math.ceil((demoData?.length || 0) / s.pagination.pageSize),
		getRowId: row => row.id,
		state: {
			pagination: [s, "pagination"],
			sorting: [s, "sorting"],
			columnOrder: [s, "columnOrder"]
		}
	});
	return DataGrid({
		table: table,
		recordCount: demoData?.length || 0,
		tableLayout: {
			columnsDraggable: true
		}
	}, () => el("div", {
		class: "w-full space-y-2.5"
	}, DataGridContainer(DataGridScrollArea(DataGridTableDnd({
		handleDragEnd: handleDragEnd
	}))), DataGridPagination()));
}
