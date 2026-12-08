// Ported from ReUI's c-file-type-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FileType, getFileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
// Names as a repository lists them. Most have no extension of their own, or
// one no type owns (".local"), and getFileType still reads the type from the
// whole name: Dockerfile, .env.local, .gitignore.
const FILES = [".env.local", ".gitignore", ".dockerignore", "Dockerfile", "Makefile", "wrangler.toml", "schema.prisma", "main.tf", "App.vue", "schema.graphql", "train.ipynb", "model.safetensors"];
export default function Pattern() {
	return el("div", {
		class: "@container mx-auto w-full max-w-lg"
	}, el("ul", {
		"aria-label": "Repository files",
		class: "grid gap-x-6 gap-y-3 @md:grid-cols-2"
	}, FILES.map(name => el("li", {
		class: "flex min-w-0 items-center gap-3"
	}, FileType({
		type: getFileType(name)
	}), el("span", {
		class: "truncate text-sm",
		title: name
	}, name)))));
}
