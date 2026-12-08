// Ported from ReUI's c-tree-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list } from "@nemanjan00/qrp";
import { Tree, TreeItem, TreeItemLabel, createTree, hotkeysCoreFeature, syncDataLoaderFeature } from "@nemanjan00/qrp-shadcdn/reui/tree";
import { Braces, File, FileCode, FileText, Folder, FolderOpen, Palette } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const items = {
	root: {
		name: "my-project",
		children: ["src", "public", "package-json", "readme", "tsconfig"]
	},
	src: {
		name: "src",
		children: ["app", "components", "lib", "globals-css"],
		type: "folder"
	},
	app: {
		name: "app",
		children: ["page-tsx", "layout-tsx", "loading-tsx"],
		type: "folder"
	},
	"page-tsx": {
		name: "page.tsx",
		type: "tsx"
	},
	"layout-tsx": {
		name: "layout.tsx",
		type: "tsx"
	},
	"loading-tsx": {
		name: "loading.tsx",
		type: "tsx"
	},
	components: {
		name: "components",
		children: ["button-tsx", "card-tsx", "dialog-tsx"],
		type: "folder"
	},
	"button-tsx": {
		name: "button.tsx",
		type: "tsx"
	},
	"card-tsx": {
		name: "card.tsx",
		type: "tsx"
	},
	"dialog-tsx": {
		name: "dialog.tsx",
		type: "tsx"
	},
	lib: {
		name: "lib",
		children: ["utils-ts", "api-ts"],
		type: "folder"
	},
	"utils-ts": {
		name: "utils.ts",
		type: "ts"
	},
	"api-ts": {
		name: "api.ts",
		type: "ts"
	},
	"globals-css": {
		name: "globals.css",
		type: "css"
	},
	public: {
		name: "public",
		children: ["favicon"],
		type: "folder"
	},
	favicon: {
		name: "favicon.ico",
		type: "config"
	},
	"package-json": {
		name: "package.json",
		type: "json"
	},
	readme: {
		name: "README.md",
		type: "md"
	},
	tsconfig: {
		name: "tsconfig.json",
		type: "json"
	}
};
const getFileIcon = (type, isExpanded) => {
	if (!type || type === "folder") {
		return isExpanded ? lucideIcon("folder-open", FolderOpen, {
			class: "pointer-events-none size-4 text-amber-500"
		}) : lucideIcon("folder", Folder, {
			class: "pointer-events-none size-4 text-amber-500"
		});
	}
	if (type === "tsx" || type === "ts") {
		return lucideIcon("file-code", FileCode, {
			class: "pointer-events-none size-4 text-blue-500"
		});
	}
	if (type === "css") {
		return lucideIcon("palette", Palette, {
			class: "pointer-events-none size-4 text-purple-500"
		});
	}
	if (type === "json") {
		return lucideIcon("braces", Braces, {
			class: "pointer-events-none size-4 text-yellow-500"
		});
	}
	if (type === "md") {
		return lucideIcon("file-text", FileText, {
			class: "text-muted-foreground pointer-events-none size-4"
		});
	}
	return lucideIcon("file", File, {
		class: "text-muted-foreground pointer-events-none size-4"
	});
};
const indent = 20;
export default function Pattern() {
	const tree = createTree({
		initialState: {
			expandedItems: ["src", "app", "components"]
		},
		indent,
		rootItemId: "root",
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
		tree: tree
	}, list(() => tree.getItems(), item => item.getId(), item => TreeItem({
		item: item
	}, TreeItemLabel({
		class: "before:bg-background relative before:absolute before:inset-x-0 before:-inset-y-0.5 before:-z-10"
	}, el("span", {
		class: "flex items-center gap-2"
	}, () => getFileIcon(item.getItemData().type, item.isExpanded()), item.getItemName()))))));
}
