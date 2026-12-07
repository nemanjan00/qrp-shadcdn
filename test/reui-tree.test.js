import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, list } from "../index.js";
import { Tree, TreeItem, TreeItemLabel, createTree, hotkeysCoreFeature, syncDataLoaderFeature } from "../reui/index.js";

const items = {
	root: { name: "Root", children: ["src", "readme"] },
	src: { name: "src", children: ["app", "lib"] },
	app: { name: "app.js" },
	lib: { name: "lib", children: ["util"] },
	util: { name: "util.js" },
	readme: { name: "README.md" }
};

const mount = (options) => {
	const tree = createTree(Object.assign({
		rootItemId: "root",
		getItemName: (item) => item.getItemData().name,
		isItemFolder: (item) => Boolean(item.getItemData().children),
		dataLoader: { getItem: (id) => items[id], getChildren: (id) => items[id].children || [] },
		features: [syncDataLoaderFeature, hotkeysCoreFeature]
	}, options || {}));
	const node = Tree({ tree, indent: 16, "aria-label": "Files" },
		list(() => tree.getItems(), (item) => item.getId(), (item) => TreeItem({ item }, TreeItemLabel())));
	const host = el("div");

	host.append(node);
	document.body.append(host);

	return { tree, node, cleanup: () => host.remove() };
};

const rows = (node) => Array.from(node.querySelectorAll("[data-slot=tree-item]"));
const names = (node) => rows(node).map((row) => row.getAttribute("aria-label"));
const key = (node, name) => node.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

test("createTree flattens the expanded items with tree aria", () => {
	const { node, cleanup } = mount({ initialState: { expandedItems: ["src"] } });
	const [src, app] = rows(node);

	assert.equal(node.getAttribute("role"), "tree");
	assert.equal(node.style.getPropertyValue("--tree-indent"), "16px");
	assert.deepEqual(names(node), ["src", "app.js", "lib", "README.md"]);
	assert.equal(src.getAttribute("role"), "treeitem");
	assert.equal(src.getAttribute("aria-expanded"), "true");
	assert.equal(src.getAttribute("aria-level"), "1");
	assert.equal(src.getAttribute("tabindex"), "0", "the first row is the tab stop");
	assert.equal(app.getAttribute("aria-level"), "2");
	assert.equal(app.getAttribute("aria-expanded"), null, "files have no expanded state");
	assert.equal(app.getAttribute("aria-posinset"), "1");
	assert.equal(app.getAttribute("aria-setsize"), "2");
	assert.equal(app.getAttribute("tabindex"), "-1");
	assert.equal(app.style.getPropertyValue("--tree-padding"), "16px");
	assert.equal(app.querySelector("[data-slot=tree-item-label]").textContent, "app.js");
	cleanup();
});

test("clicking a folder toggles it and focuses it", () => {
	const { node, tree, cleanup } = mount();

	assert.deepEqual(names(node), ["src", "README.md"]);
	rows(node)[0].click();
	assert.deepEqual(names(node), ["src", "app.js", "lib", "README.md"]);
	rows(node)[2].click();
	assert.deepEqual(names(node), ["src", "app.js", "lib", "util.js", "README.md"]);
	assert.equal(tree.getFocusedItem().getId(), "lib");
	assert.equal(rows(node)[2].getAttribute("tabindex"), "0");
	rows(node)[0].click();
	assert.deepEqual(names(node), ["src", "README.md"]);
	cleanup();
});

test("arrow keys, Home and End move focus and expand/collapse", () => {
	const { node, tree, cleanup } = mount();

	key(node, "ArrowRight");
	assert.deepEqual(tree.getState().expandedItems, ["src"]);
	key(node, "ArrowRight");
	assert.equal(tree.getFocusedItem().getId(), "app");
	assert.ok(document.activeElement === rows(node)[1]);
	key(node, "ArrowDown");
	assert.equal(tree.getFocusedItem().getId(), "lib");
	key(node, "ArrowLeft");
	assert.equal(tree.getFocusedItem().getId(), "src", "a collapsed child goes to its parent");
	key(node, "ArrowLeft");
	assert.deepEqual(names(node), ["src", "README.md"]);
	key(node, "End");
	assert.equal(tree.getFocusedItem().getId(), "readme");
	key(node, "ArrowDown");
	assert.equal(tree.getFocusedItem().getId(), "readme", "stays on the last row");
	key(node, "Home");
	assert.equal(tree.getFocusedItem().getId(), "src");
	assert.ok(document.activeElement === rows(node)[0]);
	cleanup();
});

test("without hotkeysCoreFeature the keys do nothing", () => {
	const { node, tree, cleanup } = mount({ features: [syncDataLoaderFeature] });

	key(node, "ArrowDown");
	assert.equal(tree.getFocusedItem().getId(), "src");
	cleanup();
});

test("onPrimaryAction sees clicks", () => {
	const seen = [];
	const { node, cleanup } = mount({ onPrimaryAction: (item) => seen.push(item.getId()) });

	rows(node)[1].click();
	assert.deepEqual(seen, ["readme"]);
	cleanup();
});
