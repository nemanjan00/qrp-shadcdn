/**
 * icons/index.js — the handful of lucide icons the components draw.
 *
 * Path data from lucide (https://lucide.dev, ISC License, Copyright (c) Lucide
 * Contributors). Each export is a factory `Icon(props?)` returning an <svg>;
 * pass `class` to size it (`size-4` is the shadcn default inside buttons).
 * For other icons, pass any SVG node — components accept any renderable.
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, cn } from "../utils/index.js";

const icon = (name, shapes) => (...args) => {
	const { props } = parseArgs(args);
	const rest = Object.assign({}, props);

	delete rest.class;

	return el("svg", Object.assign({
		xmlns: "http://www.w3.org/2000/svg",
		width: "24",
		height: "24",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "2",
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		"aria-hidden": "true",
		class: cn(`lucide lucide-${name}`, props.class)
	}, rest), ...shapes.map(([tag, attrs]) => el(tag, attrs)));
};

const path = (d) => ["path", { d }];
const circle = (cx, cy, r) => ["circle", { cx, cy, r }];

export const CheckIcon = icon("check", [path("M20 6 9 17l-5-5")]);
export const ChevronDownIcon = icon("chevron-down", [path("m6 9 6 6 6-6")]);
export const ChevronUpIcon = icon("chevron-up", [path("m18 15-6-6-6 6")]);
export const ChevronRightIcon = icon("chevron-right", [path("m9 18 6-6-6-6")]);
export const ChevronLeftIcon = icon("chevron-left", [path("m15 18-6-6 6-6")]);
export const ChevronsUpDownIcon = icon("chevrons-up-down", [path("m7 15 5 5 5-5"), path("m7 9 5-5 5 5")]);
export const XIcon = icon("x", [path("M18 6 6 18"), path("m6 6 12 12")]);
export const CircleIcon = icon("circle", [circle("12", "12", "10")]);
export const DotIcon = icon("dot", [circle("12", "12", "1")]);
export const MoreHorizontalIcon = icon("ellipsis", [circle("12", "12", "1"), circle("19", "12", "1"), circle("5", "12", "1")]);
export const SearchIcon = icon("search", [path("m21 21-4.34-4.34"), circle("11", "11", "8")]);
export const MinusIcon = icon("minus", [path("M5 12h14")]);
export const GripVerticalIcon = icon("grip-vertical", [
	circle("9", "12", "1"), circle("9", "5", "1"), circle("9", "19", "1"),
	circle("15", "12", "1"), circle("15", "5", "1"), circle("15", "19", "1")
]);
export const Loader2Icon = icon("loader-circle", [path("M21 12a9 9 0 1 1-6.219-8.56")]);
export const PanelLeftIcon = icon("panel-left", [["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2" }], path("M9 3v18")]);
export const ArrowLeftIcon = icon("arrow-left", [path("m12 19-7-7 7-7"), path("M19 12H5")]);
export const ArrowRightIcon = icon("arrow-right", [path("M5 12h14"), path("m12 5 7 7-7 7")]);
export const CalendarIcon = icon("calendar", [
	path("M8 2v3"), path("M16 2v3"), ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }], path("M3 9h18")
]);
export const ArrowUpIcon = icon("arrow-up", [path("m5 12 7-7 7 7"), path("M12 19V5")]);
export const ArrowDownIcon = icon("arrow-down", [path("M12 5v14"), path("m19 12-7 7-7-7")]);
export const ArrowUpDownIcon = icon("arrow-up-down", [path("m21 16-4 4-4-4"), path("M17 20V4"), path("m3 8 4-4 4 4"), path("M7 4v16")]);
export const ChevronsLeftIcon = icon("chevrons-left", [path("m11 17-5-5 5-5"), path("m18 17-5-5 5-5")]);
export const ChevronsRightIcon = icon("chevrons-right", [path("m6 17 5-5-5-5"), path("m13 17 5-5-5-5")]);
export const StarIcon = icon("star", [path("M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z")]);
export const PipetteIcon = icon("pipette", [path("m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12"), path("m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z"), path("m2 22 .414-.414")]);
export const CopyIcon = icon("copy", [["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }], path("M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2")]);
export const ArrowLeftToLineIcon = icon("arrow-left-to-line", [path("M3 19V5"), path("m13 6-6 6 6 6"), path("M7 12h14")]);
export const ArrowRightToLineIcon = icon("arrow-right-to-line", [path("M17 12H3"), path("m11 18 6-6-6-6"), path("M21 5v14")]);
export const Settings2Icon = icon("settings-2", [path("M14 17H5"), path("M19 7h-9"), circle("17", "17", "3"), circle("7", "7", "3")]);
export const PinOffIcon = icon("pin-off", [path("M12 17v5"), path("M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89"), path("m2 2 20 20"), path("M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11")]);
export const PlusIcon = icon("plus", [path("M5 12h14"), path("M12 5v14")]);
export const CirclePlusIcon = icon("circle-plus", [circle("12", "12", "10"), path("M8 12h8"), path("M12 8v8")]);
// Filters (reui/filters.js)
export const ListFilterPlusIcon = icon("list-filter-plus", [path("M12 5H2"), path("M6 12h12"), path("M9 19h6"), path("M16 5h6"), path("M19 8V2")]);
export const ListFilterIcon = icon("list-filter", [path("M2 5h20"), path("M6 12h12"), path("M9 19h6")]);
export const EllipsisVerticalIcon = icon("ellipsis-vertical", [circle("12", "12", "1"), circle("12", "5", "1"), circle("12", "19", "1")]);
export const ArrowLeftRightIcon = icon("arrow-left-right", [path("M8 3 4 7l4 4"), path("M4 7h16"), path("m16 21 4-4-4-4"), path("M20 17H4")]);
export const LayersIcon = icon("layers", [path("M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"), path("M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"), path("M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17")]);
export const SlidersHorizontalIcon = icon("sliders-horizontal", [path("M10 5H3"), path("M12 19H3"), path("M14 3v4"), path("M16 17v4"), path("M21 12h-9"), path("M21 19h-5"), path("M21 5h-7"), path("M8 10v4"), path("M8 12H3")]);
export const Trash2Icon = icon("trash-2", [path("M10 11v6"), path("M14 11v6"), path("M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"), path("M3 6h18"), path("M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2")]);
export const CornerDownRightIcon = icon("corner-down-right", [path("m15 10 5 5-5 5"), path("M4 4v7a4 4 0 0 0 4 4h12")]);
export const RefreshCwIcon = icon("refresh-cw", [path("M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"), path("M21 3v5h-5"), path("M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"), path("M8 16H3v5")]);
export const CircleAlertIcon = icon("circle-alert", [circle("12", "12", "10"), ["line", { x1: "12", x2: "12", y1: "8", y2: "12" }], ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16" }]]);
export const UngroupIcon = icon("ungroup", [["rect", { x: "11", y: "14", width: "10", height: "7", rx: "2" }], ["rect", { x: "3", y: "3", width: "10", height: "7", rx: "2" }]]);
export const FolderPlusIcon = icon("folder-plus", [path("M12 10v6"), path("M9 13h6"), path("M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z")]);
// Emoji picker (reui/emoji-picker.js). Two-word names carry lucide-react's
// alias class too (`face-slightly-smiling` is the `smile` alias).
export const ClockIcon = icon("clock", [circle("12", "12", "10"), path("M12 6v6l4 2")]);
export const SmileIcon = icon("face-slightly-smiling lucide-smile", [path("M15 10V9"), path("M16.472 15a6 6 0 0 1-8.943 0"), path("M9 10V9"), circle("12", "12", "10")]);
export const SmilePlusIcon = icon("face-slightly-smiling-plus lucide-smile-plus", [path("M13.267 2.08a10 10 0 1 0 8.653 8.653"), path("M15 10V9"), path("M16 5h6"), path("M16.472 15a6 6 0 0 1-8.943 0"), path("M19 2v6"), path("M9 10V9")]);
export const UserRoundIcon = icon("user-round lucide-user-2", [circle("12", "8", "5"), path("M20 21a8 8 0 0 0-16 0")]);
export const LeafIcon = icon("leaf", [path("M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"), path("M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13")]);
export const CoffeeIcon = icon("coffee", [path("M10 2v2"), path("M14 2v2"), path("M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"), path("M6 2v2")]);
export const CarIcon = icon("car", [path("M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"), circle("7", "17", "2"), path("M9 17h6"), circle("17", "17", "2")]);
export const VolleyballIcon = icon("volleyball", [path("M11 7a16 16 20 0 1 10.98 4.362"), path("M12 12a13 13 0 0 1-8.66 5"), path("M16.83 13.634a16 16 0 0 1-9.267 7.328"), path("M20.66 17A13 13 0 0 0 12 12a13 13 0 0 1 0-10"), path("M8.17 15.366a16 16 0 0 1-1.713-11.69"), circle("12", "12", "10")]);
export const LightbulbIcon = icon("lightbulb", [path("M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"), path("M9 18h6"), path("M10 22h4")]);
export const HeartIcon = icon("heart", [path("M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5")]);
export const FlagIcon = icon("flag", [path("M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528")]);
export const SparklesIcon = icon("sparkles lucide-stars", [path("M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"), path("M20 2v4"), path("M22 4h-4"), circle("4", "20", "2")]);
export const CornerUpLeftIcon = icon("corner-up-left", [path("M20 20v-7a4 4 0 0 0-4-4H4"), path("M9 14 4 9l5-5")]);
export const CornerUpRightIcon = icon("corner-up-right", [path("m15 14 5-5-5-5"), path("M4 20v-7a4 4 0 0 1 4-4h12")]);
// Signature pad (reui/signature-pad.js).
export const Undo2Icon = icon("undo-2", [path("M9 14 4 9l5-5"), path("M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11")]);
export const Redo2Icon = icon("redo-2", [path("m15 14 5-5-5-5"), path("M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13")]);
export const BrushCleaningIcon = icon("brush-cleaning", [path("m16 22-1-4"), path("M19 14a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1"), path("M19 14H5l-1.973 6.767A1 1 0 0 0 4 22h16a1 1 0 0 0 .973-1.233z"), path("m8 22 1-4")]);
export const SaveIcon = icon("save", [path("M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"), path("M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"), path("M7 3v4a1 1 0 0 0 1 1h7")]);
export const GlobeIcon = icon("globe", [circle("12", "12", "10"), path("M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"), path("M2 12h20")]);
export const RepeatIcon = icon("repeat", [path("m17 2 4 4-4 4"), path("M3 11v-1a4 4 0 0 1 4-4h14"), path("m7 22-4-4 4-4"), path("M21 13v1a4 4 0 0 1-4 4H3")]);
export const GripHorizontalIcon = icon("grip-horizontal", [circle("12", "9", "1"), circle("19", "9", "1"), circle("5", "9", "1"), circle("12", "15", "1"), circle("19", "15", "1"), circle("5", "15", "1")]);
