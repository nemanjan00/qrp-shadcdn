// Types for components/file-upload.js (re-exported from index.d.ts).
import type { Props } from "@nemanjan00/qrp";

/** An already uploaded file, shown from its `url`. */
export interface FileMetadata {
	name: string;
	size: number;
	type: string;
	url: string;
	id: string;
}

export interface FileWithPreview {
	file: File | FileMetadata;
	id: string;
	preview?: string;
}

export interface FileUploadOptions {
	/** Only checked with `multiple`; default no limit. */
	maxFiles?: number;
	/** In bytes; default no limit. */
	maxSize?: number;
	/** The input's accept list; default "*". */
	accept?: string;
	/** Default false: a new file replaces the old one. */
	multiple?: boolean;
	initialFiles?: FileMetadata[];
	onFilesChange?: (files: FileWithPreview[]) => void;
	onFilesAdded?: (addedFiles: FileWithPreview[]) => void;
	onError?: (errors: string[]) => void;
}

/** Reactive (qrp `state`). */
export interface FileUploadState {
	files: FileWithPreview[];
	isDragging: boolean;
	errors: string[];
}

export interface FileUpload {
	state: FileUploadState;
	addFiles(files: FileList | File[]): void;
	removeFile(id: string): void;
	clearFiles(): void;
	clearErrors(): void;
	/** Clicks the first input built with `input()`. */
	openFileDialog(): void;
	/** Build the `<input type="file">` the controller reads and opens. */
	input(props?: Props): HTMLInputElement;
	/** el() props for a file input built elsewhere. */
	getInputProps(props?: Props): Props;
	/** ondragenter/ondragleave/ondragover/ondrop for a dropzone. */
	dropzoneProps(): Props;
	handleDragEnter(event: DragEvent): void;
	handleDragLeave(event: DragEvent): void;
	handleDragOver(event: DragEvent): void;
	handleDrop(event: DragEvent): void;
	handleFileChange(event: Event): void;
}

/** ReUI's useFileUpload as a qrp controller. */
export function createFileUpload(options?: FileUploadOptions): FileUpload;

/** "1.5MB"-style size, as ReUI writes it. */
export function formatBytes(bytes: number, decimals?: number): string;
