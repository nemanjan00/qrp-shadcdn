// Ported from ReUI's c-tree-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list } from "@nemanjan00/qrp";
import { Tree, TreeItem, TreeItemLabel, createTree, hotkeysCoreFeature, syncDataLoaderFeature } from "@nemanjan00/qrp-shadcdn/reui/tree";
import { File, Folder, FolderOpen } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const items = {
	crm: {
		name: "CRM",
		children: ["leads", "accounts", "activities", "support"]
	},
	leads: {
		name: "Leads",
		children: ["new-lead", "contacted-lead", "qualified-lead"]
	},
	"new-lead": {
		name: "New Lead"
	},
	"contacted-lead": {
		name: "Contacted Lead"
	},
	"qualified-lead": {
		name: "Qualified Lead"
	},
	accounts: {
		name: "Accounts",
		children: ["acme-corp", "globex-inc"]
	},
	"acme-corp": {
		name: "Acme Corp",
		children: ["acme-contacts", "acme-opportunities"]
	},
	"acme-contacts": {
		name: "Contacts",
		children: ["john-smith", "jane-doe"]
	},
	"john-smith": {
		name: "John Smith"
	},
	"jane-doe": {
		name: "Jane Doe"
	},
	"acme-opportunities": {
		name: "Opportunities",
		children: ["website-redesign", "annual-maintenance"]
	},
	"website-redesign": {
		name: "Website Redesign"
	},
	"annual-maintenance": {
		name: "Annual Maintenance"
	},
	"globex-inc": {
		name: "Globex Inc",
		children: ["globex-contacts", "globex-opportunities"]
	},
	"globex-contacts": {
		name: "Contacts",
		children: ["alice-johnson"]
	},
	"alice-johnson": {
		name: "Alice Johnson"
	},
	"globex-opportunities": {
		name: "Opportunities",
		children: ["cloud-migration"]
	},
	"cloud-migration": {
		name: "Cloud Migration"
	},
	activities: {
		name: "Activities",
		children: ["calls", "meetings", "emails"]
	},
	calls: {
		name: "Calls"
	},
	meetings: {
		name: "Meetings"
	},
	emails: {
		name: "Emails"
	},
	support: {
		name: "Support",
		children: ["open-tickets", "closed-tickets"]
	},
	"open-tickets": {
		name: "Open Tickets"
	},
	"closed-tickets": {
		name: "Closed Tickets"
	}
};
const indent = 20;
export default function Pattern() {
	const tree = createTree({
		initialState: {
			expandedItems: ["leads", "accounts", "activities"]
		},
		indent,
		rootItemId: "crm",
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
		class: "relative before:absolute before:inset-0 before:-ms-1.25 before:bg-[repeating-linear-gradient(to_right,transparent_0,transparent_calc(var(--tree-indent)-1px),var(--border)_calc(var(--tree-indent)-1px),var(--border)_calc(var(--tree-indent)))]",
		indent: indent,
		tree: tree,
		toggleIconType: "plus-minus"
	}, list(() => tree.getItems(), item => item.getId(), item => {
		return TreeItem({
			item: item
		}, TreeItemLabel({
			class: "before:bg-background relative before:absolute before:inset-x-0 before:-inset-y-0.5 before:-z-10"
		}, el("span", {
			class: "ms-1 flex items-center gap-2"
		}, () => (item.isFolder() ? item.isExpanded() ? lucideIcon("folder-open", FolderOpen, {
			class: "text-muted-foreground pointer-events-none size-4"
		}) : lucideIcon("folder", Folder, {
			class: "text-muted-foreground pointer-events-none size-4"
		}) : lucideIcon("file", File, {
			class: "text-muted-foreground pointer-events-none size-4"
		})), item.getItemName())));
	})));
}
