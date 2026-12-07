import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { FileType, getFileType, getFileTypeCategory, FILE_TYPE_CATEGORIES, FILE_TYPE_EXTENSION_NAMES } from "../reui/index.js";

const slot = (node, name) => node.querySelector(`[data-slot=${name}]`);
const classes = (node) => node.getAttribute("class").split(" ");

test("getFileType reads names, paths, MIME types, folders and URLs", () => {
	assert.deepEqual([
		"Q3 report.pdf",
		"photos/IMG_2041.HEIC",
		"video/quicktime",
		"audio/webm",
		"image/a.png",
		"assets/",
		".env.local",
		"Dockerfile.dev",
		"Dockerfile.md",
		".dockerignore",
		"go.mod",
		"LICENSE",
		"https://example.com/data.csv?v=2",
		"https://example.com/",
		"invoice #12.pdf",
		"notes",
		".pdf",
		"image",
		"plan.dwg",
		""
	].map(getFileType), [
		"pdf", "heic", "mov", "audio", "png", "folder", "env", "dockerfile", "md", "ignore",
		"go", "txt", "csv", "empty", "pdf", "empty", "pdf", "image", "dwg", "empty"
	]);
});

test("getFileTypeCategory names the family, and unknown extensions are plain files", () => {
	assert.equal(getFileTypeCategory("docx"), "document");
	assert.equal(getFileTypeCategory(".XLSX"), "spreadsheet");
	assert.equal(getFileTypeCategory("folder"), "folder");
	assert.equal(getFileTypeCategory("dwg"), "file");
	assert.equal(getFileTypeCategory(), "empty");
	assert.ok(FILE_TYPE_EXTENSION_NAMES.length > 150);
	assert.ok(!FILE_TYPE_CATEGORIES.includes("file"));
});

test("FileType draws the extension label in its type color and names itself", () => {
	const node = FileType({ type: "pdf" });

	assert.equal(node.getAttribute("role"), "img");
	assert.equal(node.getAttribute("aria-label"), "PDF file");
	assert.equal(node.getAttribute("data-category"), "document");
	assert.ok(classes(node).includes("text-orange-600"));
	assert.ok(classes(node).includes("[--file-type-size:--spacing(10)]"));
	assert.equal(slot(node, "file-type-label").textContent, "PDF");
	assert.equal(slot(node, "file-type-label").style.getPropertyValue("--file-type-chars"), "3");
	assert.equal(slot(node, "file-type-glyph"), null);
});

test("a type's own foreground replaces the white default, as tailwind-merge would", () => {
	const node = FileType({ type: "js" });

	assert.ok(classes(node).includes("[--file-type-foreground:var(--color-yellow-950)]"));
	assert.ok(!classes(node).includes("[--file-type-foreground:white]"));
	assert.ok(classes(FileType({ type: "pdf", variant: "mono" })).includes("[--file-type-foreground:var(--background)]"));
});

test("a family shows its glyph, and a custom label joins the name", () => {
	const folder = FileType({ type: "folder" });

	assert.equal(folder.getAttribute("aria-label"), "Folder");
	assert.equal(slot(folder, "file-type-label"), null);
	assert.ok(slot(folder, "file-type-glyph") !== null);

	const versioned = FileType({ type: "docx", label: "V3", variant: "light" });

	assert.equal(versioned.getAttribute("aria-label"), "V3, DOCX file");
	assert.equal(FileType({ type: "dockerfile" }).getAttribute("aria-label"), "DOCKERFILE file");
	assert.equal(slot(FileType({ type: "pdf", label: null }), "file-type-label"), null);
	assert.ok(slot(FileType({ type: "pdf", glyph: true }), "file-type-glyph") !== null);
});

test("solid draws the flap; labelClassName is merged last", () => {
	const node = FileType({ type: "pdf", variant: "solid", labelClassName: "rounded-full" });
	const label = slot(node, "file-type-label");

	assert.equal(node.querySelectorAll("svg > path").length, 6);
	assert.ok(classes(label).includes("rounded-full"));
	assert.ok(!classes(label).some((name) => name.startsWith("rounded-[var")));
	assert.ok(classes(label).includes("left-1/6"));
	assert.ok(!classes(label).includes("left-[5%]"));
});

test("an icon replaces glyph and label; a factory or a mounted node can mark several files", () => {
	const make = () => document.createElementNS("http://www.w3.org/2000/svg", "svg");
	const shared = make();
	const first = FileType({ type: "pdf", icon: shared });
	const second = FileType({ type: "pdf", icon: shared, variant: "solid" });
	const third = FileType({ type: "zip", icon: make });

	[first, second, third].forEach((node) => {
		assert.ok(slot(node, "file-type-custom-icon").firstChild !== null);
		assert.equal(slot(node, "file-type-label"), null);
	});
	assert.ok(slot(first, "file-type-custom-icon").firstChild === shared);
	assert.ok(slot(second, "file-type-custom-icon").firstChild !== shared);
});

test("FileType follows a thunk type, size and variant", () => {
	const s = state({ value: "Q3 report.pdf", size: "mini", variant: "outline" });
	const node = FileType({ type: () => getFileType(s.value), size: () => s.size, variant: () => s.variant });

	assert.equal(node.getAttribute("aria-label"), "PDF file");
	assert.ok(classes(node).includes("[--file-type-size:--spacing(4.5)]"));
	s.value = "assets/";
	assert.equal(node.getAttribute("aria-label"), "Folder");
	assert.ok(classes(node).includes("text-violet-600"));
	assert.ok(slot(node, "file-type-glyph") !== null);
	assert.equal(slot(node, "file-type-label"), null);
	s.size = "xl";
	s.variant = "mono";
	assert.ok(classes(node).includes("[--file-type-size:--spacing(14)]"));
	assert.ok(classes(node).includes("text-muted-foreground"));
	assert.equal(node.getAttribute("data-variant"), "mono");
});

test("className recolors a type and extra props reach the root", () => {
	const node = FileType({ type: "dwg", className: "text-teal-700", "aria-hidden": "true" });

	assert.ok(classes(node).includes("text-teal-700"));
	assert.ok(!classes(node).includes("text-zinc-500"));
	assert.equal(node.getAttribute("aria-hidden"), "true");
	assert.equal(node.getAttribute("aria-label"), "DWG file");
});
