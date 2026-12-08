// Ported from ReUI's c-alert-dialog-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	// The stock DialogTrigger keeps its child's data-slot; Radix's asChild merge gives it the trigger's.
	return Dialog(DialogTrigger({
		asChild: true,
		"data-slot": "dialog-trigger"
	}, Button({
		variant: "outline"
	}, "Open Dialog")), DialogContent(DialogHeader(DialogTitle("Alert Dialog Example"), DialogDescription("Click the button below to open an alert dialog.")), DialogFooter(AlertDialog(AlertDialogTrigger({
		asChild: true
	}, Button("Open Alert Dialog")), AlertDialogContent({
		size: "sm"
	}, AlertDialogHeader(AlertDialogTitle("Are you absolutely sure?"), AlertDialogDescription("This action cannot be undone. This will permanently delete your account and remove your data from our servers.")), AlertDialogFooter(AlertDialogCancel("Cancel"), AlertDialogAction("Continue")))))));
}
