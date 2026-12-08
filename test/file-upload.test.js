import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createFileUpload, formatBytes } from "../index.js";

const file = (name, size, type = "image/png") => new File([new Uint8Array(size)], name, { type });

test("formatBytes writes ReUI's compact sizes", () => {
	assert.equal(formatBytes(0), "0 Bytes");
	assert.equal(formatBytes(1024), "1KB");
	assert.equal(formatBytes(1536), "1.5KB");
	assert.equal(formatBytes(5 * 1024 * 1024), "5MB");
});

test("createFileUpload: multiple mode appends, honours maxFiles and maxSize, and reports changes", () => {
	const changes = [];
	const errors = [];
	const upload = createFileUpload({
		multiple: true,
		maxFiles: 3,
		maxSize: 2048,
		accept: "image/*",
		onFilesChange: (files) => changes.push(files.length),
		onError: (list) => errors.push(list)
	});

	upload.addFiles([file("a.png", 10), file("b.png", 20)]);
	assert.deepEqual(upload.state.files.map((item) => item.file.name), ["a.png", "b.png"]);
	assert.deepEqual(changes, [2]);

	upload.addFiles([file("c.png", 10), file("d.png", 10)]);
	assert.equal(upload.state.files.length, 2, "over maxFiles: the batch is refused");
	assert.deepEqual(upload.state.errors, ["You can only upload a maximum of 3 files."]);

	upload.addFiles([file("big.png", 4096)]);
	assert.equal(upload.state.files.length, 2);
	assert.match(upload.state.errors[0], /exceed the maximum size of 2KB/);

	upload.addFiles([file("doc.pdf", 10, "application/pdf")]);
	assert.match(upload.state.errors[0], /not an accepted file type/);
	assert.equal(errors.length, 3);

	upload.removeFile(upload.state.files[0].id);
	assert.deepEqual(upload.state.files.map((item) => item.file.name), ["b.png"]);
	assert.deepEqual(upload.state.errors, []);

	upload.clearFiles();
	assert.deepEqual(upload.state.files, []);
});

test("createFileUpload: single mode replaces the file; initial files show from their url", () => {
	const upload = createFileUpload({
		initialFiles: [{ name: "cover.jpg", size: 100, type: "image/jpeg", url: "https://example.com/cover.jpg", id: "cover" }]
	});

	assert.equal(upload.state.files[0].preview, "https://example.com/cover.jpg");

	upload.addFiles([file("next.png", 10)]);
	assert.deepEqual(upload.state.files.map((item) => item.file.name), ["next.png"]);
});

test("createFileUpload: input() is what openFileDialog clicks; a drop adds files and clears the drag state", () => {
	const upload = createFileUpload({ multiple: true });
	const input = upload.input({ class: "sr-only" });
	const clicks = [];

	assert.equal(input.type, "file");
	assert.equal(input.multiple, true);
	input.addEventListener("click", () => clicks.push(true));
	upload.openFileDialog();
	assert.equal(clicks.length, 1);

	const zone = document.createElement("div");
	const handlers = upload.dropzoneProps();

	zone.addEventListener("dragenter", handlers.ondragenter);
	zone.addEventListener("drop", handlers.ondrop);
	zone.dispatchEvent(new Event("dragenter", { cancelable: true }));
	assert.equal(upload.state.isDragging, true);

	const drop = new Event("drop", { cancelable: true });

	Object.defineProperty(drop, "dataTransfer", { value: { files: [file("x.png", 5)] } });
	zone.dispatchEvent(drop);
	assert.equal(upload.state.isDragging, false);
	assert.deepEqual(upload.state.files.map((item) => item.file.name), ["x.png"]);
});
