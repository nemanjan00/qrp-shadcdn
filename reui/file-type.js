/**
 * reui/file-type.js — FileType: a page icon for a file format, with a colored
 * extension band or a family glyph. `type` (extension, family or "empty"),
 * `variant: "outline" | "solid" | "light" | "mono"`, `size`, `label`,
 * `glyph`, `icon`, `labelClassName`. `type`, `label`, `variant` and `size`
 * may be thunks. `getFileType(nameOrMime)` resolves a file name, path, URL or
 * MIME type to a `type`; `getFileTypeCategory(type)` names its family.
 * Ported from ReUI (https://reui.io/docs/components/file-type, MIT, Keenthemes).
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, pick, variants, cn, read } from "../utils/index.js";

/**
 * The color of a format with no brand or family color of its own. A solid page
 * in it reads lighter, and its glyph turns dark gray.
 */
const NEUTRAL = "text-zinc-500 [--file-type-fill:color-mix(in_oklab,currentColor_45%,white)] [--file-type-glyph:color-mix(in_oklab,currentColor_80%,black)]";
/** Yellow takes dark text, as the JavaScript logo does. */
const YELLOW = "text-yellow-500 [--file-type-foreground:var(--color-yellow-950)]";

/** The family colors, which a format without a brand color of its own takes. */
const CATEGORY_COLORS = {
	archive: NEUTRAL,
	audio: "text-pink-600",
	code: "text-blue-600",
	design: "text-purple-600",
	document: "text-blue-600",
	empty: NEUTRAL,
	executable: NEUTRAL,
	file: NEUTRAL,
	folder: "text-violet-600",
	font: NEUTRAL,
	image: "text-violet-600",
	presentation: "text-red-600",
	spreadsheet: "text-green-600",
	video: "text-blue-600"
};

const CATEGORY_NAMES = {
	archive: "Archive",
	audio: "Audio file",
	code: "Code file",
	design: "Design file",
	document: "Document",
	empty: "File",
	executable: "Application",
	file: "File",
	folder: "Folder",
	font: "Font file",
	image: "Image",
	presentation: "Presentation",
	spreadsheet: "Spreadsheet",
	video: "Video"
};

/**
 * Known extensions: the brand's color, else the family's, else neutral. Every
 * color is the 600 step, so white label text holds 3:1 or better.
 */
const FILE_TYPE_EXTENSIONS = {
	// Documents
	pdf: { category: "document", color: "text-orange-600" },
	doc: { category: "document", color: "text-blue-600" },
	docx: { category: "document", color: "text-blue-600" },
	odt: { category: "document", color: "text-blue-600" },
	rtf: { category: "document", color: "text-blue-600" },
	pages: { category: "document", color: "text-amber-600" },
	txt: { category: "document", color: NEUTRAL },
	md: { category: "document", color: NEUTRAL },
	log: { category: "document", color: NEUTRAL },
	mdx: { category: "document", color: YELLOW },
	mdc: { category: "document", color: NEUTRAL },
	eml: { category: "document", color: NEUTRAL },
	srt: { category: "document", color: NEUTRAL },
	vtt: { category: "document", color: NEUTRAL },
	// Spreadsheets
	xls: { category: "spreadsheet", color: "text-green-600" },
	xlsx: { category: "spreadsheet", color: "text-green-600" },
	xlsm: { category: "spreadsheet", color: "text-green-600" },
	ods: { category: "spreadsheet", color: "text-green-600" },
	csv: { category: "spreadsheet", color: "text-green-600" },
	tsv: { category: "spreadsheet", color: "text-green-600" },
	numbers: { category: "spreadsheet", color: "text-green-600", label: "NUM" },
	parquet: { category: "spreadsheet", color: NEUTRAL, label: "PARQ" },
	sqlite: { category: "spreadsheet", color: "text-sky-600" },
	db: { category: "spreadsheet", color: NEUTRAL },
	// Presentations
	ppt: { category: "presentation", color: "text-red-600" },
	pptx: { category: "presentation", color: "text-red-600" },
	odp: { category: "presentation", color: "text-red-600" },
	key: { category: "presentation", color: "text-blue-600" },
	// Images
	png: { category: "image", color: YELLOW },
	jpg: { category: "image", color: "text-violet-600" },
	jpeg: { category: "image", color: "text-violet-600" },
	gif: { category: "image", color: "text-violet-600" },
	webp: { category: "image", color: "text-violet-600" },
	avif: { category: "image", color: "text-violet-600" },
	heic: { category: "image", color: "text-violet-600" },
	bmp: { category: "image", color: "text-violet-600" },
	tif: { category: "image", color: "text-violet-600" },
	tiff: { category: "image", color: "text-violet-600" },
	ico: { category: "image", color: "text-violet-600" },
	raw: { category: "image", color: NEUTRAL },
	svg: { category: "image", color: YELLOW },
	jxl: { category: "image", color: "text-violet-600" },
	// Video
	mp4: { category: "video", color: "text-blue-600" },
	mov: { category: "video", color: "text-blue-600" },
	avi: { category: "video", color: "text-blue-600" },
	mkv: { category: "video", color: "text-blue-600" },
	webm: { category: "video", color: "text-blue-600" },
	mpeg: { category: "video", color: "text-blue-600" },
	mpg: { category: "video", color: "text-blue-600" },
	wmv: { category: "video", color: "text-blue-600" },
	m3u8: { category: "video", color: "text-blue-600" },
	// Audio
	mp3: { category: "audio", color: "text-pink-600" },
	wav: { category: "audio", color: "text-pink-600" },
	aac: { category: "audio", color: "text-pink-600" },
	flac: { category: "audio", color: "text-pink-600" },
	ogg: { category: "audio", color: "text-pink-600" },
	m4a: { category: "audio", color: "text-pink-600" },
	aiff: { category: "audio", color: "text-pink-600" },
	opus: { category: "audio", color: "text-pink-600" },
	// Code and data
	js: { category: "code", color: YELLOW },
	jsx: { category: "code", color: YELLOW },
	mjs: { category: "code", color: YELLOW },
	ts: { category: "code", color: "text-blue-600" },
	tsx: { category: "code", color: "text-blue-600" },
	html: { category: "code", color: "text-orange-600" },
	htm: { category: "code", color: "text-orange-600" },
	css: { category: "code", color: "text-purple-600" },
	scss: { category: "code", color: "text-pink-600" },
	json: { category: "code", color: NEUTRAL },
	xml: { category: "code", color: NEUTRAL },
	yaml: { category: "code", color: NEUTRAL },
	yml: { category: "code", color: NEUTRAL },
	sql: { category: "code", color: NEUTRAL },
	py: { category: "code", color: "text-blue-600" },
	java: { category: "code", color: "text-orange-600" },
	php: { category: "code", color: "text-indigo-600" },
	rb: { category: "code", color: "text-red-600" },
	go: { category: "code", color: "text-cyan-600" },
	rs: { category: "code", color: "text-orange-600" },
	c: { category: "code", color: NEUTRAL },
	cpp: { category: "code", color: "text-blue-600" },
	h: { category: "code", color: NEUTRAL },
	cs: { category: "code", color: "text-purple-600" },
	sh: { category: "code", color: "text-green-600" },
	rss: { category: "code", color: "text-orange-600" },
	cjs: { category: "code", color: YELLOW },
	mts: { category: "code", color: "text-blue-600" },
	vue: { category: "code", color: "text-emerald-600" },
	svelte: { category: "code", color: "text-orange-600" },
	astro: { category: "code", color: "text-orange-600" },
	graphql: { category: "code", color: "text-pink-600", label: "GQL" },
	gql: { category: "code", color: "text-pink-600" },
	prisma: { category: "code", color: "text-sky-600" },
	wasm: { category: "code", color: "text-indigo-600" },
	map: { category: "code", color: NEUTRAL },
	kt: { category: "code", color: "text-violet-600" },
	kts: { category: "code", color: "text-violet-600" },
	swift: { category: "code", color: "text-red-600" },
	dart: { category: "code", color: "text-teal-600" },
	lua: { category: "code", color: "text-blue-600" },
	r: { category: "code", color: "text-sky-600" },
	scala: { category: "code", color: "text-rose-600" },
	ex: { category: "code", color: "text-purple-600" },
	exs: { category: "code", color: "text-purple-600" },
	hpp: { category: "code", color: "text-blue-600" },
	cc: { category: "code", color: "text-blue-600" },
	cu: { category: "code", color: "text-green-600" },
	ps1: { category: "code", color: "text-blue-600" },
	bat: { category: "code", color: "text-green-600" },
	bash: { category: "code", color: "text-green-600" },
	zsh: { category: "code", color: "text-green-600" },
	gradle: { category: "code", color: "text-cyan-600" },
	ipynb: { category: "code", color: "text-orange-600" },
	// Config and infrastructure
	env: { category: "code", color: NEUTRAL },
	toml: { category: "code", color: NEUTRAL },
	ini: { category: "code", color: NEUTRAL },
	conf: { category: "code", color: NEUTRAL },
	jsonc: { category: "code", color: NEUTRAL },
	lock: { category: "code", color: NEUTRAL },
	git: { category: "code", color: "text-red-600" },
	ignore: { category: "code", color: NEUTRAL },
	dockerfile: { category: "code", color: "text-blue-600", label: "DOCK" },
	makefile: { category: "code", color: "text-green-600", label: "MAKE" },
	tf: { category: "code", color: "text-purple-600" },
	tfvars: { category: "code", color: "text-purple-600" },
	hcl: { category: "code", color: "text-purple-600" },
	proto: { category: "code", color: "text-blue-600" },
	jsonl: { category: "code", color: NEUTRAL },
	ndjson: { category: "code", color: NEUTRAL },
	diff: { category: "code", color: NEUTRAL },
	patch: { category: "code", color: NEUTRAL },
	pem: { category: "code", color: NEUTRAL },
	crt: { category: "code", color: NEUTRAL },
	// Archives
	zip: { category: "archive", color: NEUTRAL },
	rar: { category: "archive", color: NEUTRAL },
	"7z": { category: "archive", color: NEUTRAL },
	tar: { category: "archive", color: NEUTRAL },
	gz: { category: "archive", color: NEUTRAL },
	tgz: { category: "archive", color: NEUTRAL },
	bz2: { category: "archive", color: NEUTRAL },
	xz: { category: "archive", color: NEUTRAL },
	zst: { category: "archive", color: NEUTRAL },
	jar: { category: "archive", color: "text-orange-600" },
	whl: { category: "archive", color: "text-blue-600" },
	// Model weights, packed like an archive
	safetensors: { category: "archive", color: NEUTRAL, label: "SAFE" },
	gguf: { category: "archive", color: NEUTRAL },
	onnx: { category: "archive", color: NEUTRAL },
	pt: { category: "archive", color: "text-red-600" },
	// Design
	fig: { category: "design", color: "text-purple-600" },
	sketch: { category: "design", color: "text-amber-600" },
	psd: { category: "design", color: "text-sky-600" },
	ai: { category: "design", color: "text-orange-600" },
	eps: { category: "design", color: "text-purple-600" },
	indd: { category: "design", color: "text-pink-600" },
	aep: { category: "design", color: "text-violet-600" },
	xd: { category: "design", color: "text-fuchsia-600" },
	// Applications
	exe: { category: "executable", color: NEUTRAL },
	msi: { category: "executable", color: NEUTRAL },
	dmg: { category: "executable", color: NEUTRAL },
	apk: { category: "executable", color: "text-green-600" },
	deb: { category: "executable", color: "text-rose-600" },
	iso: { category: "executable", color: NEUTRAL },
	app: { category: "executable", color: NEUTRAL },
	pkg: { category: "executable", color: NEUTRAL },
	ipa: { category: "executable", color: NEUTRAL },
	aab: { category: "executable", color: "text-green-600" },
	rpm: { category: "executable", color: "text-red-600" },
	// Fonts
	ttf: { category: "font", color: NEUTRAL },
	otf: { category: "font", color: NEUTRAL },
	woff: { category: "font", color: NEUTRAL },
	woff2: { category: "font", color: NEUTRAL }
};

/** The families that can be passed as a `type` on their own, glyph only. */
export const FILE_TYPE_CATEGORIES = Object.freeze([
	"archive",
	"audio",
	"code",
	"design",
	"document",
	"empty",
	"executable",
	"folder",
	"font",
	"image",
	"presentation",
	"spreadsheet",
	"video"
]);

/** Every extension the table knows, in table order (documents first, fonts last). */
export const FILE_TYPE_EXTENSION_NAMES = Object.freeze(Object.keys(FILE_TYPE_EXTENSIONS));

const has = (record, key) => Object.prototype.hasOwnProperty.call(record, key);

const isCategory = (value) => FILE_TYPE_CATEGORIES.includes(value);

/**
 * @param {string} [type]
 * @returns {{ type: string, category: string, label?: string, color: string }}
 */
const resolveFileType = (type) => {
	const key = String(type === undefined || type === null ? "" : type).trim().toLowerCase().replace(/^\.+/, "");

	if(!key || key === "empty") {
		return { type: "empty", category: "empty", color: CATEGORY_COLORS.empty };
	}

	if(has(FILE_TYPE_EXTENSIONS, key)) {
		const extension = FILE_TYPE_EXTENSIONS[key];

		return {
			type: key,
			category: extension.category,
			label: extension.label === undefined ? key.toUpperCase() : extension.label,
			color: extension.color
		};
	}

	if(isCategory(key)) {
		return { type: key, category: key, color: CATEGORY_COLORS[key] };
	}

	return { type: key, category: "file", label: key.toUpperCase(), color: CATEGORY_COLORS.file };
};

/**
 * MIME types whose subtype does not name the extension. Anything else under
 * image/, video/, audio/ or font/ falls back to its family.
 */
const MIME_TYPES = {
	"application/pdf": "pdf",
	"application/msword": "doc",
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document":
		"docx",
	"application/vnd.oasis.opendocument.text": "odt",
	"application/rtf": "rtf",
	"application/vnd.ms-excel": "xls",
	"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
	"application/vnd.oasis.opendocument.spreadsheet": "ods",
	"application/vnd.ms-powerpoint": "ppt",
	"application/vnd.openxmlformats-officedocument.presentationml.presentation":
		"pptx",
	"application/vnd.oasis.opendocument.presentation": "odp",
	"application/vnd.ms-excel.sheet.macroenabled.12": "xlsm",
	"application/vnd.apple.keynote": "key",
	"application/zip": "zip",
	"application/x-zip-compressed": "zip",
	"application/vnd.rar": "rar",
	"application/x-rar-compressed": "rar",
	"application/x-7z-compressed": "7z",
	"application/x-tar": "tar",
	"application/gzip": "gz",
	"application/x-gzip": "gz",
	"application/x-bzip2": "bz2",
	"application/json": "json",
	"application/xml": "xml",
	"application/yaml": "yaml",
	"application/x-yaml": "yaml",
	"application/rss+xml": "rss",
	"application/javascript": "js",
	"application/x-httpd-php": "php",
	"application/x-sh": "sh",
	"application/x-msdownload": "exe",
	"application/x-msi": "msi",
	"application/vnd.android.package-archive": "apk",
	"application/vnd.debian.binary-package": "deb",
	"application/x-apple-diskimage": "dmg",
	"application/x-iso9660-image": "iso",
	"application/x-font-ttf": "ttf",
	"application/font-woff": "woff",
	"application/postscript": "eps",
	"application/vnd.adobe.photoshop": "psd",
	"image/vnd.adobe.photoshop": "psd",
	"image/jpeg": "jpg",
	"image/svg+xml": "svg",
	"image/x-icon": "ico",
	"image/vnd.microsoft.icon": "ico",
	"video/quicktime": "mov",
	"video/x-msvideo": "avi",
	"video/x-matroska": "mkv",
	"audio/mpeg": "mp3",
	"audio/wav": "wav",
	"audio/x-wav": "wav",
	"audio/mp4": "m4a",
	"audio/x-m4a": "m4a",
	"audio/x-flac": "flac",
	"audio/x-aiff": "aiff",
	"video/x-ms-wmv": "wmv",
	"text/plain": "txt",
	"text/markdown": "md",
	"text/x-markdown": "md",
	"text/x-python": "py",
	"text/x-c": "c",
	"text/yaml": "yaml",
	"text/csv": "csv",
	"text/tab-separated-values": "tsv",
	"text/html": "html",
	"text/css": "css",
	"text/javascript": "js",
	"text/xml": "xml",
	"application/node": "cjs",
	"application/java-archive": "jar",
	"application/x-ipynb+json": "ipynb",
	"application/x-ndjson": "ndjson",
	"application/vnd.sqlite3": "sqlite",
	"application/x-sqlite3": "sqlite",
	"application/vnd.apple.mpegurl": "m3u8",
	"application/x-mpegurl": "m3u8",
	"application/x-subrip": "srt",
	"message/rfc822": "eml",
	"application/x-rpm": "rpm",
	"application/x-pem-file": "pem",
	"application/x-x509-ca-cert": "crt",
	"application/pkix-cert": "crt",
	"application/zstd": "zst",
	"application/x-xz": "xz",
	"text/x-c++src": "cpp",
	"text/x-c++hdr": "hpp",
	"text/x-kotlin": "kt",
	"text/x-swift": "swift",
	"text/x-rsrc": "r",
	"text/x-lua": "lua",
	"text/x-scala": "scala",
	"text/x-diff": "diff",
	"text/x-patch": "patch",
	"text/x-makefile": "makefile"
};

/**
 * Names that carry their type with no extension of their own, or with one
 * that names something else ("go.mod" is not a tracker module).
 */
const FILE_NAMES = {
	containerfile: "dockerfile",
	gnumakefile: "makefile",
	".dev.vars": "env",
	".gitignore": "git",
	".gitattributes": "git",
	".gitmodules": "git",
	".gitkeep": "git",
	".gitconfig": "git",
	".git-blame-ignore-revs": "git",
	".mailmap": "git",
	"bun.lockb": "lock",
	"go.sum": "lock",
	"go.mod": "go",
	"go.work": "go",
	gemfile: "rb",
	rakefile: "rb",
	brewfile: "rb",
	podfile: "rb",
	vagrantfile: "rb",
	fastfile: "rb",
	".bashrc": "bash",
	".bash_profile": "bash",
	".bash_aliases": "bash",
	".bash_logout": "bash",
	".zshrc": "zsh",
	".zprofile": "zsh",
	".zshenv": "zsh",
	".zlogin": "zsh",
	".envrc": "sh",
	".profile": "sh",
	".editorconfig": "ini",
	".npmrc": "ini",
	".pypirc": "ini",
	".flake8": "ini",
	".pylintrc": "ini",
	".coveragerc": "ini",
	caddyfile: "conf",
	".htaccess": "conf",
	".babelrc": "json",
	".swcrc": "json",
	".cursorrules": "md",
	readme: "txt",
	license: "txt",
	licence: "txt",
	changelog: "txt",
	codeowners: "txt",
	".nvmrc": "txt",
	".node-version": "txt",
	".python-version": "txt",
	".ruby-version": "txt",
	".tool-versions": "txt",
	".terraform-version": "txt"
};

/** Other extensions of a known type. */
const EXTENSION_ALIASES = {
	cer: "crt",
	mak: "makefile",
	mk: "makefile",
	sqlite3: "sqlite"
};

/**
 * Name families, read only when the name does not end in a known extension:
 * ".env.local" is an env file and "Dockerfile.dev" a Dockerfile, while
 * "Dockerfile.md" is Markdown.
 */
const NAME_PATTERNS = [
	[/^\.env\./, "env"],
	[/^(docker|container)file\./, "dockerfile"],
	[/^\.[\w-]+ignore$/, "ignore"]
];

const MIME_FAMILIES = {
	image: "image",
	video: "video",
	audio: "audio",
	font: "font",
	text: "txt"
};

const MIME_PATTERN = /^(application|audio|font|image|message|model|multipart|text|video)\/[\w.+-]+$/;
const URL_ORIGIN = /^[a-z][\w+.-]*:\/\/[^/]*/;
/**
 * A value ending in an extension or a slash carries no query or hash. An
 * extension has a letter, so "?v=1.2" is still a query.
 */
const NAME_END = /(\.\d*[a-z][a-z\d]*|[\\/])$/;

/**
 * Strip a URL to its path, and a plain value to what precedes its query or
 * hash (only when it does not already end like a name: "invoice #12.pdf").
 * Returns null for a URL with no path.
 *
 * @param {string} value lowercased, trimmed
 * @returns {string|null}
 */
const pathOf = (value) => {
	if(URL_ORIGIN.test(value)) {
		const path = value.split(/[?#]/)[0].replace(URL_ORIGIN, "");

		return path === "/" ? null : path;
	}

	if(!NAME_END.test(value)) {
		return value.split(/[?#]/)[0];
	}

	return value;
};

const fromMime = (mime) => {
	if(has(MIME_TYPES, mime)) {
		return MIME_TYPES[mime];
	}

	const [family, subtype] = mime.split("/");
	// A known extension after a dot makes it a storage key ("image/a.png").
	const tail = subtype.slice(subtype.lastIndexOf(".") + 1);

	if(subtype.includes(".") && has(FILE_TYPE_EXTENSIONS, tail)) {
		return tail;
	}

	// A media subtype counts only inside its own family: audio/webm is audio.
	if(has(FILE_TYPE_EXTENSIONS, subtype) &&
		(family === "application" || family === "text" || FILE_TYPE_EXTENSIONS[subtype].category === family)) {
		return subtype;
	}

	return has(MIME_FAMILIES, family) ? MIME_FAMILIES[family] : "empty";
};

const fromName = (name) => {
	if(has(FILE_NAMES, name)) {
		return FILE_NAMES[name];
	}

	const dot = name.lastIndexOf(".");
	const extension = name.slice(dot + 1);

	if(has(EXTENSION_ALIASES, extension)) {
		return EXTENSION_ALIASES[extension];
	}

	if(!has(FILE_TYPE_EXTENSIONS, extension)) {
		const match = NAME_PATTERNS.find(([pattern]) => pattern.test(name));

		if(match) {
			return match[1];
		}
	}

	// No dot, or only a leading one: a bare extension or family ("pdf",
	// ".pdf", "image") resolves, anything else ("notes", ".hidden") has no type.
	if(dot <= 0) {
		return resolveFileType(extension).category === "file" ? "empty" : extension;
	}

	return extension || "empty";
};

/**
 * Resolve a file name, path, URL, bare extension or MIME type to a `type`.
 * A path ending in a slash is a folder; a well-known name resolves to its
 * type (Dockerfile, .env.local, go.mod, LICENSE); any other name without an
 * extension is an empty file; an unknown extension is returned as is and
 * renders neutral.
 *
 * @param {string} value
 * @returns {string}
 */
export const getFileType = (value) => {
	const input = pathOf(String(value === undefined || value === null ? "" : value).trim().toLowerCase());

	if(!input) {
		return "empty";
	}

	if(input.endsWith("/") || input.endsWith("\\")) {
		return "folder";
	}

	const mime = input.split(";")[0].trim();

	if(MIME_PATTERN.test(mime)) {
		return fromMime(mime);
	}

	return fromName(input.split(/[\\/]/).pop() || "");
};

/**
 * The family of any `type`, for grouping or filtering a file list.
 *
 * @param {string} [type]
 * @returns {string}
 */
export const getFileTypeCategory = (type) => resolveFileType(type).category;

/*
 * Every glyph is drawn in the 24-unit page grid inside one box, x 7 to 17 and
 * y 10 to 20, and shown at 75% of it (full size up to 20px).
 */
const STROKE = { "vector-effect": "non-scaling-stroke" };

const shape = (tag, attrs) => [tag, Object.assign({}, STROKE, attrs)];
const glyphPath = (d) => shape("path", { d });

const GLYPHS = {
	document: [glyphPath("M8 12h8M8 15h5.5M8 18h7")],
	spreadsheet: [
		shape("rect", { x: "7.5", y: "11", width: "9", height: "8", rx: "1" }),
		glyphPath("M7.5 14.5h9M11 11v8")
	],
	presentation: [
		shape("rect", { x: "7", y: "11", width: "10", height: "5.5", rx: "1" }),
		glyphPath("m9.5 19.5 2.5-3 2.5 3")
	],
	image: [
		glyphPath("m7 19.5 3.5-5.5 2.75 3.75 1.25-1.75 2.5 3.5Z"),
		shape("circle", { cx: "14.25", cy: "12", r: "1.25" })
	],
	video: [glyphPath("M9.5 11v8l7-4Z")],
	audio: [
		glyphPath("M12.5 18v-7l3 1.5"),
		shape("circle", { cx: "10.75", cy: "18", r: "1.75" })
	],
	code: [glyphPath("m10 12-3 3 3 3m4-6 3 3-3 3")],
	archive: [
		shape("rect", { x: "7", y: "11", width: "10", height: "3", rx: "0.75" }),
		glyphPath("M8 14v4.5a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V14M11 16.5h2")
	],
	design: [
		shape("circle", { cx: "10.5", cy: "13", r: "2.5" }),
		shape("rect", { x: "12", y: "14.5", width: "5", height: "5", rx: "1" })
	],
	executable: [
		shape("rect", { x: "7.5", y: "10.75", width: "3.5", height: "3.5", rx: "0.75" }),
		shape("rect", { x: "13", y: "10.75", width: "3.5", height: "3.5", rx: "0.75" }),
		shape("rect", { x: "7.5", y: "16.25", width: "3.5", height: "3.5", rx: "0.75" }),
		shape("rect", { x: "13", y: "16.25", width: "3.5", height: "3.5", rx: "0.75" })
	],
	font: [glyphPath("M8.5 12.5V11h7v1.5M12 11v8m-1.5 0h3")],
	folder: [glyphPath("M7 12a1 1 0 0 1 1-1h2.25a1 1 0 0 1 .8.4l.9 1.1H16a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1Z")]
};

/** The page: 16 by 20 units with 2-unit corners and a rounded 6-unit fold. */
const PAGE_PATH = "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7.586a2 2 0 0 1 1.414.586l4.414 4.414A2 2 0 0 1 20 8.414V20a2 2 0 0 1-2 2Z";
const FOLD_PATH = "M14 2v5a1 1 0 0 0 1 1h5";
/** The folded corner, traced along the page edge so it never leaves the page. */
const FLAP_PATH = "M13.586 2a2 2 0 0 1 1.414.586l4.414 4.414A2 2 0 0 1 20 8.414V8h-5a1 1 0 0 1-1-1V2Z";

/**
 * Square-cornered styles square the page too: both shapes render, and a
 * per-style variable shows one. Outside a style the rounded page shows.
 */
const PAGE_PATH_SQUARE = "M4 22V2h10l6 6v14Z";
const FOLD_PATH_SQUARE = "M14 2v6h6";
const FLAP_PATH_SQUARE = "M14 2l6 6h-6Z";
const ROUND = "[display:var(--file-type-round,inline)]";
const SQUARE = "[display:var(--file-type-square,none)]";

/**
 * The root is an inline-size container and everything inside is measured in
 * `cqw`, so a plain `size-*` class resizes the label and stroke with the box.
 * The type color is the root's text color, so one `text-*` class recolors a
 * type. CSS variables: --file-type-size, -stroke, -border, -fill, -glyph,
 * -foreground, -radius.
 */
export const fileTypeVariants = variants("@container relative inline-block shrink-0 align-middle leading-none select-none size-(--file-type-size) [--file-type-foreground:white]", {
	variants: {
		size: {
			mini: "[--file-type-size:--spacing(4.5)]",
			xs: "[--file-type-size:--spacing(6)]",
			sm: "[--file-type-size:--spacing(8)]",
			default: "[--file-type-size:--spacing(10)]",
			lg: "[--file-type-size:--spacing(12)]",
			xl: "[--file-type-size:--spacing(14)]"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

/** Every type in `mono`: the theme's muted gray, label text in the page color. */
const MONO = "text-muted-foreground [--file-type-foreground:var(--background)]";

const PAGE_CLASS = {
	outline: "fill-transparent stroke-(color:--file-type-outline)",
	light: "fill-muted stroke-(color:--file-type-outline)",
	solid: "fill-[var(--file-type-fill,currentColor)] stroke-[var(--file-type-fill,currentColor)]",
	mono: "fill-transparent stroke-(color:--file-type-outline)"
};

const FOLD_CLASS = {
	outline: "stroke-(color:--file-type-outline)",
	light: "stroke-(color:--file-type-outline)",
	solid: "stroke-white/45",
	mono: "stroke-(color:--file-type-outline)"
};

/**
 * Solid paints the glyph in the foreground and mono in its gray. The others
 * use the type color, lifted toward white in dark mode.
 */
const GLYPH_CLASS = {
	outline: "dark:text-[color-mix(in_oklab,currentColor_70%,white)]",
	light: "dark:text-[color-mix(in_oklab,currentColor_70%,white)]",
	solid: "text-[color:var(--file-type-glyph,var(--file-type-foreground))]",
	mono: ""
};

const LABEL_TEXT_CLASS = {
	outline: "text-(color:--file-type-foreground)",
	light: "text-(color:--file-type-foreground)",
	solid: "max-w-[calc(200cqw/3)] text-[color:var(--file-type-glyph,var(--file-type-foreground))]",
	mono: "text-(color:--file-type-foreground)"
};

/**
 * The label is a band overhanging the page's left edge; solid has no band,
 * its text sits on the filled page across the page's width.
 */
const LABEL_CLASS = {
	outline: "bg-current",
	light: "bg-current",
	solid: "left-1/6 w-2/3 px-[3cqw] text-[length:min(20.5cqw,calc(65.6cqw/(var(--file-type-chars)*0.8)))] @max-[21px]:px-0 @max-[21px]:text-[length:min(32.5cqw,5.8px,calc(66cqw/(var(--file-type-chars)*0.9)))]",
	mono: "bg-current"
};

const SVG_CLASS = cn(
	"absolute inset-0 size-full overflow-visible [stroke-width:var(--file-type-stroke,max(1px,2.5cqw))] [--file-type-outline:var(--file-type-border,color-mix(in_oklab,var(--muted-foreground)_40%,transparent))] @max-[21px]:[--file-type-outline:var(--file-type-border,color-mix(in_oklab,var(--muted-foreground)_65%,transparent))]",
	"[--file-type-round:inline]",
	"[--file-type-square:none]"
);

const LABEL_BASE = [
	"absolute top-(--file-type-label-y) left-[5%] flex h-(--file-type-label-h) max-w-[95%] items-center justify-center overflow-hidden rounded-[var(--file-type-radius,var(--file-type-label-radius,10cqw))] px-[var(--file-type-label-px,7cqw)] font-medium whitespace-nowrap",
	"text-[length:min(24cqw,calc((95cqw-2*var(--file-type-label-px,7cqw))/(var(--file-type-chars)*0.72)))] [--file-type-label-h:35%] [--file-type-label-y:45%]",
	"supports-[margin:round(1cap,1px)]:mt-[calc(round(nearest,calc(var(--file-type-label-y)+(var(--file-type-label-h)+1cap)/2),1px)-var(--file-type-label-y)-(var(--file-type-label-h)+1cap)/2)]",
	"@max-[21px]:px-[4cqw] @max-[21px]:text-[length:min(32.5cqw,5.8px,calc(87cqw/(var(--file-type-chars)*0.88)))] @max-[21px]:font-semibold @max-[21px]:[--file-type-label-h:45%] @max-[21px]:[--file-type-label-y:40%]",
	"[--file-type-label-radius:10cqw]",
	"[--file-type-label-px:7cqw]"
];

const LABEL_TEXT_BASE = "max-w-[min(95cqw,calc(100%+2*max(0px,var(--file-type-label-px,7cqw)-7cqw)))] shrink-0 truncate py-[0.25em] [text-box:trim-both_cap_alphabetic] @max-[21px]:max-w-full";

const ARBITRARY_PROPERTY = /^\[([\w-]+):/;

/**
 * The variant prefix and property of an arbitrary-property class
 * (`@max-[21px]:[--x:a]` → `@max-[21px]:--x`), or null for any other class.
 *
 * @param {string} token
 * @returns {string|null}
 */
const arbitraryKey = (token) => {
	const cut = [...token].reduce((acc, char, index) => {
		if(char === "[") {
			return { depth: acc.depth + 1, at: acc.at };
		}
		if(char === "]") {
			return { depth: acc.depth - 1, at: acc.at };
		}

		return char === ":" && acc.depth === 0 ? { depth: 0, at: index } : acc;
	}, { depth: 0, at: -1 }).at;
	const match = token.slice(cut + 1).match(ARBITRARY_PROPERTY);

	return match ? `${token.slice(0, cut + 1)}${match[1]}` : null;
};

/**
 * Drop an arbitrary property (`[--x:a]`) that a later one of the same name and
 * variants overrides, as tailwind-merge does: a type's own
 * `[--file-type-foreground:…]` replaces the root's white default.
 * TODO(qrp): utils/merge.js could own this rule for every component.
 *
 * @param {string} classes
 * @returns {string}
 */
const mergeArbitrary = (classes) => {
	const tokens = classes.split(" ").filter(Boolean);
	const keys = tokens.map(arbitraryKey);

	return tokens.filter((_, index) => keys[index] === null || !keys.slice(index + 1).includes(keys[index])).join(" ");
};

/**
 * A custom icon as a node: a factory is called per render, and a node
 * already mounted elsewhere is cloned, so one icon can mark several files.
 */
const iconNode = (icon) => {
	if(typeof icon === "function") {
		return icon();
	}

	if(icon && typeof Node !== "undefined" && icon instanceof Node && icon.parentNode) {
		return icon.cloneNode(true);
	}

	return icon;
};

const present = (value) => value !== undefined && value !== null && value !== false;

/**
 * Everything the icon shows, derived from the current props.
 *
 * @param {object} own the component's own props, thunks read
 */
const describe = (own) => {
	const resolved = resolveFileType(own.type);
	// `null` hides the label like "", where a fallback would show it.
	const text = own.label !== undefined ? own.label : resolved.label;
	const hasText = text !== undefined && text !== null && text !== "";
	// The name spells out a key its label shortens (DOCKERFILE, not DOCK).
	const spelled = resolved.label ? resolved.type.toUpperCase() : undefined;
	const typeName = spelled ? `${spelled} file` : CATEGORY_NAMES[resolved.category];
	// A custom string label is part of what the icon says ("V3, DOCX file").
	const custom = typeof own.label === "string" ? own.label.toUpperCase() : "";
	const name = custom && custom !== resolved.label && custom !== spelled ? `${own.label}, ${typeName}` : typeName;
	const hasIcon = present(own.icon);
	const showLabel = hasText && !own.glyph && !hasIcon;

	return {
		resolved,
		text,
		name,
		hasIcon,
		showLabel,
		glyph: showLabel || hasIcon ? null : GLYPHS[resolved.category] || null
	};
};

const pagePath = (d, classes, square) => el("path", Object.assign({}, STROKE, { d }, square ? { "stroke-linejoin": "miter" } : {}, { class: classes }));

const svgPart = (variant, info) => el("svg", {
	"data-slot": "file-type-icon",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"aria-hidden": "true",
	focusable: "false",
	class: SVG_CLASS
},
pagePath(PAGE_PATH, cn(PAGE_CLASS[variant], ROUND)),
pagePath(PAGE_PATH_SQUARE, cn(PAGE_CLASS[variant], SQUARE), true),
variant === "solid" ? el("path", { d: FLAP_PATH, class: cn("fill-white/30 stroke-none", ROUND) }) : null,
variant === "solid" ? el("path", { d: FLAP_PATH_SQUARE, class: cn("fill-white/30 stroke-none", SQUARE) }) : null,
pagePath(FOLD_PATH, cn(FOLD_CLASS[variant], ROUND)),
pagePath(FOLD_PATH_SQUARE, cn(FOLD_CLASS[variant], SQUARE), true),
info.glyph
	? el("g", {
		"data-slot": "file-type-glyph",
		stroke: "currentColor",
		class: cn("origin-[12px_15px] scale-75 @max-[21px]:scale-100", GLYPH_CLASS[variant])
	}, ...info.glyph.map(([tag, attrs]) => el(tag, attrs)))
	: null);

const iconPart = (variant, icon) => el("span", {
	"data-slot": "file-type-custom-icon",
	"aria-hidden": "true",
	class: cn("absolute top-[62.5%] left-1/2 flex size-[37.5cqw] -translate-1/2 items-center justify-center @max-[21px]:size-[50cqw] [&>svg]:size-full", GLYPH_CLASS[variant])
}, iconNode(icon));

const labelPart = (variant, text, labelClassName) => el("span", {
	"data-slot": "file-type-label",
	style: { "--file-type-chars": String(typeof text === "string" ? text.length : 4) },
	class: cn(...LABEL_BASE, LABEL_CLASS[variant], labelClassName)
}, el("span", { class: cn(LABEL_TEXT_BASE, LABEL_TEXT_CLASS[variant]) }, text));

/**
 * @param {object} props
 * @param {string|Function} [props.type] an extension ("pdf", ".docx"), a family ("image", "folder") or "empty"; see getFileType
 * @param {("outline"|"solid"|"light"|"mono")|Function} [props.variant] default "outline"
 * @param {("mini"|"xs"|"sm"|"default"|"lg"|"xl")|Function} [props.size] default "default"
 * @param {*} [props.label] replaces the extension label; null or "" hides it
 * @param {boolean|Function} [props.glyph] show the family glyph instead of the label
 * @param {Node|Function} [props.icon] custom icon in place of glyph and label (a factory is called per render)
 * @param {string} [props.labelClassName] classes for the label band, merged last
 */
export const FileType = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "type", "variant", "size", "label", "glyph", "icon", "labelClassName"]);
	const reactive = ["type", "variant", "size", "label", "glyph", "class"].some((key) => typeof own[key] === "function");
	const current = () => ({
		type: read(own.type),
		variant: read(own.variant) || "outline",
		size: read(own.size) || "default",
		label: read(own.label),
		glyph: read(own.glyph),
		icon: own.icon,
		labelClassName: own.labelClassName
	});
	const derive = (fn) => (reactive ? () => fn(current()) : fn(current()));
	const info = (values) => describe(values);
	const children = (values) => {
		const view = info(values);

		return [
			svgPart(values.variant, view),
			view.hasIcon ? iconPart(values.variant, values.icon) : null,
			view.showLabel ? labelPart(values.variant, view.text, values.labelClassName) : null
		].filter(Boolean);
	};

	return el("span", Object.assign({
		role: "img",
		"aria-label": derive((values) => info(values).name),
		"data-slot": "file-type",
		"data-type": derive((values) => info(values).resolved.type),
		"data-category": derive((values) => info(values).resolved.category),
		"data-variant": derive((values) => values.variant),
		"data-size": derive((values) => values.size)
	}, rest, {
		class: derive((values) => mergeArbitrary(cn(
			fileTypeVariants({ size: values.size }),
			values.variant === "mono" ? MONO : info(values).resolved.color,
			read(own.class)
		)))
	}), reactive ? () => children(current()) : children(current()));
};
