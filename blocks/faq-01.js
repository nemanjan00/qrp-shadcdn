/**
 * @block faq-01
 * @title FAQ accordion with intro
 * @description Two-column FAQ: a short intro with a contact link beside an accordion of questions, one open at a time.
 * @categories faq, marketing, support
 */
import { el } from "@nemanjan00/qrp";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Button } from "@nemanjan00/qrp-shadcdn";

const QUESTIONS = [
	{ q: "Do I need React to use the blocks?", a: "No. Every block is plain JavaScript on qrp: functions that return real DOM nodes, so they work in any bundler or none." },
	{ q: "Can I change the styling?", a: "Yes. Blocks use Tailwind classes and the shadcn design tokens, so a theme swap or a class edit is all it takes." },
	{ q: "How do updates reach my copy?", a: "Blocks are copied into your project, like shadcn's. Re-run the add command to pull a newer version and review the diff." },
	{ q: "Is there a cost?", a: "The components and these blocks are MIT licensed. Use them in commercial work without asking." }
];

export default function Faq01() {
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 md:grid-cols-[1fr_2fr]" },
		el("div", { class: "flex flex-col gap-3" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "Questions, answered"),
			el("p", { class: "text-muted-foreground" }, "Can't find what you need? Our support engineers usually reply within a working day."),
			Button({ variant: "outline", class: "w-fit", as: "a", href: "#" }, "Contact support")),
		Accordion({ type: "single", collapsible: true, defaultValue: "item-0", class: "w-full" },
			QUESTIONS.map((item, index) => AccordionItem({ value: `item-${index}` },
				AccordionTrigger(item.q),
				AccordionContent({ class: "text-muted-foreground" }, item.a)))));
}
