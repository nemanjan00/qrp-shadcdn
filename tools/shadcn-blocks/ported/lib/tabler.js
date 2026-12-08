// Tabler icons (https://tabler.io/icons, MIT, Copyright (c) 2020-2024 Paweł Kuna) that the
// shadcn block ports use, drawn with the markup @tabler/icons-react produces:
// <svg class="tabler-icon tabler-icon-<name> …">. Path data from @tabler/icons'
// tabler-nodes-outline.json; regenerate when a ported block needs another.
import { el } from "@nemanjan00/qrp";
import { cn } from "@nemanjan00/qrp-shadcdn";

const OUTLINE = {
	xmlns: "http://www.w3.org/2000/svg",
	width: "24",
	height: "24",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "2",
	"stroke-linecap": "round",
	"stroke-linejoin": "round"
};
const FILLED = { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "currentColor", stroke: "none" };

const NODES = {
	IconCamera: ["camera", false, [["path",{"d":"M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2"}],["path",{"d":"M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"}]]],
	IconChartBar: ["chart-bar", false, [["path",{"d":"M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -6"}],["path",{"d":"M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -10"}],["path",{"d":"M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -14"}],["path",{"d":"M4 20h14"}]]],
	IconChevronDown: ["chevron-down", false, [["path",{"d":"M6 9l6 6l6 -6"}]]],
	IconChevronLeft: ["chevron-left", false, [["path",{"d":"M15 6l-6 6l6 6"}]]],
	IconChevronRight: ["chevron-right", false, [["path",{"d":"M9 6l6 6l-6 6"}]]],
	IconChevronsLeft: ["chevrons-left", false, [["path",{"d":"M11 7l-5 5l5 5"}],["path",{"d":"M17 7l-5 5l5 5"}]]],
	IconChevronsRight: ["chevrons-right", false, [["path",{"d":"M7 7l5 5l-5 5"}],["path",{"d":"M13 7l5 5l-5 5"}]]],
	IconCircleCheckFilled: ["circle-check-filled", true, [["path",{"d":"M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z"}]]],
	IconCirclePlusFilled: ["circle-plus-filled", true, [["path",{"d":"M4.929 4.929a10 10 0 1 1 14.141 14.141a10 10 0 0 1 -14.14 -14.14m8.071 4.071a1 1 0 1 0 -2 0v2h-2a1 1 0 1 0 0 2h2v2a1 1 0 1 0 2 0v-2h2a1 1 0 1 0 0 -2h-2v-2z"}]]],
	IconCreditCard: ["credit-card", false, [["path",{"d":"M3 8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -8"}],["path",{"d":"M3 10l18 0"}],["path",{"d":"M7 15l.01 0"}],["path",{"d":"M11 15l2 0"}]]],
	IconDashboard: ["dashboard", false, [["path",{"d":"M10 13a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"}],["path",{"d":"M13.45 11.55l2.05 -2.05"}],["path",{"d":"M6.4 20a9 9 0 1 1 11.2 0l-11.2 0"}]]],
	IconDatabase: ["database", false, [["path",{"d":"M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0"}],["path",{"d":"M4 6v6a8 3 0 0 0 16 0v-6"}],["path",{"d":"M4 12v6a8 3 0 0 0 16 0v-6"}]]],
	IconDots: ["dots", false, [["path",{"d":"M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}]]],
	IconDotsVertical: ["dots-vertical", false, [["path",{"d":"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}]]],
	IconFileAi: ["file-ai", false, [["path",{"d":"M14 3v4a1 1 0 0 0 1 1h4"}],["path",{"d":"M10 21h-3a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v4"}],["path",{"d":"M14 21v-4a2 2 0 1 1 4 0v4"}],["path",{"d":"M14 19h4"}],["path",{"d":"M21 15v6"}]]],
	IconFileDescription: ["file-description", false, [["path",{"d":"M14 3v4a1 1 0 0 0 1 1h4"}],["path",{"d":"M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"}],["path",{"d":"M9 17h6"}],["path",{"d":"M9 13h6"}]]],
	IconFileWord: ["file-word", false, [["path",{"d":"M14 3v4a1 1 0 0 0 1 1h4"}],["path",{"d":"M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"}],["path",{"d":"M9 12l1.333 5l1.667 -4l1.667 4l1.333 -5"}]]],
	IconFolder: ["folder", false, [["path",{"d":"M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"}]]],
	IconGripVertical: ["grip-vertical", false, [["path",{"d":"M8 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M8 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M8 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M14 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}],["path",{"d":"M14 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"}]]],
	IconHelp: ["help", false, [["path",{"d":"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"}],["path",{"d":"M12 17l0 .01"}],["path",{"d":"M12 13.5a1.5 1.5 0 0 1 1 -1.5a2.6 2.6 0 1 0 -3 -4"}]]],
	IconInnerShadowTop: ["inner-shadow-top", false, [["path",{"d":"M5.636 5.636a9 9 0 1 0 12.728 12.728a9 9 0 0 0 -12.728 -12.728"}],["path",{"d":"M16.243 7.757a6 6 0 0 0 -8.486 0"}]]],
	IconLayoutColumns: ["layout-columns", false, [["path",{"d":"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12"}],["path",{"d":"M12 4l0 16"}]]],
	IconListDetails: ["list-details", false, [["path",{"d":"M13 5h8"}],["path",{"d":"M13 9h5"}],["path",{"d":"M13 15h8"}],["path",{"d":"M13 19h5"}],["path",{"d":"M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4"}],["path",{"d":"M3 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4"}]]],
	IconLoader: ["loader", false, [["path",{"d":"M12 6l0 -3"}],["path",{"d":"M16.25 7.75l2.15 -2.15"}],["path",{"d":"M18 12l3 0"}],["path",{"d":"M16.25 16.25l2.15 2.15"}],["path",{"d":"M12 18l0 3"}],["path",{"d":"M7.75 16.25l-2.15 2.15"}],["path",{"d":"M6 12l-3 0"}],["path",{"d":"M7.75 7.75l-2.15 -2.15"}]]],
	IconLogout: ["logout", false, [["path",{"d":"M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2"}],["path",{"d":"M9 12h12l-3 -3"}],["path",{"d":"M18 15l3 -3"}]]],
	IconMail: ["mail", false, [["path",{"d":"M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10"}],["path",{"d":"M3 7l9 6l9 -6"}]]],
	IconNotification: ["notification", false, [["path",{"d":"M10 6h-3a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-3"}],["path",{"d":"M14 7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"}]]],
	IconPlus: ["plus", false, [["path",{"d":"M12 5l0 14"}],["path",{"d":"M5 12l14 0"}]]],
	IconReport: ["report", false, [["path",{"d":"M8 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h5.697"}],["path",{"d":"M18 14v4h4"}],["path",{"d":"M18 11v-4a2 2 0 0 0 -2 -2h-2"}],["path",{"d":"M8 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2"}],["path",{"d":"M14 18a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"}],["path",{"d":"M8 11h4"}],["path",{"d":"M8 15h3"}]]],
	IconSearch: ["search", false, [["path",{"d":"M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"}],["path",{"d":"M21 21l-6 -6"}]]],
	IconSettings: ["settings", false, [["path",{"d":"M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065"}],["path",{"d":"M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"}]]],
	IconShare3: ["share-3", false, [["path",{"d":"M13 4v4c-6.575 1.028 -9.02 6.788 -10 12c-.037 .206 5.384 -5.962 10 -6v4l8 -7l-8 -7"}]]],
	IconTrash: ["trash", false, [["path",{"d":"M4 7l16 0"}],["path",{"d":"M10 11l0 6"}],["path",{"d":"M14 11l0 6"}],["path",{"d":"M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"}],["path",{"d":"M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"}]]],
	IconTrendingDown: ["trending-down", false, [["path",{"d":"M3 7l6 6l4 -4l8 8"}],["path",{"d":"M21 10l0 7l-7 0"}]]],
	IconTrendingUp: ["trending-up", false, [["path",{"d":"M3 17l6 -6l4 4l8 -8"}],["path",{"d":"M14 7l7 0l0 7"}]]],
	IconUserCircle: ["user-circle", false, [["path",{"d":"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"}],["path",{"d":"M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"}],["path",{"d":"M6.168 18.849a4 4 0 0 1 3.832 -2.849h4a4 4 0 0 1 3.834 2.855"}]]],
	IconUsers: ["users", false, [["path",{"d":"M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"}],["path",{"d":"M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"}],["path",{"d":"M16 3.13a4 4 0 0 1 0 7.75"}],["path",{"d":"M21 21v-2a4 4 0 0 0 -3 -3.85"}]]]
};

const tablerIcon = ([slug, isFilled, node]) => (props = {}) => {
	const rest = Object.fromEntries(Object.entries(props).filter(([key]) => key !== "class"));
	return el("svg", { ...(isFilled ? FILLED : OUTLINE), ...rest, class: cn(`tabler-icon tabler-icon-${slug}`, props.class) },
		...node.map(([tag, attributes]) => el(tag, attributes)));
};

export const IconCamera = tablerIcon(NODES.IconCamera);
export const IconChartBar = tablerIcon(NODES.IconChartBar);
export const IconChevronDown = tablerIcon(NODES.IconChevronDown);
export const IconChevronLeft = tablerIcon(NODES.IconChevronLeft);
export const IconChevronRight = tablerIcon(NODES.IconChevronRight);
export const IconChevronsLeft = tablerIcon(NODES.IconChevronsLeft);
export const IconChevronsRight = tablerIcon(NODES.IconChevronsRight);
export const IconCircleCheckFilled = tablerIcon(NODES.IconCircleCheckFilled);
export const IconCirclePlusFilled = tablerIcon(NODES.IconCirclePlusFilled);
export const IconCreditCard = tablerIcon(NODES.IconCreditCard);
export const IconDashboard = tablerIcon(NODES.IconDashboard);
export const IconDatabase = tablerIcon(NODES.IconDatabase);
export const IconDots = tablerIcon(NODES.IconDots);
export const IconDotsVertical = tablerIcon(NODES.IconDotsVertical);
export const IconFileAi = tablerIcon(NODES.IconFileAi);
export const IconFileDescription = tablerIcon(NODES.IconFileDescription);
export const IconFileWord = tablerIcon(NODES.IconFileWord);
export const IconFolder = tablerIcon(NODES.IconFolder);
export const IconGripVertical = tablerIcon(NODES.IconGripVertical);
export const IconHelp = tablerIcon(NODES.IconHelp);
export const IconInnerShadowTop = tablerIcon(NODES.IconInnerShadowTop);
export const IconLayoutColumns = tablerIcon(NODES.IconLayoutColumns);
export const IconListDetails = tablerIcon(NODES.IconListDetails);
export const IconLoader = tablerIcon(NODES.IconLoader);
export const IconLogout = tablerIcon(NODES.IconLogout);
export const IconMail = tablerIcon(NODES.IconMail);
export const IconNotification = tablerIcon(NODES.IconNotification);
export const IconPlus = tablerIcon(NODES.IconPlus);
export const IconReport = tablerIcon(NODES.IconReport);
export const IconSearch = tablerIcon(NODES.IconSearch);
export const IconSettings = tablerIcon(NODES.IconSettings);
export const IconShare3 = tablerIcon(NODES.IconShare3);
export const IconTrash = tablerIcon(NODES.IconTrash);
export const IconTrendingDown = tablerIcon(NODES.IconTrendingDown);
export const IconTrendingUp = tablerIcon(NODES.IconTrendingUp);
export const IconUserCircle = tablerIcon(NODES.IconUserCircle);
export const IconUsers = tablerIcon(NODES.IconUsers);
