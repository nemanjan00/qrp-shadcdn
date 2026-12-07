/** FileType — a page icon for a file format (ReUI, MIT, Keenthemes). */

import type { BaseProps, ClassValue, MaybeThunk, QsComponent } from "../index.js";

/** The family a type belongs to. It picks the glyph and the default color. */
export type FileTypeCategory =
	| "archive"
	| "audio"
	| "code"
	| "design"
	| "document"
	| "empty"
	| "executable"
	| "file"
	| "folder"
	| "font"
	| "image"
	| "presentation"
	| "spreadsheet"
	| "video";

/** A known extension or family; any other string renders as a neutral file. */
export type FileTypeName = string;

export type FileTypeVariant = "outline" | "solid" | "light" | "mono";

export type FileTypeSize = "mini" | "xs" | "sm" | "default" | "lg" | "xl";

export interface FileTypeProps extends BaseProps {
	/** An extension (`"pdf"`, `".docx"`), a family (`"image"`, `"folder"`) or `"empty"`. Use `getFileType` for a name or MIME type. */
	type?: MaybeThunk<FileTypeName>;
	/** `mono` draws every type in the theme's gray. Default `"outline"`. */
	variant?: MaybeThunk<FileTypeVariant>;
	/** A preset box size. A `size-*` class overrides it. Default `"default"`. */
	size?: MaybeThunk<FileTypeSize>;
	/** Replaces the extension label; `null` or `""` hides it. */
	label?: MaybeThunk<string | Node | null>;
	/** Shows the family glyph instead of the label. */
	glyph?: MaybeThunk<boolean>;
	/** A custom icon drawn in place of the glyph and the label. A factory is called per render; a mounted node is cloned. */
	icon?: Node | (() => Node);
	/** Classes for the label band, merged last. Recolor its text with `*:text-*`. */
	labelClassName?: string;
}

export const FileType: QsComponent<FileTypeProps>;
export const FILE_TYPE_CATEGORIES: readonly Exclude<FileTypeCategory, "file">[];
export const FILE_TYPE_EXTENSION_NAMES: readonly string[];
export function getFileType(value: string): FileTypeName;
export function getFileTypeCategory(type?: string): FileTypeCategory;
export function fileTypeVariants(props?: { size?: MaybeThunk<FileTypeSize>; class?: ClassValue }): string | (() => string);
