/**
 * @block solution-users-01
 * @title User directory with roles
 * @description An admin user directory: search, role filter tabs, a user table with role and 2FA badges, and a per-row actions menu.
 * @categories solution-users, admin, list
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Card, CardContent, CardHeader, CardTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Ellipsis } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Ellipsis });
const USERS = [
	{ id: 1, name: "Aiko Tanaka", email: "aiko@example.com", role: "admin", mfa: true },
	{ id: 2, name: "Ben Okoro", email: "ben@example.com", role: "member", mfa: true },
	{ id: 3, name: "Clara Weiss", email: "clara@example.com", role: "member", mfa: false },
	{ id: 4, name: "Dev Patel", email: "dev@example.com", role: "guest", mfa: false }
];

export default function SolutionUsers01() {
	const s = state({ query: "", role: "all" });
	const visible = () => USERS.filter((user) => (s.role === "all" || user.role === s.role) && `${user.name} ${user.email}`.toLowerCase().includes(s.query.toLowerCase()));
	return el("section", { class: "mx-auto w-full max-w-5xl px-4 py-8" },
		Card(
			CardHeader({ class: "flex flex-col gap-3 md:flex-row md:items-center md:justify-between" },
				CardTitle("Users"),
				el("div", { class: "flex flex-col gap-2 sm:flex-row" },
					Input({ type: "search", placeholder: "Search", "aria-label": "Search users", class: "sm:w-56", bind: [s, "query"] }),
					Tabs({ value: [s, "role"] }, TabsList(["all", "admin", "member", "guest"].map((role) => TabsTrigger({ value: role, class: "capitalize" }, role)))))),
			CardContent(el("div", { class: "overflow-x-auto" }, Table({ class: "min-w-[560px]" },
				TableHeader(TableRow(TableHead("User"), TableHead("Role"), TableHead("2FA"), TableHead({ class: "w-10" }))),
				TableBody(list(visible, (user) => user.id, (user) => TableRow(
					TableCell(el("div", { class: "flex items-center gap-3" }, Avatar({ size: "sm" }, AvatarFallback(user.name.split(" ").map((part) => part[0]).join(""))),
						el("div", { class: "flex flex-col" }, el("span", { class: "font-medium" }, user.name), el("span", { class: "text-xs text-muted-foreground" }, user.email)))),
					TableCell(Badge({ variant: user.role === "admin" ? "default" : "secondary", class: "capitalize" }, user.role)),
					TableCell(Badge({ variant: user.mfa ? "outline" : "destructive" }, user.mfa ? "On" : "Off")),
					TableCell(DropdownMenu(
						DropdownMenuTrigger(Button({ variant: "ghost", size: "icon-sm", "aria-label": `Actions for ${user.name}` }, I.Ellipsis())),
						DropdownMenuContent({ align: "end" }, DropdownMenuItem("Change role"), DropdownMenuItem("Reset 2FA"), DropdownMenuSeparator(), DropdownMenuItem({ variant: "destructive" }, "Remove user"))))))))))));
}
