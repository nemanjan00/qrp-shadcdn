// AI chat app: a full-height chat layout with conversation history, plus a
// usage-and-limits sheet. Swap the blocks' simulated replies for your model
// API (see ai-chat-01's `send`).
import { el, mount } from "@nemanjan00/qrp";
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, Toaster } from "@nemanjan00/qrp-shadcdn";
import { Gauge, Sparkles } from "lucide";
import { icons } from "@blocks/lib/lucide.js";
import Chat from "@blocks/ai-chat-02.js";
import Assistant from "@blocks/ai-chat-01.js";
import Limits from "@blocks/ai-usage-02.js";
import "./style.css";

const I = icons({ Gauge, Sparkles });

const App = () => el("div", { class: "flex min-h-svh flex-col bg-background text-foreground" },
	el("header", { class: "flex h-14 items-center justify-between gap-2 border-b px-4" },
		el("span", { class: "flex items-center gap-2 font-semibold" }, I.Sparkles({ class: "size-5" }), "Acme Assistant"),
		Sheet(
			SheetTrigger(Button({ variant: "outline", size: "sm" }, I.Gauge(), "Usage")),
			SheetContent({ side: "right", class: "w-full overflow-y-auto sm:max-w-lg" },
				SheetHeader(SheetTitle("Usage & limits"), SheetDescription("Spend per API key this month.")),
				el("div", { class: "[&>section]:px-4 [&>section]:py-0" }, Limits())))),
	el("main", { class: "flex flex-1 flex-col" }, Chat(), el("div", { class: "border-t" }, Assistant())),
	Toaster());

mount(document.getElementById("app"), App);
