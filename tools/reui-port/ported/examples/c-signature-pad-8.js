// Ported from ReUI's c-signature-pad-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state, when } from "@nemanjan00/qrp";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadGuide, SignaturePadPlaceholder, SignaturePadPreview, SignaturePadUndo } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
export default function Pattern() {
	const s = state({
		open: false,
		signature: [],
		/* Edits land in a draft, so Cancel leaves the saved signature untouched. */
		draft: []
	});
	const editButton = Button({
		variant: "outline",
		size: "sm",
		onclick: (event) => {
			/* Radix returns focus on close only to a DialogTrigger, and this
			   dialog has none, so focus ends on the body. qrp-shadcdn's modal
			   returns it to whatever had focus when it opened; blurring the
			   clicked button first leaves it on the body too.
			   TODO(dialog): a DialogContent onCloseAutoFocus/finalFocus option. */
			event.currentTarget.blur();
			s.draft = s.signature;
			s.open = true;
		}
	}, () => s.signature.length > 0 ? "Edit" : "Add signature");
	return [Item({
		variant: "outline",
		class: "mx-auto w-full max-w-lg"
	}, ItemContent(ItemTitle("Authorized signature"), ItemDescription("Printed on invoices and purchase orders.")), ItemActions(editButton), when(() => s.signature.length > 0, () => ItemFooter(SignaturePadPreview({
		strokes: () => s.signature,
		class: "h-10 w-auto"
	}), Button({
		variant: "ghost",
		size: "sm",
		onclick: () => {
			s.signature = [];
			/* Remove unmounts itself, so focus moves to the row's action. */
			editButton.focus();
		}
	}, "Remove")))), Dialog({
		open: () => s.open,
		onOpenChange: (open) => {
			s.open = open;
		}
	}, DialogContent({
		class: "sm:max-w-lg"
	}, DialogHeader(DialogTitle("Draw your signature"), DialogDescription("Saved to your profile and reused on new documents.")), SignaturePad({
		value: () => s.draft,
		onValueChange: (value) => {
			s.draft = value;
		}
	}, SignaturePadArea({
		variant: "muted",
		class: "h-48"
	}, SignaturePadGuide(), SignaturePadPlaceholder(), SignaturePadControls(SignaturePadUndo(), SignaturePadClear()))), DialogFooter(Button({
		variant: "outline",
		onclick: () => {
			s.open = false;
		}
	}, "Cancel"), Button({
		disabled: () => s.draft.length === 0,
		onclick: () => {
			s.signature = s.draft;
			s.open = false;
		}
	}, "Save signature"))))];
}
