// Ported from ReUI's c-signature-pad-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { SignaturePad, SignaturePadArea, SignaturePadGuide, SignaturePadPlaceholder } from "@nemanjan00/qrp-shadcdn/reui";
export default function Pattern() {
	/* `apiRef` reaches the pad from code outside its tree, such as a form
     library's submit handler. */
	const padRef = { current: null };
	const s = state({
		upload: null,
		empty: true
	});
	const prepareUpload = () => (padRef.current ? padRef.current.toBlob({
		scale: 3
	}) : Promise.resolve(null)).then((blob) => {
		if (!blob) return;
		const file = new File([blob], "signature.png", {
			type: "image/png"
		});
		/* Append `file` to a FormData and POST it to your own endpoint. */
		s.upload = {
			name: file.name,
			size: file.size
		};
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-lg flex-col gap-3"
	}, SignaturePad({
		apiRef: padRef,
		onValueChange: strokes => {
			s.empty = strokes.length === 0;
			s.upload = null;
		}
	}, SignaturePadArea({
		class: "h-44"
	}, SignaturePadGuide(), SignaturePadPlaceholder())), el("div", {
		class: "flex items-center gap-2"
	}, Button({
		disabled: () => s.empty,
		onclick: prepareUpload
	}, "Attach as PNG"), Button({
		variant: "ghost",
		disabled: () => s.empty,
		onclick: () => {
			padRef.current?.clear();
			/* This button disables itself, so focus moves to the pad. */
			padRef.current?.focus();
		}
	}, "Clear"), el("p", {
		role: "status",
		class: "text-muted-foreground ms-auto truncate text-sm"
	}, () => s.upload && `${s.upload.name}, ${(s.upload.size / 1024).toFixed(1)} KB`)));
}
