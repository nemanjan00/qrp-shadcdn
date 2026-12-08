// Ported from ReUI's c-checkbox-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Checkbox, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
const data = [{
	id: "admin",
	label: "Administration",
	children: [{
		id: "user-management",
		label: "User Management",
		children: [{
			id: "view-users",
			label: "View Users"
		}, {
			id: "create-users",
			label: "Create Users"
		}, {
			id: "edit-users",
			label: "Edit Users"
		}]
	}, {
		id: "role-management",
		label: "Role Management",
		children: [{
			id: "view-roles",
			label: "View Roles"
		}, {
			id: "assign-roles",
			label: "Assign Roles"
		}]
	}]
}];
// All leaf ids under a node.
const leafIds = (item) => (item.children ? item.children.flatMap(leafIds) : [item.id]);

export default function Pattern() {
	const s = state({
		checked: {
			"view-users": true,
			"create-users": true,
			"view-roles": true
		}
	});

	const checkedCount = (item) => leafIds(item).filter((id) => s.checked[id]).length;
	// Fully checked: every leaf below is checked.
	const isChecked = (item) => checkedCount(item) === leafIds(item).length;
	// Indeterminate: some, not all, leaves below are checked.
	const isIndeterminate = (item) => checkedCount(item) > 0 && !isChecked(item);

	const toggle = (item) => {
		const shouldCheck = !isChecked(item);

		s.checked = Object.assign({}, s.checked, Object.fromEntries(leafIds(item).map((id) => [id, shouldCheck])));
	};

	// The tree is static data, so plain map() builds it; each checkbox reads state through a thunk.
	const renderItem = (item, level = 0) => el("div", {
		class: "flex flex-col gap-3"
	}, Field({
		orientation: "horizontal"
	}, Checkbox({
		id: item.id,
		checked: () => (isIndeterminate(item) ? "indeterminate" : isChecked(item)),
		onCheckedChange: () => toggle(item)
	}), FieldLabel({
		for: item.id,
		class: level === 0 ? "font-semibold" : "text-sm"
	}, item.label)), item.children ? el("div", {
		class: "ml-7 flex flex-col gap-3"
	}, ...item.children.map((child) => renderItem(child, level + 1))) : null);

	return el("div", {
		class: "mx-auto flex flex-col gap-3"
	}, ...data.map((item) => renderItem(item)));
}
