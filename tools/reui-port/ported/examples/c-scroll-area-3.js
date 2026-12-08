// Ported from ReUI's c-scroll-area-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { ScrollArea, ScrollBar } from "@nemanjan00/qrp-shadcdn";
const products = [{
	name: "Starter",
	price: "$9/mo",
	storage: "10GB",
	users: "1",
	support: "Email",
	api: "Limited",
	backups: "Weekly",
	analytics: "Basic"
}, {
	name: "Professional",
	price: "$29/mo",
	storage: "100GB",
	users: "5",
	support: "Priority",
	api: "Standard",
	backups: "Daily",
	analytics: "Advanced"
}, {
	name: "Business",
	price: "$99/mo",
	storage: "500GB",
	users: "20",
	support: "24/7",
	api: "Full",
	backups: "Real-time",
	analytics: "Premium"
}, {
	name: "Enterprise",
	price: "$299/mo",
	storage: "2TB",
	users: "Unlimited",
	support: "Dedicated",
	api: "Custom",
	backups: "Continuous",
	analytics: "Enterprise"
}, {
	name: "Basic",
	price: "$5/mo",
	storage: "5GB",
	users: "1",
	support: "Community",
	api: "None",
	backups: "Monthly",
	analytics: "None"
}, {
	name: "Team",
	price: "$49/mo",
	storage: "250GB",
	users: "10",
	support: "Business Hours",
	api: "Standard",
	backups: "Daily",
	analytics: "Standard"
}, {
	name: "Premium",
	price: "$149/mo",
	storage: "1TB",
	users: "50",
	support: "24/7",
	api: "Full",
	backups: "Real-time",
	analytics: "Premium"
}, {
	name: "Ultimate",
	price: "$499/mo",
	storage: "5TB",
	users: "Unlimited",
	support: "Dedicated",
	api: "Custom",
	backups: "Continuous",
	analytics: "Enterprise"
}];
const features = [{
	label: "Storage",
	key: "storage"
}, {
	label: "Users",
	key: "users"
}, {
	label: "Support",
	key: "support"
}, {
	label: "API Access",
	key: "api"
}, {
	label: "Backups",
	key: "backups"
}, {
	label: "Analytics",
	key: "analytics"
}];
export default function Pattern() {
	return ScrollArea({
		class: "rounded-2xl h-76 max-w-96 border"
	}, el("div", {
		class: "min-w-[600px]"
	}, el("table", {
		class: "w-full"
	}, el("thead", {}, el("tr", {
		class: "bg-muted/50 border-b"
	}, el("th", {
		class: "p-3 text-left text-sm font-medium"
	}, "Plan"), el("th", {
		class: "min-w-36 p-3 text-right text-sm font-medium"
	}, "Price"), features.map(feature => el("th", {
		class: "min-w-36 p-3 text-center text-sm font-medium"
	}, feature.label)))), el("tbody", {}, products.map(product => el("tr", {
		class: "hover:bg-muted/30 border-b last:border-0"
	}, el("td", {
		class: "p-3 text-sm font-medium"
	}, product.name), el("td", {
		class: "p-3 text-right text-sm"
	}, product.price), features.map(feature => el("td", {
		class: "p-3 text-center text-sm"
	}, product[feature.key]))))))), ScrollBar({
		orientation: "horizontal"
	}));
}
