/**
 * @block profile-01
 * @title Profile header with tabs
 * @description A public profile header: cover band, avatar, name, bio, location and links, follower counts, follow button and content tabs.
 * @categories profile, social
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Button, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { MapPin, Link } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MapPin, Link });

export default function Profile01() {
	const s = state({ following: false, followers: 1284 });
	return el("section", { class: "mx-auto w-full max-w-4xl" },
		el("div", { class: "h-32 bg-gradient-to-r from-violet-300 via-sky-300 to-emerald-300 sm:rounded-b-xl md:h-44 dark:from-violet-900 dark:via-sky-900 dark:to-emerald-900", "aria-hidden": "true" }),
		el("div", { class: "flex flex-col gap-4 px-4" },
			el("div", { class: "-mt-10 flex flex-wrap items-end justify-between gap-3" },
				Avatar({ class: "size-20 border-4 border-background" }, AvatarFallback({ class: "text-xl" }, "RK")),
				Button({ variant: () => (s.following ? "outline" : "default"), onclick: () => {
					s.followers += s.following ? -1 : 1;
					s.following = !s.following;
				} }, () => (s.following ? "Following" : "Follow"))),
			el("div", { class: "flex flex-col gap-1" },
				el("h1", { class: "text-2xl font-semibold" }, "Rosa Kim"),
				el("p", { class: "text-muted-foreground" }, "Front-end engineer. Writes about small UIs and big tables.")),
			el("div", { class: "flex flex-wrap gap-4 text-sm text-muted-foreground" },
				el("span", { class: "flex items-center gap-1" }, I.MapPin({ class: "size-4" }), "Seoul"),
				el("a", { href: "#", class: "flex items-center gap-1 hover:text-foreground" }, I.Link({ class: "size-4" }), "rosakim.dev")),
			el("div", { class: "flex gap-4 text-sm" },
				el("span", {}, el("strong", { class: "tabular-nums" }, () => s.followers.toLocaleString("en-US")), " followers"),
				el("span", {}, el("strong", {}, "312"), " following")),
			Tabs({ defaultValue: "posts", class: "pt-2" },
				TabsList(TabsTrigger({ value: "posts" }, "Posts"), TabsTrigger({ value: "projects" }, "Projects"), TabsTrigger({ value: "about" }, "About")),
				TabsContent({ value: "posts", class: "py-4 text-sm text-muted-foreground" }, "Latest: “Virtualising 100k rows without a framework.”"),
				TabsContent({ value: "projects", class: "py-4 text-sm text-muted-foreground" }, "tiny-table, qrp-charts, dotfiles"),
				TabsContent({ value: "about", class: "py-4 text-sm text-muted-foreground" }, "Ten years building dashboards; currently at a logistics startup."))));
}
