// Ported from ReUI's c-cascader-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderInput, CascaderItems, CascaderList, CascaderNav, CascaderPanel, CascaderStatus, CascaderTrigger, CascaderValue, useCascaderSelection, withCascader } from "@nemanjan00/qrp-shadcdn/reui/cascader";
import { Bug, Calendar, CreditCard, FileText, Folder, GitPullRequestArrow, Hash, MessageSquare, Receipt, Users, Video } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// ReUI's demo brand marks (its components/ui/svgs), as markup: qrp-shadcdn
// ships no brand logos, and these exist only for the demo.
const BRAND_SVGS = {
	Slack: "<svg viewBox=\"0 0 2447.6 2452.5\"><g clip-rule=\"evenodd\" fill-rule=\"evenodd\"><path d=\"m897.4 0c-135.3.1-244.8 109.9-244.7 245.2-.1 135.3 109.5 245.1 244.8 245.2h244.8v-245.1c.1-135.3-109.5-245.1-244.9-245.3.1 0 .1 0 0 0m0 654h-652.6c-135.3.1-244.9 109.9-244.8 245.2-.2 135.3 109.4 245.1 244.7 245.3h652.7c135.3-.1 244.9-109.9 244.8-245.2.1-135.4-109.5-245.2-244.8-245.3z\" fill=\"#36c5f0\"></path><path d=\"m2447.6 899.2c.1-135.3-109.5-245.1-244.8-245.2-135.3.1-244.9 109.9-244.8 245.2v245.3h244.8c135.3-.1 244.9-109.9 244.8-245.3zm-652.7 0v-654c.1-135.2-109.4-245-244.7-245.2-135.3.1-244.9 109.9-244.8 245.2v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.3z\" fill=\"#2eb67d\"></path><path d=\"m1550.1 2452.5c135.3-.1 244.9-109.9 244.8-245.2.1-135.3-109.5-245.1-244.8-245.2h-244.8v245.2c-.1 135.2 109.5 245 244.8 245.2zm0-654.1h652.7c135.3-.1 244.9-109.9 244.8-245.2.2-135.3-109.4-245.1-244.7-245.3h-652.7c-135.3.1-244.9 109.9-244.8 245.2-.1 135.4 109.4 245.2 244.7 245.3z\" fill=\"#ecb22e\"></path><path d=\"m0 1553.2c-.1 135.3 109.5 245.1 244.8 245.2 135.3-.1 244.9-109.9 244.8-245.2v-245.2h-244.8c-135.3.1-244.9 109.9-244.8 245.2zm652.7 0v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.2v-653.9c.2-135.3-109.4-245.1-244.7-245.3-135.4 0-244.9 109.8-244.8 245.1 0 0 0 .1 0 0\" fill=\"#e01e5a\"></path></g></svg>",
	GithubLight: "<svg viewBox=\"0 0 1024 1024\" fill=\"none\"><path fill=\"#1b1f23\" fill-rule=\"evenodd\" d=\"M512 0C229.12 0 0 229.12 0 512c0 226.56 146.56 417.92 350.08 485.76 25.6 4.48 35.2-10.88 35.2-24.32 0-12.16-.64-52.48-.64-95.36-128.64 23.68-161.92-31.36-172.16-60.16-5.76-14.72-30.72-60.16-52.48-72.32-17.92-9.6-43.52-33.28-.64-33.92 40.32-.64 69.12 37.12 78.72 52.48 46.08 77.44 119.68 55.68 149.12 42.24 4.48-33.28 17.92-55.68 32.64-68.48-113.92-12.8-232.96-56.96-232.96-252.8 0-55.68 19.84-101.76 52.48-137.6-5.12-12.8-23.04-65.28 5.12-135.68 0 0 42.88-13.44 140.8 52.48 40.96-11.52 84.48-17.28 128-17.28s87.04 5.76 128 17.28c97.92-66.56 140.8-52.48 140.8-52.48 28.16 70.4 10.24 122.88 5.12 135.68 32.64 35.84 52.48 81.28 52.48 137.6 0 196.48-119.68 240-233.6 252.8 18.56 16 34.56 46.72 34.56 94.72 0 68.48-.64 123.52-.64 140.8 0 13.44 9.6 29.44 35.2 24.32C877.44 929.92 1024 737.92 1024 512 1024 229.12 794.88 0 512 0\" clip-rule=\"evenodd\"></path></svg>",
	GithubDark: "<svg viewBox=\"0 0 1024 1024\" fill=\"none\"><path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z\" transform=\"scale(64)\" fill=\"#ffff\"></path></svg>",
	GoogleDrive: "<svg viewBox=\"0 0 256 228\"><path fill=\"#1E8E3E\" d=\"M78.8 0 0 136.4l39.4 68.2 78.8-136.4L78.8 0Z\"></path><path fill=\"#FABB05\" d=\"M78.8 0h98.4L256 136.4h-78.8L98.4 0H78.8Z\"></path><path fill=\"#4285F4\" d=\"M39.4 204.6h157.2L256 136.4H98.4L39.4 204.6Z\"></path><path fill=\"#34A853\" d=\"M0 136.4h98.4l-59 68.2L0 136.4Z\"></path><path fill=\"#1967D2\" d=\"M177.2 136.4H256l-59.4 68.2-19.4-68.2Z\"></path></svg>",
	Dropbox: "<svg fill=\"none\" viewBox=\"0 0 128 128\"><path fill=\"#0061FE\" d=\"M0 0h128v128H0z\"></path><path fill=\"#F7F5F2\" d=\"M43.7 32 23.404 44.75 43.701 57.5 64 44.75 84.3 57.5l20.298-12.75L84.299 32 64.002 44.75 43.7 32Zm0 51L23.404 70.25 43.701 57.5 64 70.25 43.702 83Zm20.302-12.75L84.299 57.5l20.298 12.75L84.299 83 64.002 70.25Zm0 29.75L43.7 87.25 64 74.5l20.3 12.75L64.002 100Z\"></path></svg>",
	Stripe: "<svg fill=\"none\" viewBox=\"100 100 312 312\"><path fill=\"#533afd\" fill-rule=\"evenodd\" d=\"m120 392 272-57.683V120l-272 58.357z\" clip-rule=\"evenodd\"></path></svg>",
	Zoom: "<svg preserveAspectRatio=\"xMidYMid\" viewBox=\"0 0 256 256\"><defs><linearGradient id=\"a\" x1=\"23.666%\" x2=\"76.334%\" y1=\"95.6118%\" y2=\"4.3882%\" ><stop offset=\".00006%\" stop-color=\"#0845BF\"></stop><stop offset=\"19.11%\" stop-color=\"#0950DE\"></stop><stop offset=\"38.23%\" stop-color=\"#0B59F6\"></stop><stop offset=\"50%\" stop-color=\"#0B5CFF\"></stop><stop offset=\"67.32%\" stop-color=\"#0E5EFE\"></stop><stop offset=\"77.74%\" stop-color=\"#1665FC\"></stop><stop offset=\"86.33%\" stop-color=\"#246FF9\"></stop><stop offset=\"93.88%\" stop-color=\"#387FF4\"></stop><stop offset=\"100%\" stop-color=\"#4F90EE\"></stop></linearGradient></defs><path fill=\"url(#a)\" d=\"M256 128c0 13.568-1.024 27.136-3.328 40.192-6.912 43.264-41.216 77.568-84.48 84.48C155.136 254.976 141.568 256 128 256c-13.568 0-27.136-1.024-40.192-3.328-43.264-6.912-77.568-41.216-84.48-84.48C1.024 155.136 0 141.568 0 128c0-13.568 1.024-27.136 3.328-40.192 6.912-43.264 41.216-77.568 84.48-84.48C100.864 1.024 114.432 0 128 0c13.568 0 27.136 1.024 40.192 3.328 43.264 6.912 77.568 41.216 84.48 84.48C254.976 100.864 256 114.432 256 128Z\"></path><path fill=\"#FFF\" d=\"M204.032 207.872H75.008c-8.448 0-16.64-4.608-20.48-12.032-4.608-8.704-2.816-19.2 4.096-26.112l89.856-89.856H83.968c-17.664 0-32-14.336-32-32h118.784c8.448 0 16.64 4.608 20.48 12.032 4.608 8.704 2.816 19.2-4.096 26.112l-89.6 90.112h74.496c17.664 0 32 14.08 32 31.744Z\"></path></svg>",
	Loom: "<svg viewBox=\"0 0 256 256\" preserveAspectRatio=\"xMidYMid\"><path fill=\"#625DF5\" d=\"M256 113.765h-74.858l64.83-37.43-14.237-24.667-64.83 37.43 37.421-64.825-24.667-14.246-37.421 64.826V0h-28.476v74.86L76.326 10.027 51.667 24.266 89.096 89.09 24.265 51.668l-14.238 24.66 64.83 37.43H0v28.477h74.85l-64.823 37.43 14.238 24.667 64.824-37.423-37.43 64.825 24.667 14.239 37.429-64.832V256h28.476v-74.853l37.422 64.826 24.665-14.239-37.428-64.832 64.83 37.43 14.24-24.667-64.825-37.423h74.85v-28.477H256ZM128 166.73c-21.472 0-38.876-17.403-38.876-38.876 0-21.472 17.404-38.876 38.876-38.876 21.472 0 38.875 17.404 38.875 38.876 0 21.473-17.403 38.876-38.875 38.876Z\"></path></svg>",
	Discord: "<svg viewBox=\"0 0 256 199\" preserveAspectRatio=\"xMidYMid\"><path d=\"M216.856 16.597A208.502 208.502 0 0 0 164.042 0c-2.275 4.113-4.933 9.645-6.766 14.046-19.692-2.961-39.203-2.961-58.533 0-1.832-4.4-4.55-9.933-6.846-14.046a207.809 207.809 0 0 0-52.855 16.638C5.618 67.147-3.443 116.4 1.087 164.956c22.169 16.555 43.653 26.612 64.775 33.193A161.094 161.094 0 0 0 79.735 175.3a136.413 136.413 0 0 1-21.846-10.632 108.636 108.636 0 0 0 5.356-4.237c42.122 19.702 87.89 19.702 129.51 0a131.66 131.66 0 0 0 5.355 4.237 136.07 136.07 0 0 1-21.886 10.653c4.006 8.02 8.638 15.67 13.873 22.848 21.142-6.58 42.646-16.637 64.815-33.213 5.316-56.288-9.08-105.09-38.056-148.36ZM85.474 135.095c-12.645 0-23.015-11.805-23.015-26.18s10.149-26.2 23.015-26.2c12.867 0 23.236 11.804 23.015 26.2.02 14.375-10.148 26.18-23.015 26.18Zm85.051 0c-12.645 0-23.014-11.805-23.014-26.18s10.148-26.2 23.014-26.2c12.867 0 23.236 11.804 23.015 26.2 0 14.375-10.148 26.18-23.015 26.18Z\" fill=\"#5865F2\"></path></svg>"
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
const Stripe = brandMark("Stripe");
const Zoom = brandMark("Zoom");
const Loom = brandMark("Loom");
const Discord = brandMark("Discord");
/* -------------------------------------------------------------------------- */
/*                                Brand marks                                 */
/* -------------------------------------------------------------------------- */

/**
 * `node.icon` is a ReactNode, so a product logo drops straight in where an
 * IconPlaceholder would otherwise go. The marks are full colour and carry their
 * own fills, so they survive both themes untouched - except GitHub, whose mark
 * is a single flat shape and therefore ships as two files. Rendering both and
 * letting `dark:` pick decides at paint time rather than at render time, so it
 * still works when the theme flips without React re-rendering.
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
const stripeLogo = Stripe({
	class: "size-4",
	"aria-hidden": "true"
});
const zoomLogo = Zoom({
	class: "size-4",
	"aria-hidden": "true"
});
const loomLogo = Loom({
	class: "size-4",
	"aria-hidden": "true"
});
const discordLogo = Discord({
	class: "size-4",
	"aria-hidden": "true"
});

/* -------------------------------------------------------------------------- */
/*                              Capability icons                              */
/* -------------------------------------------------------------------------- */

/**
 * The middle level is a KIND of thing rather than a product, so it keeps
 * generic icons. That contrast is the point: logos say which product a row
 * belongs to, icons say what the row is.
 */
const channelIcon = lucideIcon("hash", Hash, {
	class: "size-4"
});
const messageIcon = lucideIcon("message-square", MessageSquare, {
	class: "size-4"
});
const folderIcon = lucideIcon("folder", Folder, {
	class: "size-4"
});
const pullRequestIcon = lucideIcon("git-pull-request-arrow", GitPullRequestArrow, {
	class: "size-4"
});
const issueIcon = lucideIcon("bug", Bug, {
	class: "size-4"
});
const documentIcon = lucideIcon("file-text", FileText, {
	class: "size-4"
});
const paymentIcon = lucideIcon("credit-card", CreditCard, {
	class: "size-4"
});
const customerIcon = lucideIcon("users", Users, {
	class: "size-4"
});
const invoiceIcon = lucideIcon("receipt", Receipt, {
	class: "size-4"
});
const meetingIcon = lucideIcon("calendar", Calendar, {
	class: "size-4"
});
const videoIcon = lucideIcon("video", Video, {
	class: "size-4"
});

/**
 * Connected products, the areas inside them, and one resource to act on.
 *
 * The leaf carries the product logo again rather than a third icon, because the
 * trigger only ever renders the LEAF's icon - so whichever resource is picked,
 * the closed control still says which product it came from.
 */
const sources = [{
	value: "slack",
	label: "Slack",
	icon: slackLogo,
	children: [{
		value: "slack.channels",
		label: "Channels",
		icon: channelIcon,
		children: [{
			value: "slack.channels.product-launch",
			label: "#product-launch",
			icon: slackLogo
		}, {
			value: "slack.channels.design-review",
			label: "#design-review",
			icon: slackLogo
		}, {
			value: "slack.channels.incidents",
			label: "#incidents",
			icon: slackLogo
		}]
	}, {
		value: "slack.messages",
		label: "Direct messages",
		icon: messageIcon,
		children: [{
			value: "slack.messages.mentions",
			label: "Mentions",
			icon: slackLogo
		}, {
			value: "slack.messages.saved",
			label: "Saved items",
			icon: slackLogo
		}]
	}]
}, {
	value: "github",
	label: "GitHub",
	icon: githubLogo,
	children: [{
		value: "github.repositories",
		label: "Repositories",
		icon: folderIcon,
		children: [{
			value: "github.repositories.web",
			label: "reui/web",
			icon: githubLogo
		}, {
			value: "github.repositories.registry",
			label: "reui/registry",
			icon: githubLogo
		}]
	}, {
		value: "github.pull-requests",
		label: "Pull requests",
		icon: pullRequestIcon,
		children: [{
			value: "github.pull-requests.review",
			label: "Awaiting review",
			icon: githubLogo
		}, {
			value: "github.pull-requests.merge",
			label: "Ready to merge",
			icon: githubLogo
		}]
	}, {
		value: "github.issues",
		label: "Issues",
		icon: issueIcon,
		children: [{
			value: "github.issues.assigned",
			label: "Assigned to me",
			icon: githubLogo
		}, {
			value: "github.issues.triage",
			label: "Triage backlog",
			icon: githubLogo
		}]
	}]
}, {
	value: "drive",
	label: "Google Drive",
	icon: driveLogo,
	children: [{
		value: "drive.shared",
		label: "Shared drives",
		icon: folderIcon,
		children: [{
			value: "drive.shared.design",
			label: "Design",
			icon: driveLogo
		}, {
			value: "drive.shared.marketing",
			label: "Marketing",
			icon: driveLogo
		}]
	}, {
		value: "drive.documents",
		label: "Documents",
		icon: documentIcon,
		children: [{
			value: "drive.documents.checklist",
			label: "Launch checklist",
			icon: driveLogo
		}, {
			value: "drive.documents.guidelines",
			label: "Brand guidelines",
			icon: driveLogo
		}]
	}]
}, {
	value: "dropbox",
	label: "Dropbox",
	icon: dropboxLogo,
	children: [{
		value: "dropbox.folders",
		label: "Team folders",
		icon: folderIcon,
		children: [{
			value: "dropbox.folders.contracts",
			label: "Contracts",
			icon: dropboxLogo
		}, {
			value: "dropbox.folders.photography",
			label: "Photography",
			icon: dropboxLogo
		}]
	}, {
		value: "dropbox.paper",
		label: "Paper docs",
		icon: documentIcon,
		children: [{
			value: "dropbox.paper.weekly",
			label: "Weekly notes",
			icon: dropboxLogo
		}, {
			value: "dropbox.paper.retro",
			label: "Retro board",
			icon: dropboxLogo
		}]
	}]
}, {
	value: "stripe",
	label: "Stripe",
	icon: stripeLogo,
	children: [{
		value: "stripe.payments",
		label: "Payments",
		icon: paymentIcon,
		children: [{
			value: "stripe.payments.charges",
			label: "Recent charges",
			icon: stripeLogo
		}, {
			value: "stripe.payments.disputes",
			label: "Disputes",
			icon: stripeLogo
		}]
	}, {
		value: "stripe.customers",
		label: "Customers",
		icon: customerIcon,
		children: [{
			value: "stripe.customers.subscribers",
			label: "Subscribers",
			icon: stripeLogo
		}, {
			value: "stripe.customers.trials",
			label: "Trials",
			icon: stripeLogo
		}]
	}, {
		value: "stripe.invoices",
		label: "Invoices",
		icon: invoiceIcon,
		children: [{
			value: "stripe.invoices.drafts",
			label: "Drafts",
			icon: stripeLogo
		}, {
			value: "stripe.invoices.overdue",
			label: "Past due",
			icon: stripeLogo
		}]
	}]
}, {
	value: "zoom",
	label: "Zoom",
	icon: zoomLogo,
	children: [{
		value: "zoom.meetings",
		label: "Meetings",
		icon: meetingIcon,
		children: [{
			value: "zoom.meetings.upcoming",
			label: "Upcoming",
			icon: zoomLogo
		}, {
			value: "zoom.meetings.recurring",
			label: "Recurring",
			icon: zoomLogo
		}]
	}, {
		value: "zoom.recordings",
		label: "Recordings",
		icon: videoIcon,
		children: [{
			value: "zoom.recordings.cloud",
			label: "Cloud recordings",
			icon: zoomLogo
		}, {
			value: "zoom.recordings.transcripts",
			label: "Transcripts",
			icon: zoomLogo
		}]
	}]
}, {
	value: "loom",
	label: "Loom",
	icon: loomLogo,
	children: [{
		value: "loom.videos",
		label: "Videos",
		icon: videoIcon,
		children: [{
			value: "loom.videos.recent",
			label: "Recent recordings",
			icon: loomLogo
		}, {
			value: "loom.videos.shared",
			label: "Shared with me",
			icon: loomLogo
		}]
	}, {
		value: "loom.spaces",
		label: "Spaces",
		icon: folderIcon,
		children: [{
			value: "loom.spaces.engineering",
			label: "Engineering",
			icon: loomLogo
		}, {
			value: "loom.spaces.sales",
			label: "Sales",
			icon: loomLogo
		}]
	}]
}, {
	value: "discord",
	label: "Discord",
	icon: discordLogo,
	children: [{
		value: "discord.channels",
		label: "Channels",
		icon: channelIcon,
		children: [{
			value: "discord.channels.announcements",
			label: "#announcements",
			icon: discordLogo
		}, {
			value: "discord.channels.help",
			label: "#help",
			icon: discordLogo
		}]
	}, {
		value: "discord.members",
		label: "Members",
		icon: customerIcon,
		children: [{
			value: "discord.members.moderators",
			label: "Moderators",
			icon: discordLogo
		}, {
			value: "discord.members.joiners",
			label: "New joiners",
			icon: discordLogo
		}]
	}]
}];
/**
 * A fully headless trigger. `useCascaderSelection` hands back the resolved
 * nodes and their ancestor chain as plain data, so this renders whatever it
 * likes - here the product logo taken from the ROOT of the chain next to a
 * two-line label with a monospace resource slug - without going through
 * `CascaderValue` at all.
 */
function ResourceValue() {
	return withCascader((cascader) => () => resourceValue(useCascaderSelection(cascader)));
}

const copy = (icon) => (Array.isArray(icon) ? icon.map(copy) : icon && icon.cloneNode(true));

function resourceValue({
	firstPath,
	isEmpty
}) {
	if (isEmpty) {
		return el("span", {
			class: "text-muted-foreground"
		}, "Select a resource");
	}
	const brand = firstPath[0];
	const leaf = firstPath[firstPath.length - 1];
	const slug = leaf?.value.split(".").join("/");
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, el("span", {
		class: "flex shrink-0 items-center"
	}, copy(brand?.icon)), el("span", {
		class: "flex min-w-0 flex-col items-start leading-tight"
	}, el("span", {
		class: "truncate text-sm font-medium"
	}, leaf?.label), el("span", {
		class: "text-muted-foreground truncate font-mono text-[10px]"
	}, slug)));
}

/**
 * How the trigger renders the selection, all on one cascader instance.
 *
 * A connected-product tree is exactly where a bare leaf label stops being
 * enough: "Channels" exists under both Slack and Discord, and "#help" says
 * nothing about which of the two it came from. Switch the format to see the
 * trade-off between compactness and being unambiguous - the last option drops
 * `CascaderValue` entirely for a headless renderer.
 *
 * `maxSegments` is 2 rather than the default 3 because a product path is three
 * segments deep, and a limit of three would never actually collapse anything.
 * At two, `collapse="middle"` keeps the product and the resource and folds the
 * area between them, while `collapse="start"` keeps the tail and folds the
 * product away.
 *
 * The buttons sit BELOW the control and the control's row reserves the height
 * of the tallest trigger, so switching to the two-line headless renderer does
 * not shove the buttons down the page mid-comparison.
 */
export default function Pattern() {
	const s = state({
		value: "",
		format: "collapsed"
	});
	return el("div", {
		class: "flex w-full flex-col items-center p-4"
	}, el("div", {
		class: "flex w-full max-w-sm flex-col gap-4"
	}, el("div", {
		class: "min-h-12 w-full"
	}, Cascader({
		items: sources,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		}
	}, CascaderTrigger({
		"aria-label": "Resource",
		render: Button({
			variant: "outline",
			class: "h-auto min-h-9 w-full justify-between gap-2 py-1.5 font-normal"
		})
	}, () => s.format === "custom" ? ResourceValue() : CascaderValue({
		placeholder: "Select a resource",
		display: () => s.format === "leaf" ? "leaf" : "path",
		collapse: () => s.format === "full" ? "none" : s.format === "tail" ? "start" : "middle",
		maxSegments: 2
	})), CascaderContent({
		class: "w-72"
	}, CascaderPanel(CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderStatus())))), ToggleGroup({
		variant: "outline",
		size: "sm",
		value: () => s.format,
		onValueChange: next => next && (s.format = next),
		class: "self-center"
	}, ToggleGroupItem({
		value: "collapsed"
	}, "Collapsed"), ToggleGroupItem({
		value: "full"
	}, "Full"), ToggleGroupItem({
		value: "tail"
	}, "Tail"), ToggleGroupItem({
		value: "leaf"
	}, "Leaf"), ToggleGroupItem({
		value: "custom"
	}, "Headless"))));
}
