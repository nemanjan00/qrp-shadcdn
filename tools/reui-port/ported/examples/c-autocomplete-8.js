// Ported from ReUI's c-autocomplete-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage } from "@nemanjan00/qrp-shadcdn";
import { Autocomplete, AutocompleteCollection, AutocompleteContent, AutocompleteEmpty, AutocompleteGroup, AutocompleteGroupLabel, AutocompleteInput, AutocompleteItem, AutocompleteList } from "@nemanjan00/qrp-shadcdn/reui/autocomplete";

// Base UI's useFilter({ sensitivity: "base" }).contains: case and accents ignored.
const fold = (text) => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
const contains = (text, query) => fold(text).includes(fold(query));

export default function Pattern() {
	const s = state({
		value: "",
		open: false
	});
	const filteredItems = () => {
		if (!s.value) return groupedUsers;
		return groupedUsers.map(group => ({
			...group,
			items: (group.items || []).filter(item => contains(item.name || "", s.value) || contains(item.group || "", s.value) || contains(item.position || "", s.value))
		})).filter(group => group.items && group.items.length > 0);
	};
	return el("div", {
		class: "w-full max-w-xs"
	}, Autocomplete({
		items: filteredItems,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		},
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		},
		itemToStringValue: item => item.name,
		filter: null
	}, AutocompleteInput({
		placeholder: "e.g. John, Developer, Marketing"
	}), () => s.open && AutocompleteContent({
		class: "pt-0"
	}, filteredItems().length === 0 ? AutocompleteEmpty("No matching users found.") : AutocompleteList({
		class: "not-empty:py-0"
	}, group => AutocompleteGroup({
		items: group.items,
		class: "py-0"
	}, AutocompleteGroupLabel({
		class: "bg-background text-muted-foreground sticky top-0 z-10 me-1.5 py-2.5 text-xs font-medium"
	}, group.group), AutocompleteCollection(item => AutocompleteItem({
		value: item,
		class: "flex items-center gap-2.5 rounded-lg"
	}, Avatar({
		class: "size-9"
	}, AvatarImage({
		src: item.avatar,
		alt: item.name || "User"
	}), AvatarFallback((item.name || "U").split(" ").map(n => n[0]).join(""))), el("div", {
		class: "min-w-0 flex-1"
	}, el("div", {
		class: "truncate font-medium"
	}, item.name || "Unknown"), el("div", {
		class: "text-muted-foreground truncate text-sm"
	}, item.position || "No position available")))))))));
}
const usersData = [
// Development Team
	{
		id: "john-doe",
		name: "John Doe",
		group: "Development Team",
		position: "Senior Frontend Developer",
		avatar: "https://randomuser.me/api/portraits/men/1.jpg",
		status: "Active"
	}, {
		id: "jane-smith",
		name: "Jane Smith",
		group: "Development Team",
		position: "Full Stack Developer",
		avatar: "https://randomuser.me/api/portraits/women/2.jpg",
		status: "Active"
	}, {
		id: "mike-wilson",
		name: "Mike Wilson",
		group: "Development Team",
		position: "Backend Developer",
		avatar: "https://randomuser.me/api/portraits/men/3.jpg",
		status: "Active"
	}, {
		id: "sarah-johnson",
		name: "Sarah Johnson",
		group: "Development Team",
		position: "DevOps Engineer",
		avatar: "https://randomuser.me/api/portraits/women/4.jpg",
		status: "Away"
	}, {
		id: "david-brown",
		name: "David Brown",
		group: "Development Team",
		position: "Mobile Developer",
		avatar: "https://randomuser.me/api/portraits/men/5.jpg",
		status: "Active"
	}, {
		id: "lisa-garcia",
		name: "Lisa Garcia",
		group: "Development Team",
		position: "UI/UX Developer",
		avatar: "https://randomuser.me/api/portraits/women/6.jpg",
		status: "Active"
	},
	// Design Team
	{
		id: "alex-martinez",
		name: "Alex Martinez",
		group: "Design Team",
		position: "Lead UX Designer",
		avatar: "https://randomuser.me/api/portraits/men/7.jpg",
		status: "Active"
	}, {
		id: "emma-davis",
		name: "Emma Davis",
		group: "Design Team",
		position: "UI Designer",
		avatar: "https://randomuser.me/api/portraits/women/8.jpg",
		status: "Active"
	}, {
		id: "chris-taylor",
		name: "Chris Taylor",
		group: "Design Team",
		position: "Product Designer",
		avatar: "https://randomuser.me/api/portraits/men/9.jpg",
		status: "Active"
	}, {
		id: "olivia-anderson",
		name: "Olivia Anderson",
		group: "Design Team",
		position: "Visual Designer",
		avatar: "https://randomuser.me/api/portraits/women/10.jpg",
		status: "Inactive"
	},
	// Marketing Team
	{
		id: "james-moore",
		name: "James Moore",
		group: "Marketing Team",
		position: "Marketing Manager",
		avatar: "https://randomuser.me/api/portraits/men/11.jpg",
		status: "Active"
	}, {
		id: "sophia-white",
		name: "Sophia White",
		group: "Marketing Team",
		position: "Content Marketing Specialist",
		avatar: "https://randomuser.me/api/portraits/women/12.jpg",
		status: "Active"
	}, {
		id: "william-harris",
		name: "William Harris",
		group: "Marketing Team",
		position: "Digital Marketing Specialist",
		avatar: "https://randomuser.me/api/portraits/men/13.jpg",
		status: "Active"
	}, {
		id: "ava-martin",
		name: "Ava Martin",
		group: "Marketing Team",
		position: "Social Media Manager",
		avatar: "https://randomuser.me/api/portraits/women/14.jpg",
		status: "Away"
	},
	// Sales Team
	{
		id: "ethan-thompson",
		name: "Ethan Thompson",
		group: "Sales Team",
		position: "Sales Director",
		avatar: "https://randomuser.me/api/portraits/men/15.jpg",
		status: "Active"
	}, {
		id: "mia-garcia",
		name: "Mia Garcia",
		group: "Sales Team",
		position: "Account Executive",
		avatar: "https://randomuser.me/api/portraits/women/16.jpg",
		status: "Active"
	}, {
		id: "noah-martinez",
		name: "Noah Martinez",
		group: "Sales Team",
		position: "Sales Representative",
		avatar: "https://randomuser.me/api/portraits/men/17.jpg",
		status: "Active"
	}, {
		id: "isabella-rodriguez",
		name: "Isabella Rodriguez",
		group: "Sales Team",
		position: "Business Development Manager",
		avatar: "https://randomuser.me/api/portraits/women/18.jpg",
		status: "Active"
	},
	// Management Team
	{
		id: "lucas-lee",
		name: "Lucas Lee",
		group: "Management Team",
		position: "CEO",
		avatar: "https://randomuser.me/api/portraits/men/19.jpg",
		status: "Active"
	}, {
		id: "charlotte-walker",
		name: "Charlotte Walker",
		group: "Management Team",
		position: "CTO",
		avatar: "https://randomuser.me/api/portraits/women/20.jpg",
		status: "Active"
	}, {
		id: "benjamin-hall",
		name: "Benjamin Hall",
		group: "Management Team",
		position: "VP of Engineering",
		avatar: "https://randomuser.me/api/portraits/men/21.jpg",
		status: "Active"
	}, {
		id: "amelia-allen",
		name: "Amelia Allen",
		group: "Management Team",
		position: "VP of Marketing",
		avatar: "https://randomuser.me/api/portraits/women/22.jpg",
		status: "Active"
	},
	// Support Team
	{
		id: "henry-young",
		name: "Henry Young",
		group: "Support Team",
		position: "Customer Success Manager",
		avatar: "https://randomuser.me/api/portraits/men/23.jpg",
		status: "Active"
	}, {
		id: "grace-king",
		name: "Grace King",
		group: "Support Team",
		position: "Technical Support Specialist",
		avatar: "https://randomuser.me/api/portraits/women/24.jpg",
		status: "Active"
	}, {
		id: "sebastian-wright",
		name: "Sebastian Wright",
		group: "Support Team",
		position: "Customer Support Representative",
		avatar: "https://randomuser.me/api/portraits/men/25.jpg",
		status: "Away"
	}, {
		id: "lily-lopez",
		name: "Lily Lopez",
		group: "Support Team",
		position: "Help Desk Technician",
		avatar: "https://randomuser.me/api/portraits/women/26.jpg",
		status: "Active"
	}];
function groupUsers(users) {
	const groups = {};
	users.forEach(item => {

		(groups[item.group] ??= []).push(item);
	});

	// Sort by status within each group (Active first, then Away, then Inactive)
	Object.keys(groups).forEach(group => {
		groups[group].sort((a, b) => {
			const statusOrder = {
				Active: 0,
				Away: 1,
				Inactive: 2
			};
			return statusOrder[a.status] - statusOrder[b.status];
		});
	});
	const order = ["Management Team", "Development Team", "Design Team", "Marketing Team", "Sales Team", "Support Team"];
	return order.map(group => ({
		group,
		items: groups[group] ?? []
	}));
}
const groupedUsers = groupUsers(usersData);
