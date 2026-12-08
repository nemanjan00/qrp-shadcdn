// Ported from ReUI's c-tree-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Checkbox } from "@nemanjan00/qrp-shadcdn";
import { Tree, TreeItem, TreeItemLabel, createTree, hotkeysCoreFeature, syncDataLoaderFeature } from "@nemanjan00/qrp-shadcdn/reui/tree";
const items = {
	permissions: {
		name: "All Permissions",
		children: ["users", "content", "billing", "api"]
	},
	users: {
		name: "User Management",
		children: ["users-view", "users-create", "users-edit", "users-delete"]
	},
	"users-view": {
		name: "View users"
	},
	"users-create": {
		name: "Create users"
	},
	"users-edit": {
		name: "Edit users"
	},
	"users-delete": {
		name: "Delete users"
	},
	content: {
		name: "Content Management",
		children: ["content-view", "content-publish", "content-delete"]
	},
	"content-view": {
		name: "View content"
	},
	"content-publish": {
		name: "Publish content"
	},
	"content-delete": {
		name: "Delete content"
	},
	billing: {
		name: "Billing",
		children: ["billing-view", "billing-manage"]
	},
	"billing-view": {
		name: "View invoices"
	},
	"billing-manage": {
		name: "Manage subscriptions"
	},
	api: {
		name: "API Access",
		children: ["api-read", "api-write"]
	},
	"api-read": {
		name: "Read access"
	},
	"api-write": {
		name: "Write access"
	}
};
const indent = 24;
export default function Pattern() {
	const s = state({
		checked: new Set(["users-view", "content-view", "content-publish", "billing-view", "api-read"])
	});
	const togglePermission = id => {
		s.checked = (prev => {
			const next = new Set(prev);
			if (next.has(id)) {
				next.delete(id);
			} else {
				next.add(id);
			}
			return next;
		})(s.checked);
	};
	const tree = createTree({
		initialState: {
			expandedItems: ["users", "content"]
		},
		indent,
		rootItemId: "permissions",
		getItemName: item => item.getItemData().name,
		isItemFolder: item => (item.getItemData()?.children?.length ?? 0) > 0,
		dataLoader: {
			getItem: itemId => items[itemId],
			getChildren: itemId => items[itemId].children ?? []
		},
		features: [syncDataLoaderFeature, hotkeysCoreFeature]
	});
	return el("div", {
		class: "mx-auto w-full grow place-self-start lg:w-xs"
	}, Tree({
		indent: indent,
		tree: tree,
		toggleIconType: "plus-minus",
		class: ""
	}, list(() => tree.getItems(), item => item.getId(), item => {
		const id = item.getId();
		const isLeaf = !item.isFolder();
		return TreeItem({
			item: item,
			asChild: true
		}, el("div", {}, TreeItemLabel({
			class: "not-in-data-[folder=true]:ps-5"
		}, el("span", {
			class: "flex items-center gap-2"
		}, isLeaf && Checkbox({
			checked: () => s.checked.has(id),
			onCheckedChange: () => togglePermission(id),
			class: "size-3.5 shrink-0",
			onclick: e => e.stopPropagation()
		}), item.getItemName()))));
	})));
}
