// Ported from ReUI's c-code-block-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose } from "@nemanjan00/qrp";
import { Button, ScrollArea, ScrollBar } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CodeBlock, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLanguage, CodeBlockTitle } from "@nemanjan00/qrp-shadcdn/reui/code-block";
/*
 * The sample deliberately omits its import statements: the registry verifier
 * scans raw file text for import shapes and would read them as real package
 * dependencies of the example, which then fails `registry:verify`.
 */
const target = `export async function POST(request: Request) {
  const { messages } = await request.json()

  const result = streamText({
    model: openai("gpt-5"),
    system: "You are a concise assistant.",
    messages,
    temperature: 0.2,
    maxOutputTokens: 1024,
  })

  result.usage.then((usage) => {
    metrics.record("chat.tokens", usage.totalTokens)
  })

  return result.toUIMessageStreamResponse()
}`;
export default function Pattern() {
	const s = state({
		length: 0
	});
	effect(() => {
		const length = s.length;
		if (length >= target.length) return;
		const id = window.setTimeout(() => {
			s.length = length + 3;
		}, 24);
		onDispose(() => window.clearTimeout(id));
	});
	const done = () => s.length >= target.length;
	return el("div", {
		class: "flex w-full max-w-2xl flex-col gap-3"
	}, CodeBlock({
		code: () => target.slice(0, s.length),
		language: "typescript",
		showLineNumbers: true,
		streaming: () => !done()
	}, CodeBlockHeader(CodeBlockTitle("app/api/chat/route.ts"), CodeBlockLanguage(), el("div", {
		class: "ml-auto flex items-center gap-1.5"
	}, Badge({
		variant: () => done() ? "success-light" : "info-light"
	}, () => done() ? "Complete" : "Generating"), CodeBlockCopyButton())), ScrollArea({
		class: "rounded-[inherit] **:data-[slot=scroll-area-viewport]:max-h-60"
	}, CodeBlockContent(), ScrollBar({
		orientation: "horizontal"
	}))), Button({
		variant: "outline",
		size: "sm",
		class: "self-start",
		onclick: () => s.length = 0
	}, "Replay stream"));
}
