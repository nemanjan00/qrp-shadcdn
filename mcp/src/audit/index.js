// get_audit_checklist: the done gate, as data. The items mirror the skill's
// quality.md; `validate` names the validate_usage code that checks an item
// automatically, when one does.

const CHECKLIST = [
	{ area: "qrp", items: [
		{ id: "thunks", check: "Every value that changes later reaches the DOM through a thunk (`() => s.x`), a `[state, \"key\"]` binding, `list()` or `when()`; no bare `s.x` snapshot.", validate: "snapshot-value" },
		{ id: "list", check: "Arrays that change render with `list(source, key, render)` and a unique, stable key; no `...arr.map()` children for them.", validate: "spread-map" },
		{ id: "cleanup", check: "Listeners on window/document, timers, observers and sockets created in a component are removed in `onDispose()`." },
		{ id: "one-core", check: "One qrp core: npm imports only, no CDN URL or `dist/` path; one installed @nemanjan00/qrp.", validate: "cdn-import, deep-import, two-qrp-copies" },
		{ id: "batch", check: "Updates that touch several keys are wrapped in `batch()`; effects read only what they should (`untracked()` for the rest)." },
		{ id: "no-react", check: "No JSX, React hooks or React imports; components are called as functions.", validate: "jsx, react-hook, react-import" }
	] },
	{ area: "api", items: [
		{ id: "names", check: "Every import names an export of its entry (`@nemanjan00/qrp-shadcdn`, `/reui/<name>`, `/styles`, qrp's subpaths); ReUI's Badge/Alert come from `/reui/badge` and `/reui/alert`.", validate: "unknown-export, unknown-entry" },
		{ id: "props", check: "Every prop is documented for its component (get_component); change callbacks are `onValueChange` / `onCheckedChange` / `onOpenChange`, never `onChange`.", validate: "unknown-prop, unknown-callback" },
		{ id: "parts", check: "Triggers wrap a single child (`DialogTrigger(Button(…))`); tags swap with `as`, not `asChild`.", validate: "as-child" },
		{ id: "owners", check: "Tables, filters, boards, modals, menus and toasts use their components (DataGrid, Filters, Kanban, Dialog, DropdownMenu, Toaster), not hand-rolled markup.", validate: "raw-control" }
	] },
	{ area: "setup", items: [
		{ id: "source", check: "The Tailwind stylesheet imports tailwindcss, tw-animate-css and @nemanjan00/qrp-shadcdn/theme.css, and has an @source that resolves to node_modules/@nemanjan00/qrp-shadcdn.", validate: "missing-source, source-not-found, css-no-theme" },
		{ id: "look", check: "One look: the styles/<look>.js import, the styles/<look>.css import (and its font) and components.json's style agree.", validate: "look-css-missing, several-looks" },
		{ id: "peers", check: "ReUI primitives are imported from their own entry (`/reui/rating`), not the aggregate `/reui` (which needs every optional peer installed), and the peers a primitive uses are installed (Data Grid: @tanstack/table-core, @tanstack/virtual-core; Cascader: @tanstack/virtual-core; Event Calendar, Gantt: date-fns, @date-fns/tz; Date Selector, Filters: date-fns; Phone Input: libphonenumber-js; Code Block: shiki). get_install_command lists them per component." }
	] },
	{ area: "design", items: [
		{ id: "shape", check: "No radius, height, padding or shadow classes on Button, Input, SelectTrigger, Card or Frame; `size` and `variant` instead." },
		{ id: "surfaces", check: "Panels are Card or Frame; 1 container family per screen; no panel inside a panel." },
		{ id: "spacing", check: "gap-* on parents on the spacing ladder (row 1-2, group 3-4, section 6-8)." },
		{ id: "color", check: "Semantic tokens and Badge/Alert variants for state; raw palette only for identity, with its dark: pair." },
		{ id: "states", check: "Each data region has empty (1 action), loading (Skeleton in the real layout) and error (Retry) states." },
		{ id: "responsive", check: "No horizontal page scroll at 390px; tables scroll inside their Frame; every action stays reachable." },
		{ id: "dark", check: "Light and dark both checked (`class=\"dark\"` on <html>)." }
	] },
	{ area: "accessibility", items: [
		{ id: "labels", check: "Icon-only buttons have aria-label; decorative icons aria-hidden." },
		{ id: "links", check: "Navigation is real anchors (`as: \"a\", href`); `aria-current` on the current item; target=_blank pairs rel=\"noopener noreferrer\"." },
		{ id: "confirm", check: "Destructive confirms use AlertDialog or confirmDialog({ destructive: true })." },
		{ id: "live", check: "Loading and error messages are announced (role=\"status\" or aria-live)." },
		{ id: "keyboard", check: "Everything interactive is reachable by keyboard with a visible focus ring." }
	] },
	{ area: "security", items: [
		{ id: "html", check: "No innerHTML with data; text renders as text children (qrp's html`` escapes holes).", validate: "inner-html" },
		{ id: "secrets", check: "No real PII, secrets or tokens in demo or committed code." }
	] }
];

const HAND_BACK = [
	"Installed: each registry item (or \"none: npm imports only\").",
	"State: the state() objects and what binds to them.",
	"States: covered, or which are missing.",
	"Checks: validate_usage, the skill's C1-C5 self-checks, this checklist, lint, a browser look; each run, or \"not run\" and why.",
	"Deviations: any rule broken or check hit left, with file:line and why."
];

export default {
	CHECKLIST,
	HAND_BACK,
	get: () => ({ checklist: CHECKLIST, handBack: HAND_BACK, howTo: "Run validate_usage with `files` and `cwd` first: it checks the items that name a `validate` code. Then go through the rest by reading the code and the page." })
};
