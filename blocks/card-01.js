/**
 * @block card-01
 * @title Team member card
 * @description A profile card with avatar, role, status badge, short bio, skill tags and message/follow actions that toggle state.
 * @categories card, profile
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Card, CardContent, CardFooter, CardHeader } from "@nemanjan00/qrp-shadcdn";
import { MessageCircle, UserPlus, UserCheck } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MessageCircle, UserPlus, UserCheck });
const SKILLS = ["Design systems", "Accessibility", "Motion"];

export default function Card01() {
	const s = state({ following: false });
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-sm" },
			CardHeader({ class: "flex flex-col items-center gap-3 text-center" },
				Avatar({ class: "size-16" }, AvatarFallback({ class: "text-lg" }, "LN")),
				el("div", { class: "flex flex-col gap-1" },
					el("h3", { class: "font-semibold" }, "Lena Novak"),
					el("p", { class: "text-sm text-muted-foreground" }, "Staff product designer")),
				Badge({ variant: "secondary", class: "gap-1.5" }, el("span", { class: "size-1.5 rounded-full bg-emerald-500" }), "Available")),
			CardContent({ class: "flex flex-col gap-4 text-center" },
				el("p", { class: "text-sm text-muted-foreground" }, "Builds the components everyone else builds on. Previously design lead at two fintech startups."),
				el("div", { class: "flex flex-wrap justify-center gap-2" }, SKILLS.map((skill) => Badge({ variant: "outline" }, skill)))),
			CardFooter({ class: "grid grid-cols-2 gap-2" },
				Button({ variant: "outline" }, I.MessageCircle(), "Message"),
				Button({ variant: () => (s.following ? "secondary" : "default"), onclick: () => {
					s.following = !s.following;
				} }, () => (s.following ? I.UserCheck() : I.UserPlus()), () => (s.following ? "Following" : "Follow")))));
}
