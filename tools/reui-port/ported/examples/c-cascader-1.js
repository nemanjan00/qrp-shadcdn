// Ported from ReUI's c-cascader-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderInput, CascaderItems, CascaderList, CascaderNav, CascaderPanel, CascaderStatus, CascaderTrigger, CascaderValue } from "@nemanjan00/qrp-shadcdn/reui/cascader";
import { AtSign, CalendarClock, Hash, SquareCheck, Type, User, Users } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const textIcon = lucideIcon("type", Type, {
	class: "size-4"
});
const hashIcon = lucideIcon("hash", Hash, {
	class: "size-4"
});
const usersIcon = lucideIcon("users", Users, {
	class: "size-4"
});
const mailIcon = lucideIcon("at-sign", AtSign, {
	class: "size-4"
});
const checkIcon = lucideIcon("square-check", SquareCheck, {
	class: "size-4"
});
const clockIcon = lucideIcon("calendar-clock", CalendarClock, {
	class: "size-4"
});
const userIcon = lucideIcon("user", User, {
	class: "size-4"
});
const attributes = [{
	value: "record-id",
	label: "Record ID",
	icon: hashIcon
}, {
	value: "person",
	label: "Person",
	icon: usersIcon,
	count: 24,
	children: [{
		value: "person.name",
		label: "Name",
		icon: textIcon
	}, {
		value: "person.email",
		label: "Email addresses",
		icon: mailIcon,
		keywords: ["mail"]
	}, {
		value: "person.title",
		label: "Job title",
		icon: textIcon
	}, {
		value: "person.company",
		label: "Company",
		icon: usersIcon,
		count: 8,
		children: [{
			value: "person.company.name",
			label: "Company name",
			icon: textIcon
		}, {
			value: "person.company.domain",
			label: "Domain",
			icon: textIcon
		}, {
			value: "person.company.employees",
			label: "Employees",
			icon: hashIcon
		}]
	}]
}, {
	value: "email",
	label: "Primary email address",
	icon: mailIcon,
	keywords: ["mail"]
}, {
	value: "user-id",
	label: "User ID",
	icon: textIcon
}, {
	value: "workspaces",
	label: "Workspaces",
	icon: usersIcon,
	count: 9,
	children: [{
		value: "workspaces.name",
		label: "Name",
		icon: textIcon
	}, {
		value: "workspaces.plan",
		label: "Plan",
		icon: textIcon
	}, {
		value: "workspaces.seats",
		label: "Seats",
		icon: hashIcon
	}]
}, {
	value: "next-task",
	label: "Next due task",
	icon: checkIcon,
	count: 1,
	children: [{
		value: "next-task.due",
		label: "Due date",
		icon: clockIcon
	}]
}, {
	value: "created-at",
	label: "Created at",
	icon: clockIcon
}, {
	value: "created-by",
	label: "Created by",
	icon: userIcon
}];
export default function Pattern() {
	const s = state({
		value: ""
	});
	return el("div", {
		class: "flex w-full justify-center p-4"
	}, Cascader({
		items: attributes,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		}
	}, CascaderTrigger({
		"aria-label": "Attribute",
		render: Button({
			variant: "outline",
			class: "w-72 justify-between gap-2 font-normal"
		})
	}, CascaderValue({
		placeholder: "Select an attribute",
		maxSegments: 3
	})), CascaderContent({
		class: "w-80"
	}, CascaderPanel(CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderStatus()))));
}
