/**
 * @block solution-users-02
 * @title Roles and permissions matrix
 * @description A permissions matrix: resources as rows, roles as columns, checkboxes per capability with locked owner permissions and a dirty-state save bar.
 * @categories solution-users, admin, settings
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";

const ROLES = ["Owner", "Admin", "Editor", "Viewer"];
const RESOURCES = ["Dashboards", "Data sources", "Billing", "Members"];
const DEFAULTS = {
	Dashboards: [true, true, true, true], "Data sources": [true, true, true, false], Billing: [true, true, false, false], Members: [true, true, false, false]
};
const copy = (matrix) => Object.fromEntries(Object.entries(matrix).map(([key, values]) => [key, values.slice()]));

export default function SolutionUsers02() {
	const s = state({ matrix: copy(DEFAULTS), saved: copy(DEFAULTS) });
	const dirty = () => RESOURCES.some((resource) => s.matrix[resource].some((value, index) => value !== s.saved[resource][index]));
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		Card(
			CardHeader(CardTitle("Roles"), CardDescription("Who can manage what. Owners always have full access.")),
			CardContent(el("div", { class: "overflow-x-auto" }, Table(
				TableHeader(TableRow(TableHead("Resource"), ROLES.map((role) => TableHead({ class: "text-center" }, role)))),
				TableBody(RESOURCES.map((resource) => TableRow(
					TableCell({ class: "font-medium" }, resource),
					ROLES.map((role, index) => TableCell({ class: "text-center" }, Checkbox({
						"aria-label": `${role} can manage ${resource}`,
						disabled: index === 0,
						checked: () => s.matrix[resource][index],
						onCheckedChange: (on) => {
							s.matrix = { ...s.matrix, [resource]: s.matrix[resource].map((value, position) => (position === index ? on === true : value)) };
						}
					})))))))),
			CardFooter({ class: "justify-between gap-2" },
				el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (dirty() ? "Unsaved changes" : "Up to date")),
				el("div", { class: "flex gap-2" },
					Button({ variant: "ghost", disabled: () => !dirty(), onclick: () => {
						s.matrix = copy(s.saved);
					} }, "Reset"),
					Button({ disabled: () => !dirty(), onclick: () => {
						s.saved = copy(s.matrix);
					} }, "Save"))))));
}
