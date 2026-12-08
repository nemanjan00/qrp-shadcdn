/**
 * @block profile-02
 * @title Edit profile form
 * @description A profile editor with avatar initials preview, display name, username with availability hint, bio with counter, and save/reset.
 * @categories profile, settings, form
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldDescription, FieldGroup, FieldLabel, Input, InputGroup, InputGroupAddon, InputGroupInput, Textarea } from "@nemanjan00/qrp-shadcdn";

const TAKEN = ["admin", "support", "rosa"];
const BIO_MAX = 160;
const INITIAL = { name: "Rosa Kim", username: "rosakim", bio: "Front-end engineer. Small UIs, big tables." };

export default function Profile02() {
	const s = state({ ...INITIAL });
	const initials = () => s.name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "?";
	const available = () => s.username.length >= 3 && !TAKEN.includes(s.username.toLowerCase());
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-lg" },
			CardHeader(CardTitle("Profile"), CardDescription("This is how others see you.")),
			CardContent(FieldGroup(
				el("div", { class: "flex items-center gap-4" },
					Avatar({ class: "size-14" }, AvatarFallback(initials)),
					Button({ variant: "outline", size: "sm" }, "Upload photo")),
				Field(FieldLabel({ for: "profile-02-name" }, "Display name"), Input({ id: "profile-02-name", bind: [s, "name"] })),
				Field(
					FieldLabel({ for: "profile-02-username" }, "Username"),
					InputGroup(InputGroupAddon("@"), InputGroupInput({ id: "profile-02-username", bind: [s, "username"], "aria-invalid": () => !available() })),
					FieldDescription(() => (available() ? "Available." : "Taken or too short."))),
				Field(
					FieldLabel({ for: "profile-02-bio" }, "Bio"),
					Textarea({ id: "profile-02-bio", rows: 3, maxlength: BIO_MAX, bind: [s, "bio"] }),
					FieldDescription(() => `${BIO_MAX - s.bio.length} characters left`)))),
			CardFooter({ class: "justify-end gap-2" },
				Button({ variant: "ghost", onclick: () => Object.assign(s, INITIAL) }, "Reset"),
				Button({ disabled: () => !available() }, "Save"))));
}
