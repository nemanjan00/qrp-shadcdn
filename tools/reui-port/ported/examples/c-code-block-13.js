// Ported from ReUI's c-code-block-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, ButtonGroup, Input, ScrollArea, ScrollBar } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CodeBlock, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle, useCodeBlockConfig } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const code = `export async function createInvite(workspaceId: string, email: string) {
  const workspace = await db.workspace.findUnique({ where: { id: workspaceId } })
  if (!workspace) throw new WorkspaceNotFoundError(workspaceId)

  const seats = await countBillableSeats(workspaceId)
  if (seats.used >= seats.total) {
    throw new SeatLimitError(workspaceId, seats.total)
  }

  const invite = await db.invite.create({
    data: { workspaceId, email, status: "pending" },
  })

  await mail.send({ to: email, template: "workspace-invite" })
  return invite
}`;

/**
 * The counter takes no `code` prop: `useCodeBlockConfig` hands it the block's
 * own source, so a control composed into the header cannot drift from what the
 * block actually renders.
 *
 * Counting is case SENSITIVE on purpose. `highlightedWords` marks exact
 * matches, so a case-insensitive count reports 11 where the block paints 10
 * and the header quietly contradicts the code under it.
 */
function MatchCount({
	query,
	source
}) {
	const matches = () => {
		const needle = query().trim();
		if (needle.length < 2) return null;
		return source().split(needle).length - 1;
	};
	return when(() => matches() !== null, () => Badge({
		variant: () => matches() ? "primary-light" : "secondary"
	}, () => matches(), " ", () => matches() === 1 ? "match" : "matches"));
}
export default function Pattern() {
	const s = state({
		query: "workspace"
	});

	/* `highlightedWords` is a spec, not a regex: a query under two characters
     would mark almost every line, so it stays empty until the search is worth
     rendering. */
	const words = () => s.query.trim().length < 2 ? undefined : [s.query.trim()];
	const block = state({
		code: ""
	});
	return CodeBlock({
		code: code,
		language: "typescript",
		showLineNumbers: true,
		highlightedWords: words,
		class: "w-full max-w-2xl"
	}, CodeBlockHeader({
		class: "gap-2"
	}, CodeBlockTitle("invites.ts"), useCodeBlockConfig(el("div", {
		class: "ml-auto flex items-center gap-2"
	}, MatchCount({
		query: () => s.query,
		source: () => block.code
	}), ButtonGroup(Input({
		type: "search",
		value: () => s.query,
		"aria-label": "Search in file",
		placeholder: "Search",
		oninput: event => s.query = event.target.value,
		class: "w-40 text-xs"
	}), Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Clear search",
		disabled: () => !s.query,
		onclick: () => s.query = ""
	}, lucideIcon("x", X, {})))), config => {
		block.code = config ? config.code : "";
	})), CodeBlockCopyButton({
		variant: "outline",
		size: "icon-xs",
		class: "bg-card hover:bg-muted"
	}), ScrollArea({
		class: "rounded-[inherit] **:data-[slot=scroll-area-viewport]:max-h-72"
	}, CodeBlockContent(), ScrollBar({
		orientation: "horizontal"
	})));
}
