/**
 * @block wizard-02
 * @title Import wizard
 * @description A data import flow: upload step with a drop zone, a column-mapping step with selects, and a progress step that finishes with a summary.
 * @categories wizard, data, form
 */
import { el, state, when, onDispose } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Progress, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { FileUp } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ FileUp });
const COLUMNS = ["Full name", "E-mail", "Company", "Signed up"];
const FIELDS = [["skip", "Don't import"], ["name", "Name"], ["email", "Email"], ["company", "Company"], ["created", "Created at"]];
const IMPORT_MS = 120;

export default function Wizard02() {
	const s = state({ step: 1, file: "", mapping: { "Full name": "name", "E-mail": "email", Company: "company", "Signed up": "created" }, progress: 0 });
	let timer = null;
	onDispose(() => clearInterval(timer));
	const run = () => {
		s.step = 3;
		timer = setInterval(() => {
			s.progress = Math.min(100, s.progress + 10);
			if (s.progress === 100) {
				clearInterval(timer);
			}
		}, IMPORT_MS);
	};
	const pick = (event) => {
		const file = event.target.files && event.target.files[0];
		s.file = file ? file.name : "contacts.csv";
	};
	const panels = {
		1: () => el("label", { class: "flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed p-10 text-center hover:bg-muted/50" },
			I.FileUp({ class: "size-8 text-muted-foreground" }),
			el("span", { class: "text-sm font-medium" }, () => s.file || "Choose a CSV file"),
			el("span", { class: "text-xs text-muted-foreground" }, "Up to 10 MB, first row as headers"),
			el("input", { type: "file", accept: ".csv", class: "sr-only", onchange: pick })),
		2: () => el("div", { class: "overflow-x-auto" }, Table(
			TableHeader(TableRow(TableHead("Column in file"), TableHead("Import as"))),
			TableBody(COLUMNS.map((column) => TableRow(TableCell({ class: "font-medium" }, column), TableCell(Select({ value: [s.mapping, column] },
				SelectTrigger({ size: "sm", class: "w-40", "aria-label": `Import ${column} as` }, SelectValue()),
				SelectContent(FIELDS.map(([value, label]) => SelectItem({ value }, label)))))))))),
		3: () => el("div", { class: "flex flex-col gap-3" },
			Progress({ value: () => s.progress, "aria-label": "Import progress" }),
			el("p", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (s.progress < 100 ? `Importing… ${s.progress}%` : "Imported 1,284 contacts, skipped 3 duplicates.")))
	};
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-xl" },
			CardHeader(CardTitle("Import contacts"), CardDescription(() => `Step ${s.step} of 3`)),
			CardContent(when(() => s.step, (step) => panels[step]())),
			CardFooter({ class: "justify-between" },
				Button({ variant: "outline", disabled: () => s.step !== 2, onclick: () => {
					s.step = 1;
				} }, "Back"),
				Button({ disabled: () => (s.step === 1 && !s.file) || s.step === 3, onclick: () => (s.step === 1 ? (s.step = 2) : run()) },
					() => (s.step === 2 ? "Start import" : "Next")))));
}
