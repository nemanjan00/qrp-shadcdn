// Ported from ReUI's c-cascader-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderAction, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderFooter, CascaderGroup, CascaderInput, CascaderItems, CascaderLabel, CascaderList, CascaderNav, CascaderPanel, CascaderSeparator, CascaderStatus, CascaderSubmenu, CascaderSubmenuContent, CascaderSubmenuTrigger, CascaderTrigger, CascaderValue, useCascaderSubmenu, withCascader } from "@nemanjan00/qrp-shadcdn/reui/cascader";
import { AlignLeft, BarChart3, CalendarCheck, CalendarDays, Clock, CloudDownload, Columns3, CreditCard, Eye, FileText, Flag, Flame, GitBranch, Hash, Link, Package, Palette, Route, SlidersHorizontal, SquarePen, TrendingUp, Truck, Type, User, UserCheck, Users, UsersRound } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// ReUI's demo brand marks (its components/ui/svgs), as markup: qrp-shadcdn
// ships no brand logos, and these exist only for the demo.
const BRAND_SVGS = {
	Slack: "<svg viewBox=\"0 0 2447.6 2452.5\"><g clip-rule=\"evenodd\" fill-rule=\"evenodd\"><path d=\"m897.4 0c-135.3.1-244.8 109.9-244.7 245.2-.1 135.3 109.5 245.1 244.8 245.2h244.8v-245.1c.1-135.3-109.5-245.1-244.9-245.3.1 0 .1 0 0 0m0 654h-652.6c-135.3.1-244.9 109.9-244.8 245.2-.2 135.3 109.4 245.1 244.7 245.3h652.7c135.3-.1 244.9-109.9 244.8-245.2.1-135.4-109.5-245.2-244.8-245.3z\" fill=\"#36c5f0\"></path><path d=\"m2447.6 899.2c.1-135.3-109.5-245.1-244.8-245.2-135.3.1-244.9 109.9-244.8 245.2v245.3h244.8c135.3-.1 244.9-109.9 244.8-245.3zm-652.7 0v-654c.1-135.2-109.4-245-244.7-245.2-135.3.1-244.9 109.9-244.8 245.2v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.3z\" fill=\"#2eb67d\"></path><path d=\"m1550.1 2452.5c135.3-.1 244.9-109.9 244.8-245.2.1-135.3-109.5-245.1-244.8-245.2h-244.8v245.2c-.1 135.2 109.5 245 244.8 245.2zm0-654.1h652.7c135.3-.1 244.9-109.9 244.8-245.2.2-135.3-109.4-245.1-244.7-245.3h-652.7c-135.3.1-244.9 109.9-244.8 245.2-.1 135.4 109.4 245.2 244.7 245.3z\" fill=\"#ecb22e\"></path><path d=\"m0 1553.2c-.1 135.3 109.5 245.1 244.8 245.2 135.3-.1 244.9-109.9 244.8-245.2v-245.2h-244.8c-135.3.1-244.9 109.9-244.8 245.2zm652.7 0v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.2v-653.9c.2-135.3-109.4-245.1-244.7-245.3-135.4 0-244.9 109.8-244.8 245.1 0 0 0 .1 0 0\" fill=\"#e01e5a\"></path></g></svg>",
	GithubLight: "<svg viewBox=\"0 0 1024 1024\" fill=\"none\"><path fill=\"#1b1f23\" fill-rule=\"evenodd\" d=\"M512 0C229.12 0 0 229.12 0 512c0 226.56 146.56 417.92 350.08 485.76 25.6 4.48 35.2-10.88 35.2-24.32 0-12.16-.64-52.48-.64-95.36-128.64 23.68-161.92-31.36-172.16-60.16-5.76-14.72-30.72-60.16-52.48-72.32-17.92-9.6-43.52-33.28-.64-33.92 40.32-.64 69.12 37.12 78.72 52.48 46.08 77.44 119.68 55.68 149.12 42.24 4.48-33.28 17.92-55.68 32.64-68.48-113.92-12.8-232.96-56.96-232.96-252.8 0-55.68 19.84-101.76 52.48-137.6-5.12-12.8-23.04-65.28 5.12-135.68 0 0 42.88-13.44 140.8 52.48 40.96-11.52 84.48-17.28 128-17.28s87.04 5.76 128 17.28c97.92-66.56 140.8-52.48 140.8-52.48 28.16 70.4 10.24 122.88 5.12 135.68 32.64 35.84 52.48 81.28 52.48 137.6 0 196.48-119.68 240-233.6 252.8 18.56 16 34.56 46.72 34.56 94.72 0 68.48-.64 123.52-.64 140.8 0 13.44 9.6 29.44 35.2 24.32C877.44 929.92 1024 737.92 1024 512 1024 229.12 794.88 0 512 0\" clip-rule=\"evenodd\"></path></svg>",
	GithubDark: "<svg viewBox=\"0 0 1024 1024\" fill=\"none\"><path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z\" transform=\"scale(64)\" fill=\"#ffff\"></path></svg>",
	GoogleDrive: "<svg viewBox=\"0 0 256 228\"><path fill=\"#1E8E3E\" d=\"M78.8 0 0 136.4l39.4 68.2 78.8-136.4L78.8 0Z\"></path><path fill=\"#FABB05\" d=\"M78.8 0h98.4L256 136.4h-78.8L98.4 0H78.8Z\"></path><path fill=\"#4285F4\" d=\"M39.4 204.6h157.2L256 136.4H98.4L39.4 204.6Z\"></path><path fill=\"#34A853\" d=\"M0 136.4h98.4l-59 68.2L0 136.4Z\"></path><path fill=\"#1967D2\" d=\"M177.2 136.4H256l-59.4 68.2-19.4-68.2Z\"></path></svg>",
	Dropbox: "<svg fill=\"none\" viewBox=\"0 0 128 128\"><path fill=\"#0061FE\" d=\"M0 0h128v128H0z\"></path><path fill=\"#F7F5F2\" d=\"M43.7 32 23.404 44.75 43.701 57.5 64 44.75 84.3 57.5l20.298-12.75L84.299 32 64.002 44.75 43.7 32Zm0 51L23.404 70.25 43.701 57.5 64 70.25 43.702 83Zm20.302-12.75L84.299 57.5l20.298 12.75L84.299 83 64.002 70.25Zm0 29.75L43.7 87.25 64 74.5l20.3 12.75L64.002 100Z\"></path></svg>",
	Supabase: "<svg viewBox=\"0 0 109 113\" fill=\"none\"><path d=\"M63.7076 110.284C60.8481 113.885 55.0502 111.912 54.9813 107.314L53.9738 40.0627L99.1935 40.0627C107.384 40.0627 111.952 49.5228 106.859 55.9374L63.7076 110.284Z\" fill=\"url(#paint0_linear)\"></path><path d=\"M63.7076 110.284C60.8481 113.885 55.0502 111.912 54.9813 107.314L53.9738 40.0627L99.1935 40.0627C107.384 40.0627 111.952 49.5228 106.859 55.9374L63.7076 110.284Z\" fill=\"url(#paint1_linear)\" fill-opacity=\"0.2\"></path><path d=\"M45.317 2.07103C48.1765 -1.53037 53.9745 0.442937 54.0434 5.041L54.4849 72.2922H9.83113C1.64038 72.2922 -2.92775 62.8321 2.1655 56.4175L45.317 2.07103Z\" fill=\"#3ECF8E\"></path><defs><linearGradient id=\"paint0_linear\" x1=\"53.9738\" y1=\"54.974\" x2=\"94.1635\" y2=\"71.8295\" gradientUnits=\"userSpaceOnUse\" ><stop stop-color=\"#249361\"></stop><stop offset=\"1\" stop-color=\"#3ECF8E\"></stop></linearGradient><linearGradient id=\"paint1_linear\" x1=\"36.1558\" y1=\"30.578\" x2=\"54.4844\" y2=\"65.0806\" gradientUnits=\"userSpaceOnUse\" ><stop></stop><stop offset=\"1\" stop-opacity=\"0\"></stop></linearGradient></defs></svg>",
	Stripe: "<svg fill=\"none\" viewBox=\"100 100 312 312\"><path fill=\"#533afd\" fill-rule=\"evenodd\" d=\"m120 392 272-57.683V120l-272 58.357z\" clip-rule=\"evenodd\"></path></svg>",
	Redis: "<svg preserveAspectRatio=\"xMidYMid\" viewBox=\"0 0 256 220\"><path d=\"M246 169c-13.7 7-84.5 36.2-99.5 44-15.1 7.9-23.5 7.8-35.4 2.1C99.2 209.4 24 179 10.3 172.5 3.6 169.3 0 166.5 0 164v-26s98-21.3 113.9-27c15.8-5.6 21.3-5.8 34.8-.9 13.4 5 94 19.5 107.3 24.3V160c0 2.5-3 5.3-10 9\" fill=\"#912626\"></path><path d=\"M246 143.2c-13.7 7.1-84.5 36.2-99.5 44-15.1 8-23.5 7.9-35.4 2.2-11.9-5.7-87.2-36.1-100.8-42.6-13.5-6.5-13.8-11-.5-16.2 13.4-5.2 88.2-34.6 104-40.3 16-5.6 21.4-5.8 34.9-1 13.4 5 83.8 33 97.1 37.9 13.3 4.9 13.8 8.9.2 16\" fill=\"#C6302B\"></path><path d=\"M246 127c-13.7 7.2-84.5 36.3-99.5 44.2-15.1 7.8-23.5 7.7-35.4 2-11.9-5.6-87.2-36-100.8-42.6-6.7-3.2-10.3-6-10.3-8.5V96.2s98-21.3 113.9-27c15.8-5.7 21.3-5.9 34.8-1 13.4 5 94 19.5 107.3 24.4V118c0 2.5-3 5.4-10 9\" fill=\"#912626\"></path><path d=\"M246 101.4c-13.7 7-84.5 36.2-99.5 44-15.1 7.9-23.5 7.8-35.4 2.1C99.2 141.8 24 111.4 10.3 105c-13.5-6.5-13.8-11-.5-16.1C23.2 83.5 98 54 113.8 48.5c16-5.7 21.4-6 34.9-1 13.4 5 83.8 33 97.1 37.8 13.3 5 13.8 9 .2 16\" fill=\"#C6302B\"></path><path d=\"M246 83.7c-13.7 7-84.5 36.2-99.5 44-15.1 7.9-23.5 7.8-35.4 2.1C99.2 124.1 24 93.7 10.3 87.2 3.6 84 0 81.2 0 78.7v-26s98-21.3 113.9-27c15.8-5.6 21.3-5.8 34.8-.9 13.4 5 94 19.5 107.3 24.4v25.5c0 2.5-3 5.3-10 9\" fill=\"#912626\"></path><path d=\"M246 58c-13.7 7-84.5 36.1-99.5 44-15.1 7.9-23.5 7.8-35.4 2C99.2 98.5 24 68 10.3 61.6c-13.5-6.5-13.8-11-.5-16.2C23.2 40.1 98 10.7 113.8 5c16-5.6 21.4-5.8 34.9-.9 13.4 5 83.8 33 97.1 37.8 13.3 4.9 13.8 9 .2 16\" fill=\"#C6302B\"></path><path d=\"m159.3 32.8-22 2.2-5 11.9-8-13.2L99 31.4l19-6.9-5.8-10.5 17.8 7 16.7-5.5-4.5 10.9 17 6.4M131 90.3l-41-17 58.8-9.1-17.8 26M74 39.3c17.5 0 31.5 5.5 31.5 12.2 0 6.8-14 12.2-31.4 12.2s-31.5-5.4-31.5-12.2c0-6.7 14.1-12.2 31.5-12.2\" fill=\"#FFF\"></path><path d=\"M185.3 36 220 49.8l-34.8 13.7V36\" fill=\"#621B1C\"></path><path d=\"M146.8 51.2 185.3 36v27.5l-3.8 1.5-34.7-13.8\" fill=\"#9A2928\"></path></svg>"
};

const brandMark = (name) => (props) => {
	const holder = document.createElement("template");

	holder.innerHTML = BRAND_SVGS[name];

	const svg = holder.content.firstChild;

	Object.entries(props).forEach(([key, value]) => svg.setAttribute(key, value));

	return svg;
};

const Slack = brandMark("Slack");
const GithubLight = brandMark("GithubLight");
const GithubDark = brandMark("GithubDark");
const GoogleDrive = brandMark("GoogleDrive");
const Dropbox = brandMark("Dropbox");
const Supabase = brandMark("Supabase");
const Stripe = brandMark("Stripe");
const Redis = brandMark("Redis");
/* -------------------------------------------------------------------------- */
/*                                Group icons                                 */
/* -------------------------------------------------------------------------- */

/**
 * A property picker is read by TYPE before it is read by name, so the icon
 * column is where the type belongs.
 *
 * Each group carries the subject it collects and each leaf carries the shape of
 * the value behind it: text for a title, a person for an owner, a calendar for
 * a due date, a flag for a status, a card for a plan. Every icon is declared
 * once here and referenced below, so the data stays a list of properties rather
 * than a wall of JSX.
 */
const basicsIcon = lucideIcon("file-text", FileText, {
	class: "size-4"
});
const peopleIcon = lucideIcon("users", Users, {
	class: "size-4"
});
const datesIcon = lucideIcon("calendar-days", CalendarDays, {
	class: "size-4"
});
const workflowIcon = lucideIcon("route", Route, {
	class: "size-4"
});
const metricsIcon = lucideIcon("bar-chart-3", BarChart3, {
	class: "size-4"
});
const linksIcon = lucideIcon("link", Link, {
	class: "size-4"
});
const billingIcon = lucideIcon("credit-card", CreditCard, {
	class: "size-4"
});

/* -------------------------------------------------------------------------- */
/*                              Property icons                                */
/* -------------------------------------------------------------------------- */

const textIcon = lucideIcon("type", Type, {
	class: "size-4"
});
const longTextIcon = lucideIcon("align-left", AlignLeft, {
	class: "size-4"
});
const slugIcon = lucideIcon("hash", Hash, {
	class: "size-4"
});
const personIcon = lucideIcon("user", User, {
	class: "size-4"
});
const approverIcon = lucideIcon("user-check", UserCheck, {
	class: "size-4"
});
const watcherIcon = lucideIcon("eye", Eye, {
	class: "size-4"
});
const timestampIcon = lucideIcon("clock", Clock, {
	class: "size-4"
});
const deadlineIcon = lucideIcon("calendar-check", CalendarCheck, {
	class: "size-4"
});
const shippedIcon = lucideIcon("truck", Truck, {
	class: "size-4"
});
const statusIcon = lucideIcon("flag", Flag, {
	class: "size-4"
});
const priorityIcon = lucideIcon("flame", Flame, {
	class: "size-4"
});
const stageIcon = lucideIcon("columns-3", Columns3, {
	class: "size-4"
});
const effortIcon = lucideIcon("sliders-horizontal", SlidersHorizontal, {
	class: "size-4"
});
const impactIcon = lucideIcon("trending-up", TrendingUp, {
	class: "size-4"
});
const repositoryIcon = lucideIcon("git-branch", GitBranch, {
	class: "size-4"
});
const designIcon = lucideIcon("palette", Palette, {
	class: "size-4"
});
const planIcon = lucideIcon("package", Package, {
	class: "size-4"
});
const seatsIcon = lucideIcon("users-round", UsersRound, {
	class: "size-4"
});
const noteIcon = lucideIcon("square-pen", SquarePen, {
	class: "size-4"
});
const importIcon = lucideIcon("cloud-download", CloudDownload, {
	class: "size-4"
});

/**
 * Product marks, not icons.
 *
 * `CascaderAction` takes any ReactNode for `icon`, so each entry can carry the
 * logo of the product it names. That is the whole reason the flyout is a list
 * of SOURCES rather than a list of field types: seven marks are told apart at a
 * glance, where seven variations on a generic glyph are not. The full-colour
 * marks need no theme handling; GitHub's is one flat shape, so both files ship
 * and `dark:` picks between them at paint time.
 */
const slackLogo = Slack({
	class: "size-4",
	"aria-hidden": "true"
});
const githubLogo = [GithubLight({
	class: "size-4 dark:hidden",
	"aria-hidden": "true"
}), GithubDark({
	class: "hidden size-4 dark:block",
	"aria-hidden": "true"
})];
const driveLogo = GoogleDrive({
	class: "size-4",
	"aria-hidden": "true"
});
const dropboxLogo = Dropbox({
	class: "size-4",
	"aria-hidden": "true"
});
const supabaseLogo = Supabase({
	class: "size-4",
	"aria-hidden": "true"
});
const stripeLogo = Stripe({
	class: "size-4",
	"aria-hidden": "true"
});
const redisLogo = Redis({
	class: "size-4",
	"aria-hidden": "true"
});
const properties = [{
	value: "basics",
	label: "Basics",
	icon: basicsIcon,
	children: [{
		value: "basics.title",
		label: "Title",
		icon: textIcon
	}, {
		value: "basics.summary",
		label: "Summary",
		icon: longTextIcon
	}, {
		value: "basics.slug",
		label: "Slug",
		icon: slugIcon
	}]
}, {
	value: "people",
	label: "People",
	icon: peopleIcon,
	children: [{
		value: "people.owner",
		label: "Owner",
		icon: personIcon
	}, {
		value: "people.reviewers",
		label: "Reviewers",
		icon: approverIcon
	}, {
		value: "people.watchers",
		label: "Watchers",
		icon: watcherIcon
	}]
}, {
	value: "dates",
	label: "Dates",
	icon: datesIcon,
	children: [{
		value: "dates.created",
		label: "Created at",
		icon: timestampIcon
	}, {
		value: "dates.due",
		label: "Due date",
		icon: deadlineIcon
	}, {
		value: "dates.shipped",
		label: "Shipped at",
		icon: shippedIcon
	}]
}, {
	value: "workflow",
	label: "Workflow",
	icon: workflowIcon,
	children: [{
		value: "workflow.status",
		label: "Status",
		icon: statusIcon
	}, {
		value: "workflow.priority",
		label: "Priority",
		icon: priorityIcon
	}, {
		value: "workflow.stage",
		label: "Stage",
		icon: stageIcon
	}]
}, {
	value: "metrics",
	label: "Metrics",
	icon: metricsIcon,
	children: [{
		value: "metrics.effort",
		label: "Effort",
		icon: effortIcon
	}, {
		value: "metrics.impact",
		label: "Impact",
		icon: impactIcon
	}]
}, {
	value: "links",
	label: "Links",
	icon: linksIcon,
	children: [{
		value: "links.repo",
		label: "Repository",
		icon: repositoryIcon
	}, {
		value: "links.design",
		label: "Design file",
		icon: designIcon
	}]
}, {
	value: "billing",
	label: "Billing",
	icon: billingIcon,
	children: [{
		value: "billing.plan",
		label: "Plan",
		icon: planIcon
	}, {
		value: "billing.seats",
		label: "Seats",
		icon: seatsIcon
	}]
}, {
	value: "notes",
	label: "Notes",
	icon: noteIcon
}];

/**
 * The flyout body.
 *
 * Its own component because `useCascaderSubmenu` has to be called from INSIDE
 * the submenu, and `close()` is what makes a command list behave like one: a
 * command runs and the list goes away, rather than sitting open as if the
 * entries were toggles.
 *
 * Seven entries is enough that a flat list stops reading as a list and starts
 * reading as a wall, so they are split into two named runs. `CascaderGroup`
 * rather than a `<div>` with a heading in it: the group is what carries the
 * name, so a screen reader says "Apps, group" before the four entries instead
 * of reading out a line of text that belongs to nothing. `CascaderSeparator`
 * draws the break for everyone else.
 */
function ImportSourceMenu({
	onImport
}) {
	return withCascader((cascader) => importSourceMenu(onImport, useCascaderSubmenu(cascader)));
}

function importSourceMenu(onImport, {
	close
}) {
	const run = source => () => {
		onImport(source);
		close();
	};
	return [CascaderGroup({
		class: "gap-0.5"
	}, CascaderLabel("Apps"), CascaderAction({
		icon: slackLogo,
		onSelect: run("Slack")
	}, "Slack"), CascaderAction({
		icon: githubLogo,
		onSelect: run("GitHub")
	}, "GitHub"), CascaderAction({
		icon: driveLogo,
		onSelect: run("Google Drive")
	}, "Google Drive"), CascaderAction({
		icon: dropboxLogo,
		onSelect: run("Dropbox")
	}, "Dropbox")), CascaderSeparator(), CascaderGroup({
		class: "gap-0.5"
	}, CascaderLabel("Data sources"), CascaderAction({
		icon: supabaseLogo,
		onSelect: run("Supabase")
	}, "Supabase"), CascaderAction({
		icon: stripeLogo,
		onSelect: run("Stripe")
	}, "Stripe"), CascaderAction({
		icon: redisLogo,
		onSelect: run("Redis")
	}, "Redis"))];
}

/**
 * A pinned footer, and a flyout that opens to the side.
 *
 * "The property I want is not in this list, it lives in another product" is a
 * normal outcome of a property picker, and the answer to it is a COMMAND rather
 * than another row. `CascaderFooter` pins its actions below the list, where
 * they stay put while the list scrolls, changes level, or filters down to
 * nothing - which is exactly the moment "Import properties from" is most
 * useful, and exactly the moment a row inside the list would have disappeared.
 *
 * `CascaderSubmenu` turns that row into a side-anchored flyout, so the seven
 * connected sources do not have to be seven footer rows. It is one level deep
 * on purpose: a footer is for commands, and a command list that nests is a menu
 * bar in disguise. One command is all this picker needs, and a footer holding a
 * single row is still worth having - it is the border and the pinning that make
 * the row read as an action rather than an eighth option.
 *
 * Nothing in the footer joins the option list. It is not in the arrow-key ring,
 * it is not filtered by the query, and it never becomes a selection - press
 * Escape once to close the flyout and again to close the cascader.
 *
 * The wrapper centres the demo horizontally (`w-full` + `items-center`, so the
 * trigger sits on the middle of the frame whichever surface renders it) and
 * pins it to the TOP (`self-start`). Both the docs frame and the catalog card
 * centre their child vertically, and this example grows a second line the
 * moment a source is imported, so a vertically centred demo would slide up
 * under the reader's cursor as it reports back. `pt-6` then keeps that top edge
 * off the frame.
 */
export default function Pattern() {
	const s = state({
		value: "",
		log: ""
	});
	return el("div", {
		class: "flex w-full flex-col items-center gap-3 self-start px-4 pt-6 pb-4"
	}, Cascader({
		items: properties,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		}
	}, CascaderTrigger({
		"aria-label": "Property",
		render: Button({
			variant: "outline",
			class: "w-72 justify-between gap-2 font-normal"
		})
	}, CascaderValue({
		placeholder: "Select a property"
	})), CascaderContent({
		class: "w-72"
	}, CascaderPanel(CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderFooter(CascaderSubmenu(CascaderSubmenuTrigger({
		icon: importIcon
	}, "Import properties from"), CascaderSubmenuContent(ImportSourceMenu({
		onImport: source => s.log = `Importing from ${source}`
	})))), CascaderStatus()))), el("p", {
		class: "text-muted-foreground min-h-4 text-xs",
		role: "status"
	}, () => s.log));
}
