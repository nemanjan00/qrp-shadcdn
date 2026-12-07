// Ported from ReUI's c-marker-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Marker, MarkerContent, MarkerIcon } from "@nemanjan00/qrp-shadcdn";
import { Code, FileText, FlaskConical, GitBranch, ListChecks, Pencil, Search, Terminal } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// A step carries a finished icon element, not an icon name: every library prop
// has to stay a literal string for the registry installer to rewrite it, so
// nothing here can be looked up from the step.
const PHASES = [
// Phases nest their steps instead of every step naming its own phase. The
// separator row is the group boundary itself, so a flat list would need a
// lookbehind on every row to work out where one phase ends and the next
// one starts.
	{
		name: "Plan",
		steps: [{
			id: "scan",
			label: "Searched 214 files for rateLimit(",
			icon: lucideIcon("search", Search, {})
		}, {
			id: "read",
			label: "Read src/lib/rate-limit.ts",
			icon: lucideIcon("file-text", FileText, {})
		}, {
			id: "outline",
			label: "Drafted a 3 step plan",
			icon: lucideIcon("list-checks", ListChecks, {})
		}]
	}, {
		name: "Edit",
		steps: [{
			id: "window",
			label: "Widened the window to 60s",
			icon: lucideIcon("pencil", Pencil, {})
		}, {
			id: "route",
			label: "Wired the limiter into the send route",
			icon: lucideIcon("code", Code, {})
		}, {
			id: "commit",
			label: "Committed to fix/rate-limit-window",
			icon: lucideIcon("git-branch", GitBranch, {})
		}]
	}, {
		name: "Verify",
		// Verify is two steps where the others are three. A run log is whatever
		// the run actually did, and padding every phase to the same length turns
		// the example into a template no real run would produce.
		steps: [{
			id: "tests",
			label: "Ran pnpm test rate-limit",
			icon: lucideIcon("terminal", Terminal, {})
		}, {
			id: "probe",
			label: "Confirmed the 429 no longer fires",
			icon: lucideIcon("flask-conical", FlaskConical, {})
		}]
	}];

// Phases are flat siblings in one column rather than a container each, so the
// separator keeps the same rhythm as the steps and a phase cannot end up with
// its own inherited spacing.
//
// A labeled divider takes no role of its own. A separator role draws its name
// from aria-label and treats its contents as presentational, so the phase name
// you can see would be the one thing never announced. Left as plain content it
// reads in document order, right before the steps it introduces.
//
// The rules either side are pseudo elements on the row itself and the label is
// an ordinary flex child between them, so it needs no background plate and
// nothing should be layered over it.
export default function Pattern() {
	return Card({
		class: "mx-auto w-full max-w-md"
	}, CardHeader(CardTitle("Agent run"), CardDescription("auth-rate-limit, 1m 48s")), CardContent(el("div", {
		class: "flex flex-col gap-2"
	}, PHASES.map(phase => [Marker({
		variant: "separator"
	}, MarkerContent(phase.name)), phase.steps.map(step => Marker(MarkerIcon(step.icon), MarkerContent(step.label)))]))));
}
