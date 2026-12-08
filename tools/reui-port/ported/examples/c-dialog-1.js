// Ported from ReUI's c-dialog-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Field, FieldGroup, FieldLabel, Input, uid } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const id = uid("profile");
	const s = state({
		open: false,
		profile: {
			name: "Pedro Duarte",
			username: "@peduarte"
		}
	});
	const handleSubmit = event => {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		s.profile = {
			name: String(formData.get("name")),
			username: String(formData.get("username"))
		};
		s.open = false;
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Dialog({
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		}
	}, DialogTrigger({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Basic Dialog")), DialogContent(DialogHeader(DialogTitle("Edit profile"), DialogDescription("Make changes to your profile here. Click save when you're done. Your profile will be updated immediately.")), el("form", {
		onsubmit: handleSubmit,
		class: "contents"
	}, FieldGroup(Field(FieldLabel({
		for: `${id}-name`
	}, "Name"), Input({
		id: `${id}-name`,
		name: "name",
		defaultValue: () => s.profile.name
	})), Field(FieldLabel({
		for: `${id}-username`
	}, "Username"), Input({
		id: `${id}-username`,
		name: "username",
		defaultValue: () => s.profile.username
	}))), DialogFooter(DialogClose({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Cancel")), Button({
		type: "submit"
	}, "Save changes"))))));
}
