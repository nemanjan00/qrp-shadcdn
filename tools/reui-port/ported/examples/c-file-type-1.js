// Ported from ReUI's c-file-type-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
const formats = ["pdf", "docx", "xlsx", "pptx", "jpg", "mp4", "mp3", "zip", "fig", "html"];
export default function Pattern() {
	// No captions: each icon names itself ("PDF file", "MP4 file"), so a screen
	// reader still hears every format.
	return el("div", {
		class: "mx-auto grid w-fit grid-cols-5 gap-x-4 gap-y-6"
	}, formats.map(type => FileType({
		type: type
	})));
}
