/**
 * @block list-01
 * @title Selectable member list
 * @description A list of people with avatars, roles and a role select per row, bulk selection with a select-all checkbox and a bulk action bar.
 * @categories list, team, settings
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Button, Checkbox, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";

const PEOPLE = [
	{ id: "p1", name: "Aiko Tanaka", email: "aiko@example.com", initials: "AT", role: "admin" },
	{ id: "p2", name: "Ben Okoro", email: "ben@example.com", initials: "BO", role: "member" },
	{ id: "p3", name: "Clara Weiss", email: "clara@example.com", initials: "CW", role: "member" },
	{ id: "p4", name: "Dev Patel", email: "dev@example.com", initials: "DP", role: "viewer" }
];

export default function List01() {
	const s = state({ selected: [], roles: Object.fromEntries(PEOPLE.map((person) => [person.id, person.role])) });
	const allChecked = () => {
		if (s.selected.length === 0) {
			return false;
		}
		return s.selected.length === PEOPLE.length ? true : "indeterminate";
	};
	const toggle = (id, on) => {
		s.selected = on ? s.selected.concat([id]) : s.selected.filter((value) => value !== id);
	};
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex items-center gap-3 px-4" },
			Checkbox({ checked: allChecked, "aria-label": "Select all", onCheckedChange: (on) => {
				s.selected = on === true ? PEOPLE.map((person) => person.id) : [];
			} }),
			el("span", { class: "text-sm text-muted-foreground" }, () => (s.selected.length ? `${s.selected.length} selected` : `${PEOPLE.length} members`)),
			when(() => s.selected.length > 0, () => el("div", { class: "ml-auto flex gap-2" },
				Button({ size: "sm", variant: "outline" }, "Email"),
				Button({ size: "sm", variant: "destructive" }, "Remove")))),
		ItemGroup({ class: "rounded-lg border" }, PEOPLE.map((person) => Item({ class: "flex-wrap sm:flex-nowrap" },
			Checkbox({ checked: () => s.selected.includes(person.id), onCheckedChange: (on) => toggle(person.id, on === true), "aria-label": `Select ${person.name}` }),
			ItemMedia(Avatar(AvatarFallback(person.initials))),
			ItemContent(ItemTitle(person.name), ItemDescription(person.email)),
			ItemActions(Select({ value: [s.roles, person.id] },
				SelectTrigger({ size: "sm", class: "w-28", "aria-label": `${person.name} role` }, SelectValue()),
				SelectContent(SelectItem({ value: "admin" }, "Admin"), SelectItem({ value: "member" }, "Member"), SelectItem({ value: "viewer" }, "Viewer"))))))));
}
