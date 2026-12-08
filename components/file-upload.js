/**
 * components/file-upload.js — createFileUpload: the headless file picker
 * behind ReUI's file-upload patterns (its `useFileUpload` hook), as a qrp
 * controller. It owns the file list, the drag state and the validation errors;
 * the markup is yours.
 *
 *   const upload = createFileUpload({ accept: "image/*", multiple: true, maxFiles: 4 });
 *
 *   el("div", Object.assign({
 *     "data-dragging": () => upload.state.isDragging || null,
 *     onclick: upload.openFileDialog
 *   }, upload.dropzoneProps()),
 *     upload.input({ class: "sr-only" }),
 *     list(() => upload.state.files, (item) => item.id, (item) => el("li", {}, () => item.file.name))
 *   )
 *
 * `state` is reactive: `files` ({ file, id, preview } — `file` is a File or
 * the metadata of an already uploaded one), `isDragging`, `errors`.
 * https://reui.io/patterns/file-upload
 */

import { el, state as reactive, untracked } from "@nemanjan00/qrp";

/**
 * "1.5MB"-style size, as ReUI writes it (no space before the unit).
 *
 * @param {number} bytes
 * @param {number} [decimals]
 * @returns {string}
 */
export const formatBytes = (bytes, decimals = 2) => {
	if(bytes === 0) {
		return "0 Bytes";
	}

	const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
	const index = Math.floor(Math.log(bytes) / Math.log(1024));

	return Number.parseFloat((bytes / 1024 ** index).toFixed(decimals < 0 ? 0 : decimals)) + sizes[index];
};

const isFile = (file) => typeof File !== "undefined" && file instanceof File;

const accepts = (accept, file) => {
	if(accept === "*") {
		return true;
	}

	const extension = `.${file.name.split(".").pop()}`.toLowerCase();
	const type = file.type || "";

	return accept.split(",").map((entry) => entry.trim()).some((entry) => {
		if(entry.startsWith(".")) {
			return extension === entry.toLowerCase();
		}

		if(entry.endsWith("/*")) {
			return type.startsWith(`${entry.split("/")[0]}/`);
		}

		return type === entry;
	});
};

const revoke = (item) => {
	if(item.preview && isFile(item.file) && item.file.type.startsWith("image/")) {
		URL.revokeObjectURL(item.preview);
	}
};

/**
 * @typedef {object} FileUploadOptions
 * @property {number} [maxFiles] only checked with `multiple` (default: no limit)
 * @property {number} [maxSize] in bytes (default: no limit)
 * @property {string} [accept] the input's accept list (default "*")
 * @property {boolean} [multiple] default false: a new file replaces the old one
 * @property {Array<{ name: string, size: number, type: string, url: string, id: string }>} [initialFiles]
 *   files already uploaded, shown from their `url`
 * @property {Function} [onFilesChange] (files) => void
 * @property {Function} [onFilesAdded] (addedFiles) => void
 * @property {Function} [onError] (errors: string[]) => void
 */

/**
 * Create a file-upload controller.
 *
 * @param {FileUploadOptions} [options]
 * @returns {object} `{ state, addFiles, removeFile, clearFiles, clearErrors,
 *   openFileDialog, input, getInputProps, dropzoneProps, handleDragEnter,
 *   handleDragLeave, handleDragOver, handleDrop, handleFileChange }`
 */
export const createFileUpload = (options = {}) => {
	const maxFiles = options.maxFiles === undefined ? Number.POSITIVE_INFINITY : options.maxFiles;
	const maxSize = options.maxSize === undefined ? Number.POSITIVE_INFINITY : options.maxSize;
	const accept = options.accept || "*";
	const multiple = Boolean(options.multiple);
	const notify = (name, value) => {
		if(options[name]) {
			options[name](value);
		}
	};

	const state = reactive({
		files: (options.initialFiles || []).map((file) => ({ file, id: file.id, preview: file.url })),
		isDragging: false,
		errors: []
	});
	const inputs = [];

	const resetInputs = () => inputs.forEach((node) => {
		node.value = "";
	});

	const validate = (file) => {
		if(file.size > maxSize) {
			return `File "${file.name}" exceeds the maximum size of ${formatBytes(maxSize)}.`;
		}

		return accepts(accept, file) ? null : `File "${file.name}" is not an accepted file type.`;
	};

	const clearFiles = () => {
		state.files.forEach(revoke);
		resetInputs();
		state.files = [];
		state.errors = [];
		notify("onFilesChange", state.files);
	};

	// Mirrors ReUI's hook step by step, quirks included: in multiple mode a
	// duplicate (same name and size) silently drops the whole batch.
	const addFiles = (incoming) => untracked(() => {
		const batch = Array.from(incoming || []);

		if(batch.length === 0) {
			return;
		}

		state.errors = [];

		if(!multiple) {
			clearFiles();
		}

		if(multiple && maxFiles !== Number.POSITIVE_INFINITY && state.files.length + batch.length > maxFiles) {
			const errors = [`You can only upload a maximum of ${maxFiles} files.`];

			notify("onError", errors);
			state.errors = errors;
			return;
		}

		const duplicate = multiple && batch.some((file) => state.files.some((entry) => entry.file.name === file.name && entry.file.size === file.size));

		if(duplicate) {
			return;
		}

		// In order, one file at a time: ids draw from Math.random as ReUI's do.
		const results = batch.map((file) => {
			if(file.size > maxSize) {
				return { error: multiple ? `Some files exceed the maximum size of ${formatBytes(maxSize)}.` : `File exceeds the maximum size of ${formatBytes(maxSize)}.` };
			}

			const error = validate(file);

			return error ? { error } : {
				item: {
					file,
					id: `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
					preview: isFile(file) ? URL.createObjectURL(file) : file.url
				}
			};
		});
		const errors = results.filter((result) => result.error).map((result) => result.error);
		const valid = results.filter((result) => result.item).map((result) => result.item);

		if(valid.length > 0) {
			notify("onFilesAdded", valid);
			state.files = multiple ? state.files.concat(valid) : valid;
			state.errors = errors;
			notify("onFilesChange", state.files);
		} else if(errors.length > 0) {
			notify("onError", errors);
			state.errors = errors;
		}

		resetInputs();
	});

	const removeFile = (id) => untracked(() => {
		const target = state.files.find((item) => item.id === id);

		if(target) {
			revoke(target);
		}

		state.files = state.files.filter((item) => item.id !== id);
		state.errors = [];
		notify("onFilesChange", state.files);
	});

	const clearErrors = () => {
		state.errors = [];
	};

	const stop = (event) => {
		event.preventDefault();
		event.stopPropagation();
	};

	const handleDragEnter = (event) => {
		stop(event);
		state.isDragging = true;
	};

	const handleDragLeave = (event) => {
		stop(event);

		if(event.currentTarget && event.relatedTarget && event.currentTarget.contains(event.relatedTarget)) {
			return;
		}

		state.isDragging = false;
	};

	const handleDragOver = stop;

	const handleDrop = (event) => {
		stop(event);
		state.isDragging = false;

		if(inputs.some((node) => node.disabled)) {
			return;
		}

		const files = event.dataTransfer ? event.dataTransfer.files : null;

		if(files && files.length > 0) {
			addFiles(multiple ? files : [files[0]]);
		}
	};

	const handleFileChange = (event) => {
		if(event.target.files && event.target.files.length > 0) {
			addFiles(event.target.files);
		}
	};

	const openFileDialog = () => {
		if(inputs[0]) {
			inputs[0].click();
		}
	};

	/** el() props for the file input (no element: use `input()` to build one the controller can open). */
	const getInputProps = (props = {}) => Object.assign({}, props, {
		type: "file",
		onchange: handleFileChange,
		accept: props.accept || accept,
		multiple: props.multiple === undefined ? multiple : props.multiple
	});

	/** The hidden `<input type="file">` that `openFileDialog()` clicks. */
	const input = (props = {}) => {
		const node = el("input", getInputProps(props));

		inputs.push(node);

		return node;
	};

	/** Drag-and-drop listeners for a dropzone element, as el() props. */
	const dropzoneProps = () => ({
		ondragenter: handleDragEnter,
		ondragleave: handleDragLeave,
		ondragover: handleDragOver,
		ondrop: handleDrop
	});

	return {
		state,
		addFiles,
		removeFile,
		clearFiles,
		clearErrors,
		openFileDialog,
		input,
		getInputProps,
		dropzoneProps,
		handleDragEnter,
		handleDragLeave,
		handleDragOver,
		handleDrop,
		handleFileChange
	};
};
