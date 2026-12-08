// Type usage suite: `npm run typecheck` compiles this against index.d.ts in
// strict mode. Good calls must compile; `@ts-expect-error` lines must fail.
// Nothing here runs.

import {
	state, el, list, mount,
	cn, variants, setClassMerge, controllable,
	Button, buttonVariants, Badge, Card, CardHeader, CardTitle, CardContent, Alert, Input, Label,
	Separator, Progress, Avatar, AvatarImage, AvatarFallback, Table, TableBody, TableRow, TableCell,
	Dialog, DialogTrigger, DialogContent, DialogTitle, DialogFooter, DialogClose,
	AlertDialog, AlertDialogContent, AlertDialogAction, Sheet, SheetContent, Drawer, DrawerContent,
	Popover, PopoverTrigger, PopoverContent, Tooltip, TooltipTrigger, TooltipContent, HoverCard,
	Accordion, AccordionItem, AccordionTrigger, AccordionContent, Collapsible, Checkbox, Switch,
	RadioGroup, RadioGroupItem, Slider, Tabs, TabsList, TabsTrigger, TabsContent, Toggle, ToggleGroup,
	ToggleGroupItem, checkboxInput,
	DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem,
	DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSub, DropdownMenuSubTrigger,
	DropdownMenuSubContent, ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem,
	Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem,
	NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuLink, navigationMenuTriggerStyle,
	Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Command, CommandInput, CommandList,
	CommandItem, CommandDialog, Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem,
	NativeSelect, NativeSelectOption, selectInput,
	Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, Pagination, PaginationLink, PaginationFor,
	Empty, EmptyMedia, Item, ItemMedia, ButtonGroup, InputGroup, InputGroupAddon, InputGroupButton,
	Field, FieldLabel, FieldError, useForm, Form, FormField, FormItem, FormLabel, FormControl, FormMessage,
	registerShadcnInputs, registerTextInputs, Toaster, toast, notify, legacyToast, useToast, useIsMobile,
	Calendar, DatePicker, ChartContainer, BarChart, Bar, XAxis, CartesianGrid, ChartTooltip,
	ChartTooltipContent, Carousel, CarouselContent, CarouselItem, ResizablePanelGroup, ResizablePanel,
	ResizableHandle, ScrollArea, ScrollBar, InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS,
	CheckIcon, confirmDialog, promptDialog
} from "../index.js";
import type { ChartConfig, CarouselApi, FormController } from "../index.js";
import { registerInput } from "@nemanjan00/qrp/forms";

const s = state({ name: "", open: false, tab: "a", agree: false as boolean | "indeterminate", volume: [50], when: undefined as Date | undefined });

// --- helpers -----------------------------------------------------------------

const classes: string | (() => string) = cn("a", ["b", { c: true }], () => (s.open ? "d" : ""));
const pill = variants("rounded", { variants: { tone: { info: "x", warn: "y" } }, defaultVariants: { tone: "info" } });

pill({ tone: "warn" });
pill({ tone: () => "info" });
setClassMerge(null);

const flag = controllable<boolean>([s, "open"], false);

flag.set(!flag.get());

// --- basics ------------------------------------------------------------------

const button: HTMLButtonElement = Button({ variant: "outline", size: "sm", onclick: () => {} }, "Save");

Button("Plain");
Button({ variant: () => (s.open ? "default" : "ghost"), disabled: () => s.open }, CheckIcon(), "Reactive");
Button({ as: "a", href: "/x" }, "Link");
buttonVariants({ variant: "link" });
Badge({ variant: "secondary" }, "New");
Card(CardHeader(CardTitle("t")), CardContent(Input({ bind: [s, "name"], placeholder: "Name" })));
Alert({ variant: "destructive" }, "x");
Label({ for: "id" }, "Label");
Separator({ orientation: "vertical" });
Progress({ value: () => 40 });
Avatar({ size: "lg" }, AvatarImage({ src: "a.png" }), AvatarFallback("CN"));
Table(TableBody(list(() => [{ id: 1 }], (row) => row.id, (row) => TableRow(TableCell(String(row.id))))));

// @ts-expect-error — not a button variant
Button({ variant: "primary" }, "x");
// @ts-expect-error — not a button size
Button({ size: "huge" }, "x");

void button;
void classes;

// --- overlays ----------------------------------------------------------------

const dialog: DocumentFragment = Dialog({ open: [s, "open"], onOpenChange: (open) => { void open; } },
	DialogTrigger(Button("Open")),
	DialogContent({ showCloseButton: false }, DialogTitle("Title"), DialogFooter(DialogClose(Button("Close"))))
);

Dialog(DialogTrigger({ asChild: true }, Button("Open")), DialogContent(DialogClose({ asChild: true }, Button("Cancel"))));
AlertDialog(AlertDialogContent({ size: "sm" }, AlertDialogAction({ onclick: () => {} }, "OK")));
Sheet(SheetContent({ side: "left" }, "Menu"));
Drawer({ direction: "right" }, DrawerContent("Body"));
Popover(PopoverTrigger(Button("p")), PopoverContent({ side: "right", align: "start", sideOffset: 8 }, "x"));
Tooltip({ delayDuration: 200 }, TooltipTrigger(Button("t")), TooltipContent({ side: "top" }, "tip"));
HoverCard({ openDelay: 100 }, "x");

// @ts-expect-error — not a side
PopoverContent({ side: "middle" }, "x");

void dialog;

// --- inputs ------------------------------------------------------------------

Accordion({ type: "single", collapsible: true, defaultValue: "a" },
	AccordionItem({ value: "a" }, AccordionTrigger("Q"), AccordionContent("A")));
Accordion({ type: "multiple", defaultValue: ["a", "b"], onValueChange: (value) => value.join() });
Collapsible({ open: [s, "open"] }, "x");
Checkbox({ checked: [s, "agree"], onCheckedChange: (checked) => { void checked; } });
Checkbox({ defaultChecked: "indeterminate", name: "terms" });
Switch({ size: "sm", bind: [s, "open"] });
RadioGroup({ defaultValue: "a", orientation: "vertical" }, RadioGroupItem({ value: "a" }));
Slider({ value: [s, "volume"], min: 0, max: 100, step: 5, onValueCommit: (value) => value[0] });
Tabs({ value: [s, "tab"], activationMode: "manual" },
	TabsList({ variant: "line" }, TabsTrigger({ value: "a" }, "A")), TabsContent({ value: "a" }, "panel"));
Toggle({ pressed: () => s.open, variant: "outline" }, "B");
ToggleGroup({ type: "multiple", spacing: 1 }, ToggleGroupItem({ value: "b" }, "B"));
registerInput("checkbox", checkboxInput);

// @ts-expect-error — multiple accordions take an array
Accordion({ type: "multiple", defaultValue: "a" });
// @ts-expect-error — not a switch size
Switch({ size: "lg" });

// --- menus -------------------------------------------------------------------

DropdownMenu(
	DropdownMenuTrigger(Button("Open")),
	DropdownMenuContent({ align: "start" },
		DropdownMenuItem({ onSelect: (event) => event.preventDefault(), variant: "destructive" }, "Delete"),
		DropdownMenuCheckboxItem({ checked: [s, "open"] }, "Status bar"),
		DropdownMenuRadioGroup({ value: [s, "tab"] }, DropdownMenuRadioItem({ value: "a" }, "A")),
		DropdownMenuSub(DropdownMenuSubTrigger("More"), DropdownMenuSubContent("…"))
	)
);
ContextMenu(ContextMenuTrigger({ disabled: false }, "Right click"), ContextMenuContent(ContextMenuItem("Back")));
Menubar(MenubarMenu(MenubarTrigger("File"), MenubarContent(MenubarItem({ inset: true }, "New"))));
NavigationMenu({ viewport: false, delayDuration: 100 },
	NavigationMenuList(NavigationMenuItem(NavigationMenuLink({ href: "/docs", class: navigationMenuTriggerStyle() }, "Docs"))));

// --- selects -----------------------------------------------------------------

Select({ value: [s, "tab"], name: "tab", onValueChange: (value) => value.toUpperCase() },
	SelectTrigger({ size: "sm" }, SelectValue({ placeholder: "Pick" })),
	SelectContent({ position: "popper", side: "bottom" }, SelectItem({ value: "a" }, "A")));
Command({ shouldFilter: false, filter: (value, search) => (value.includes(search) ? 1 : 0) },
	CommandInput({ placeholder: "Search…" }),
	CommandList(CommandItem({ onSelect: (value) => value.length, keywords: ["k"] }, "Item")));
CommandDialog({ open: [s, "open"], title: "Palette" }, "…");
Combobox({ items: ["Next.js", "Astro"], value: [s, "name"] },
	ComboboxInput({ placeholder: "Framework", showClear: true }),
	ComboboxContent(ComboboxList((item) => ComboboxItem({ value: item }, String(item)))));
NativeSelect({ bind: [s, "tab"] }, NativeSelectOption({ value: "a" }, "A"));
registerInput("ui-select", selectInput);

// --- misc --------------------------------------------------------------------

Breadcrumb(BreadcrumbList(BreadcrumbItem(BreadcrumbLink({ href: "/" }, "Home"))));
Pagination(PaginationLink({ isActive: () => true, href: "#" }, "1"));
PaginationFor({
	page: { index: 0 }, pageCount: () => 3, pageWindow: () => [0, 1, 2], goto: () => {},
	prev: () => {}, next: () => {}, hasPrev: () => false, hasNext: () => true
});
Empty(EmptyMedia({ variant: "icon" }, "∅"));
Item({ variant: "outline", size: "sm" }, ItemMedia({ variant: "image" }, "img"));
ButtonGroup({ orientation: "vertical" }, Button("a"), Button("b"));
InputGroup(InputGroupAddon({ align: "inline-end" }, InputGroupButton({ size: "icon-xs" }, "x")));
Field({ orientation: "horizontal" }, FieldLabel({ for: "x" }, "X"), FieldError({ errors: () => ["bad", { message: "worse" }] }));

const form: FormController<{ username: string; age: number }> = useForm({
	values: { username: "", age: 0 },
	schema: { username: { required: true, min: 2 } },
	validate: (values) => (values.age < 0 ? { age: "Too young" } : null)
});

Form({ form, onSubmit: (values) => values },
	FormField({ form, name: "username", render: (field, api) => FormItem(
		FormLabel("Username"), FormControl(Input({ ...field })), FormMessage(), String(api.error() || "")
	) }));
form.reset({ username: "x" });
registerTextInputs();
registerShadcnInputs();

mount(document.body, () => Toaster({ position: "top-center", richColors: true }));

const id: string | number = toast("Saved", { description: "now", action: { label: "Undo", onClick: () => {} } });

toast.success("ok");
toast.success("left", { position: "top-left", classNames: { icon: "text-green-500", success: "ring-2" } });
toast.promise(Promise.resolve(1), { loading: "…", success: (n) => `got ${n}`, error: "no" });
toast.dismiss(id);
notify.info("from qrp");
legacyToast({ title: "Hi", variant: "destructive" }).dismiss();
useToast().toast({ description: "x" });

const mobile = useIsMobile();

el("div", {}, () => (mobile() ? "phone" : "desktop"));

// @ts-expect-error — not a toaster position
Toaster({ position: "middle" });

// --- data --------------------------------------------------------------------

Calendar({ mode: "single", selected: [s, "when"], disabled: [{ before: new Date() }, { dayOfWeek: [0, 6] }] });
Calendar({ mode: "range", numberOfMonths: 2, onSelect: (range) => range?.from, captionLayout: "dropdown" });
Calendar({ mode: "multiple", selected: () => [new Date()] });
DatePicker({ value: [s, "when"], placeholder: "Pick a date" });
DatePicker({ mode: "range", onValueChange: (range) => range?.to });

const config: ChartConfig = {
	desktop: { label: "Desktop", color: "var(--chart-1)" },
	mobile: { label: "Mobile", theme: { light: "#2563eb", dark: "#60a5fa" } }
};

ChartContainer({ config, class: "min-h-[200px]" },
	BarChart({ data: () => [{ month: "Jan", desktop: 1 }], accessibilityLayer: true },
		CartesianGrid({ vertical: false }),
		XAxis({ dataKey: "month", tickFormatter: (value) => String(value).slice(0, 3) }),
		ChartTooltip({ content: ChartTooltipContent({ indicator: "dashed" }) }),
		Bar({ dataKey: "desktop", radius: 4 })));

Carousel({ opts: { loop: true }, setApi: (api: CarouselApi) => api.scrollNext() }, CarouselContent(CarouselItem("1")));
ResizablePanelGroup({ direction: "horizontal", onLayout: (sizes) => sizes.length },
	ResizablePanel({ defaultSize: 50 }, "a"), ResizableHandle({ withHandle: true }), ResizablePanel("b"));
ScrollArea({ type: "always" }, "long", ScrollBar({ orientation: "horizontal" }));
InputOTP({ maxLength: 6, pattern: REGEXP_ONLY_DIGITS, onComplete: (code) => code.length },
	InputOTPGroup(InputOTPSlot({ index: 0 })));

// @ts-expect-error — InputOTP needs maxLength
InputOTP({ pattern: REGEXP_ONLY_DIGITS });
// @ts-expect-error — not a calendar mode
Calendar({ mode: "week" });

// --- layout: Sidebar & DataTable ---------------------------------------------

import {
	SidebarProvider as SP, Sidebar as SB, SidebarContent as SC, SidebarMenu as SM, SidebarMenuItem as SMI,
	SidebarMenuButton as SMB, SidebarTrigger as ST, SidebarInset as SI, useSidebar as useSB,
	DataTable as DT, useDataTable as useDT, DataTableView as DTV, DataTablePagination as DTP,
	DataTableViewOptions as DTO, DataTableColumnHeader as DTH, ArrowUpDownIcon as AUD
} from "../index.js";

SP({ defaultOpen: false, persist: false, onOpenChange: (open) => open },
	SB({ collapsible: "icon", variant: "inset" }, SC(SM(SMI(SMB({ isActive: () => true, tooltip: "Home", size: "lg" }, "Home"))))),
	SI(ST()));
const sidebarState: "expanded" | "collapsed" = useSB().state;
// @ts-expect-error — not a collapsible mode
SB({ collapsible: "drawer" });

interface Payment { id: string; email: string; amount: number }
const payments: Payment[] = [{ id: "a", email: "a@example.com", amount: 1 }];
const table = DT<Payment>({
	data: () => payments,
	selectable: true,
	filterColumns: ["email"],
	onSelectionChange: (rows) => rows.map((row) => row.amount),
	columns: [{ key: "email", title: "Email", sortable: true }, { key: "amount", formatter: (value) => `$${value}`, hideable: false }]
});
const selected: Payment[] = table.dataTable.grid.selectedItems();
const dt = useDT({ data: payments, columns: [{ key: "email" }] });
DTV({ table: dt }); DTP({ table: dt, pageSizes: [5, 10] }); DTO({ table: dt });
DTH({ table: dt, column: dt.columns[0], title: "Email" });
AUD({ class: "size-4" });
// @ts-expect-error — data is required
useDT({ columns: [] });
void sidebarState; void selected;

// Promise dialogs
const confirmed: Promise<boolean> = confirmDialog({ title: "Delete?", destructive: true });
const prompted: Promise<{ name: string } | null> = promptDialog<{ name: string }>({
	fields: { name: { label: "Name" } },
	values: { name: "main" },
	onSubmit: (v) => Promise.resolve(v)
});
const saved: Promise<{ name: string } | { id: number } | null> = promptDialog<{ name: string }, { id: number }>({
	fields: { name: {} },
	onSubmit: () => ({ id: 1 })
});
// @ts-expect-error — fields is required
promptDialog({ title: "x" });
void confirmed; void prompted; void saved;

// reui FileType
import { FileType, getFileType, getFileTypeCategory, type FileTypeCategory } from "../reui/index.js";
const fileCategory: FileTypeCategory = getFileTypeCategory(getFileType("a.pdf"));
FileType({ type: () => getFileType("a.pdf"), variant: "solid", size: "sm", label: "V3", labelClassName: "rounded-full" });
// @ts-expect-error — unknown variant
FileType({ type: "pdf", variant: "neon" });
void fileCategory;

// reui Alert / Badge / Frame
import { Alert as RAlert, AlertTitle as RAT, AlertDescription as RAD, AlertAction as RAA, Badge as RBadge, badgeVariants as rBadgeVariants, Frame, FramePanel, FrameHeader, FrameTitle, FrameDescription, FrameFooter } from "../reui/index.js";
RAlert({ variant: "invert" }, RAT("Title"), RAD("Text"), RAA("x"));
RBadge({ variant: "success-light", size: "xl", radius: "full" }, "Ok");
RBadge({ as: "a", href: "#", variant: "outline" }, "Link");
const rBadgeClass: string | (() => string) = rBadgeVariants({ variant: "focus-outline" });
Frame({ variant: "inverse", spacing: "sm", stacked: true, dense: false }, FrameHeader(FrameTitle("T"), FrameDescription("D")), FramePanel({ fit: true }, "body"), FrameFooter("f"));
// @ts-expect-error — unknown variant
RAlert({ variant: "neon" });
// @ts-expect-error — unknown badge size
RBadge({ size: "xxl" });
void rBadgeClass;

// reui CodeBlock
import { CodeBlock, CodeBlockHeader as CBH, CodeBlockTitle as CBT, CodeBlockCopyButton as CBCopy, CodeBlockContent as CBContent, CodeBlockLineActions as CBActions, useCodeBlockConfig, parseUnifiedDiff, type CodeBlockLine } from "../reui/index.js";
const cbLines: CodeBlockLine[] = parseUnifiedDiff("").flatMap((file) => file.lines);
CodeBlock({ code: () => "x", language: "ts", showLineNumbers: true, highlightedLines: "1-2", diff: { added: [1] }, selectable: true, selectedLines: () => [1], onSelectedLinesChange: (lines: number[]) => void lines },
	CBH(CBT("x.ts"), CBCopy({ position: "inline", size: "icon-sm" })), CBContent(), CBActions({ side: "gutter" }, ({ line, selection }) => `${line}:${selection.selectedLines.length}`));
CodeBlock({ lines: cbLines, variant: "ghost", folded: [1], foldable: true });
useCodeBlockConfig(document.createElement("div"), (config) => void (config && config.expanded));
// @ts-expect-error — unknown variant
CodeBlock({ code: "x", variant: "neon" });

// reui ColorPicker
import { ColorPicker as CPicker, ColorPickerPanel as CPPanel, ColorPickerTrigger as CPTrigger, ColorPickerContent as CPContent, ColorPickerSlider as CPSlider, ColorPickerFields as CPFields, ColorPickerSwatches as CPSwatches, ColorPickerSwatch as CPSwatch, useColorPicker, parseColor, formatColor, getForegroundColor, type ColorPickerColor } from "../reui/index.js";
const cpState = state({ color: "#6366f1" as string | null });
CPicker({ value: [cpState, "color"], alpha: true, format: "oklch", swatches: ["#ef4444"], onValueCommit: (value: string | null) => void value }, CPPanel());
CPicker({ defaultValue: "#0ea5e9", disabled: () => false }, CPTrigger({ variant: "ghost", size: "icon-sm" }, CPSwatch({ shape: "circle" })), CPContent({ align: "end" }, CPSlider({ channel: "hue", orientation: "vertical" }), CPFields({ formats: ["hex", "rgb"] }), CPSwatches({ colors: [{ value: "#fff", label: "White" }] })));
const cpParsed: ColorPickerColor | null = parseColor("tomato");
const cpApi = useColorPicker();
cpApi.bind(document.createElement("div"));
void (cpParsed && formatColor(cpParsed, "hsl") && getForegroundColor(cpParsed) && cpApi.color);
// @ts-expect-error — unknown channel
CPSlider({ channel: "cyan" });
// @ts-expect-error — unknown format
CPicker({ format: "cmyk" });

// reui IconStack / IconTile / Timeline / Scrollspy
import { IconStack, IconTile, iconTileVariants, Timeline as RTimeline, TimelineItem as RTItem, TimelineHeader as RTHeader, TimelineTitle as RTTitle, TimelineDate as RTDate, TimelineContent as RTContent, TimelineIndicator as RTIndicator, TimelineSeparator as RTSeparator, Scrollspy } from "../reui/index.js";
IconStack({ class: "text-primary h-24 w-22", "aria-hidden": "true" }, "x");
IconTile({ variant: "soft", size: "xl", radius: "full", as: "a" }, "x");
void iconTileVariants({ variant: "frame", size: () => "sm" as const });
// @ts-expect-error — unknown variant
IconTile({ variant: "glass" });
const tlState = state({ step: 2 });
RTimeline({ value: [tlState, "step"], orientation: "horizontal", onValueChange: (step: number) => void step },
	RTItem({ step: 1 }, RTHeader(RTDate("Jan"), RTTitle("Init")), RTIndicator(), RTSeparator(), RTContent("Body")));
RTimeline({ defaultValue: 3 });
// @ts-expect-error — step is required
RTItem({ class: "x" }, "x");
const spyTarget = document.createElement("div");
Scrollspy({ target: () => spyTarget, offset: 50, smooth: false, history: false, onUpdate: (id: string) => void id }, "nav");
Scrollspy({ target: () => document, dataAttribute: "spy" });
// No React-style ref: pass the element or a thunk.
const spyNoRef: "targetRef" extends keyof import("../reui/scrollspy.js").ScrollspyProps ? never : true = true;
void spyNoRef;

// reui Autocomplete / DateSelector
import { Autocomplete as RAutocomplete, AutocompleteInput as RACInput, AutocompleteContent as RACContent, AutocompleteEmpty as RACEmpty, AutocompleteList as RACList, AutocompleteItem as RACItem, AutocompleteGroup as RACGroup, AutocompleteGroupLabel as RACGroupLabel, AutocompleteCollection as RACCollection, autocompleteInputVariants, DateSelector, createDateSelector, formatDateValue, DEFAULT_DATE_SELECTOR_I18N, type DateSelectorValue } from "../reui/index.js";
const acState = state({ text: "" });
RAutocomplete({ items: ["a", "b"], value: [acState, "text"], autoHighlight: true, onValueChange: (text: string) => void text },
	RACInput({ placeholder: "Search", size: "sm", showTrigger: true, showClear: true }),
	RACContent({ align: "start", sideOffset: 4 }, RACEmpty("None"), RACList((item: string) => RACItem({ value: item }, item))));
RAutocomplete({ items: [{ group: "g", items: [] }], filter: null }, RACInput(), RACContent(RACList((group: { group: string; items: string[] }) => RACGroup({ items: group.items }, RACGroupLabel(group.group), RACCollection((item: string) => RACItem(item))))));
void autocompleteInputVariants({ size: "lg" });
// @ts-expect-error — unknown size
RACInput({ size: "xl" });
const dsState = state({ value: undefined as DateSelectorValue | undefined });
DateSelector({ value: () => dsState.value, onValueChange: (value: DateSelectorValue) => { dsState.value = value; }, label: "Due", inputHint: "2025", weekStartsOn: 1, i18n: { today: "Hoy" } });
void formatDateValue({ period: "year", operator: "is", year: 2025 }, DEFAULT_DATE_SELECTOR_I18N, "MM/dd/yyyy");
void createDateSelector({ presetMode: "before" }).currentValue().period;
// @ts-expect-error — unknown period
DateSelector({ defaultPeriodType: "week" });

// reui NumberField / PhoneInput
import { NumberField, NumberFieldGroup, NumberFieldInput, NumberFieldIncrement, NumberFieldDecrement, NumberFieldScrubArea, parseNumber, PhoneInput, PHONE_INPUT_COUNTRY_LABELS } from "../reui/index.js";
const nfState = state({ amount: 5 as number | null });
const nfFragment: DocumentFragment = NumberField({ value: [nfState, "amount"], min: 0, max: 100, size: "sm", onValueChange: (value: number | null) => void value },
	NumberFieldScrubArea({ label: "Amount" }),
	NumberFieldGroup(NumberFieldDecrement(), NumberFieldInput({ class: "text-left" }), NumberFieldIncrement()));
void nfFragment;
void parseNumber("1,234.5", "en-US");
// @ts-expect-error — unknown size
NumberFieldGroup({ size: "xl" });
const piState = state({ phone: "+12125551234" });
PhoneInput({ value: [piState, "phone"], defaultCountry: "US", variant: "lg", placeholder: "Phone", onValueChange: (value: string) => void value });
PhoneInput({ defaultValue: "+31612345678", onValueChange: (value: string) => void value });
void PHONE_INPUT_COUNTRY_LABELS.US;
// @ts-expect-error — unknown variant
PhoneInput({ variant: "xl" });

// Attachment, Bubble (shadcn components ported via tools/reui-port)
import { Attachment, AttachmentMedia, AttachmentContent, AttachmentTitle, AttachmentAction, AttachmentTrigger, AttachmentGroup, attachmentVariants, Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "../index.js";
const atState = state({ phase: "uploading" as "uploading" | "done" });
AttachmentGroup({ role: "group" }, Attachment({ state: () => atState.phase, size: "xs", orientation: "vertical" }, AttachmentMedia({ variant: "image" }), AttachmentContent(AttachmentTitle("a.pdf"))));
const atAction: HTMLButtonElement = AttachmentAction({ size: "icon-sm", variant: "secondary", "aria-label": "Remove" });
const atTrigger: HTMLButtonElement = AttachmentTrigger({ "aria-label": "Open" });
void atAction; void atTrigger; void attachmentVariants({ size: "sm" });
// @ts-expect-error — unknown upload state
Attachment({ state: "queued" });
BubbleGroup(Bubble({ variant: "tinted", align: "end" }, BubbleContent({ as: "button" }, "Retry"), BubbleReactions({ side: "top", align: "start" }, "👍")));
// @ts-expect-error — unknown bubble variant
Bubble({ variant: "loud" });

// reui EmojiPicker
import { EmojiPicker as EPicker, EmojiPickerTrigger as EPTrigger, EmojiPickerContent as EPContent, EmojiPickerPanel as EPPanel, EmojiPickerSkinTone as EPSkinTone, withEmojiPicker, searchEmojis, getEmojiValue, findEmoji, type EmojiPickerSelection, type EmojiPickerData } from "../reui/index.js";
const epState = state({ emoji: null as string | null, tone: 0 as 0 | 1 | 2 | 3 | 4 | 5 });
const epData: EmojiPickerData = { locale: "en", emojis: [], categories: {} };
const epFragment: DocumentFragment = EPicker({ data: epData, value: [epState, "emoji"], skinTone: [epState, "tone"], columns: "auto", recentStorageKey: null, onEmojiSelect: (selection: EmojiPickerSelection) => void selection.value }, EPTrigger({ variant: "outline", size: "icon" }), EPContent({ side: "top", align: "start" }));
void epFragment;
EPicker({ multiple: true, defaultValue: [] }, EPPanel(), EPSkinTone(), withEmojiPicker((api) => api.query));
void getEmojiValue(epData.emojis[0], 3); void findEmoji(searchEmojis(epData.emojis, "rocket", { limit: 5 }), "🚀");
// @ts-expect-error — unknown picker size
EPicker({ size: "xl" });

// reui Tree / Sortable / Kanban
import { Tree as RTree, TreeItem as RTreeItem, TreeItemLabel as RTreeLabel, createTree, syncDataLoaderFeature, hotkeysCoreFeature, Sortable, SortableItem, SortableItemHandle, SortableOverlay, Kanban, KanbanBoard, KanbanColumn, KanbanColumnHandle, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "../reui/index.js";
const rTree = createTree<{ name: string; children?: string[] }>({ rootItemId: "root", getItemName: (item) => item.getItemData().name, isItemFolder: (item) => Boolean(item.getItemData().children), dataLoader: { getItem: () => ({ name: "x" }), getChildren: () => [] }, features: [syncDataLoaderFeature, hotkeysCoreFeature] });
RTree({ tree: rTree, indent: 16, toggleIconType: "plus-minus" }, ...rTree.getItems().map((item) => RTreeItem({ item }, RTreeLabel())));
const sortState = state({ items: [{ id: "a" }] });
const sortFragment: DocumentFragment = Sortable({ value: [sortState, "items"], getItemValue: (item: { id: string }) => item.id, strategy: "vertical", onValueCommit: (next, meta) => void meta.overIndex }, SortableItem({ value: "a" }, SortableItemHandle({ cursor: false })), SortableOverlay(({ value }) => value));
void sortFragment;
const kanbanState = state({ columns: { todo: [{ id: "a" }] } as Record<string, { id: string }[]> });
Kanban({ value: [kanbanState, "columns"], getItemValue: (item: { id: string }) => item.id, restoreOnCancel: true, onValueCommit: (next, meta) => void meta.kind }, KanbanBoard(KanbanColumn({ value: "todo" }, KanbanColumnHandle(), KanbanColumnContent({ value: "todo" }, KanbanItem({ value: "a" }, KanbanItemHandle())))), KanbanOverlay(({ variant }) => variant));
// @ts-expect-error — unknown sortable strategy
Sortable({ value: [], getItemValue: (item: string) => item, strategy: "diagonal" });

// reui SignaturePad / TimePicker
import { SignaturePad, SignaturePadArea, SignaturePadControls, SignaturePadUndo, SignaturePadClear, SignaturePadSave, SignaturePadPreview, signaturePadToSVG, type SignaturePadStroke, type SignaturePadApi, TimePicker as RTimePicker, TimePickerPanel as RTPPanel, TimePickerColumns as RTPColumns, TimePickerFooter as RTPFooter, TimePickerNow as RTPNow, parseTimeValue, formatTimeValue } from "../reui/index.js";
const spState = state({ strokes: [] as SignaturePadStroke[] });
const spApi: { pad: SignaturePadApi | null } = { pad: null };
SignaturePad({ value: [spState, "strokes"], setApi: (api) => { spApi.pad = api; }, pointerTypes: ["pen"], format: "json" }, SignaturePadArea({ variant: "muted" }, SignaturePadControls({ position: "top-end" }, SignaturePadUndo(), SignaturePadClear(), SignaturePadSave({ format: "svg", onSave: (value: string) => void value }))));
void SignaturePadPreview({ strokes: () => spState.strokes }); void signaturePadToSVG(spState.strokes, { padding: 4 });
SignaturePad({ setApi: (api: SignaturePadApi) => api.clear() });
// @ts-expect-error — unknown area variant
SignaturePadArea({ variant: "loud" });
const tpState = state({ time: "09:00" as string | null });
RTimePicker({ value: [tpState, "time"], hourCycle: 12, granularity: "second", minuteStep: 15 }, RTPPanel(RTPColumns(), RTPFooter(RTPNow())));
void formatTimeValue(parseTimeValue("09:30") || { hour: 0, minute: 0, second: 0 }, "minute");
// @ts-expect-error — hour cycles are 12 or 24
RTimePicker({ hourCycle: 13 });

// Marker / Message / MessageScroller
import { Marker, MarkerIcon, MarkerContent, markerVariants, Message, MessageGroup, MessageAvatar, MessageContent, MessageHeader, MessageFooter, MessageScrollerProvider, MessageScroller, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem, MessageScrollerButton, useMessageScroller, useMessageScrollerScrollable, useMessageScrollerVisibility } from "../index.js";
Marker({ variant: "separator", as: "a", href: "#" }, MarkerIcon(), MarkerContent("Planning")); void markerVariants({ variant: "border" });
// @ts-expect-error — unknown marker variant
Marker({ variant: "dotted" });
MessageGroup(Message({ align: () => "end" as const }, MessageAvatar(), MessageContent(MessageHeader("Jonas"), MessageFooter("Read"))));
const msFragment: DocumentFragment = MessageScrollerProvider({ autoScroll: true, defaultScrollPosition: "last-anchor", scrollMargin: 12 }, MessageScroller(MessageScrollerViewport({ preserveScrollOnPrepend: false }, MessageScrollerContent(MessageScrollerItem({ messageId: "m1", scrollAnchor: true }))), MessageScrollerButton({ direction: "start", variant: "outline" })));
void msFragment; void useMessageScroller().scrollToMessage("m1", { align: "start", behavior: "smooth" });
void useMessageScrollerScrollable().end; void useMessageScrollerVisibility().currentAnchorId;
// @ts-expect-error — unknown default position
MessageScrollerProvider({ defaultScrollPosition: "middle" });

// Questionnaire / Trace
import { Questionnaire, QuestionnaireItem, QuestionnaireChoices, QuestionnaireChoice, QuestionnaireProgress, QuestionnaireActions, QuestionnaireNext, QuestionnaireSubmit, Trace, TraceLine, TraceTitle, TraceCollapsible, TraceCollapsibleTrigger, TraceCollapsibleContent } from "../index.js";
const qState = state({ item: "usage", open: false });
Questionnaire({ item: [qState, "item"], items: [{ name: "usage", required: true }], shortcuts: "letters", onSubmit: (event) => event.preventDefault() },
	QuestionnaireProgress({ render: (props, progress) => el("div", props, `${progress.current}/${progress.total}`) }),
	QuestionnaireItem({ name: "usage", required: true, onStatusChange: (status) => void status }, QuestionnaireChoices(QuestionnaireChoice({ value: "product" }, "Product"))),
	QuestionnaireActions(QuestionnaireNext({ variant: "outline" }), QuestionnaireSubmit("Finish")));
// @ts-expect-error — shortcuts are letters or numbers
Questionnaire({ shortcuts: "symbols" });
Trace(TraceLine({ status: () => "running" as const }, TraceTitle("Thinking")), TraceCollapsible({ open: [qState, "open"] }, TraceCollapsibleTrigger(TraceLine(TraceTitle("Edited"))), TraceCollapsibleContent("diff")));
// @ts-expect-error — unknown line status
TraceLine({ status: "done" });

// ReUI Stepper
import { Stepper as RStepper, StepperNav as RSNav, StepperItem as RSItem, StepperTrigger as RSTrigger, StepperIndicator as RSIndicator, StepperContent as RSContent, useStepItem } from "../reui/index.js";
const stepState = state({ step: 2 });
RStepper({ value: [stepState, "step"], onValueChange: (step) => void step, orientation: "vertical", indicators: { completed: [el("svg"), el("span", {}, "Completed")], loading: () => el("span") } },
	RSNav(RSItem({ step: 1, loading: true }, RSTrigger({ id: "tab-1", "aria-controls": "panel", tabIndex: () => undefined }, RSIndicator("1")))),
	RSContent({ value: 1, forceMount: true }, "One"));
void useStepItem(document.body)?.state();
// @ts-expect-error — orientation is horizontal or vertical
RStepper({ orientation: "diagonal" });

// reui Gantt
import { Gantt, GanttNav, GanttView, GanttToolbar, GanttScaleSwitcher, ganttLib, getGanttDateRange, type GanttApi, type GanttEvent, type GanttResource } from "../reui/index.js";
const ganttApi: { gantt: GanttApi | null } = { gantt: null };
const ganttEvents: GanttEvent[] = [{ id: "a", title: "Build", start: new Date(), end: new Date(), allDay: true, resourceId: "build", progress: 40 }];
const ganttResources: GanttResource[] = [{ id: "team", title: "Team", children: [{ id: "build", title: "Build" }] }];
Gantt({ defaultEvents: ganttEvents, resources: () => ganttResources, defaultScale: "month", setApi: (api) => { ganttApi.gantt = api; }, treePanel: { width: 240 },
	offDays: true, onEventUpdate: ({ start, end }) => ({ start, end }), columns: [{ id: "owner", render: ({ isGroup }) => (isGroup ? null : "Ada") }] },
GanttNav(), GanttToolbar(GanttScaleSwitcher({ scales: ["week", "month"] })), GanttView());
ganttLib.resolveOffDay(new Date(), "UTC", true);
getGanttDateRange("week", new Date(), { timeZone: "UTC", weekStartsOn: 1 }).activeRange.start.getTime();
// @ts-expect-error — unknown scale
Gantt({ defaultScale: "decade" });
// No React-style apiRef: use setApi.
type DeclaredKeys<T> = keyof { [K in keyof T as string extends K ? never : K]: T[K] };
const ganttNoApiRef: "apiRef" extends DeclaredKeys<import("../reui/gantt.js").GanttProps> ? never : true = true;
void ganttNoApiRef;

// reui EventCalendar
import { EventCalendar, EventCalendarNav, EventCalendarContent, EventCalendarToolbar, createEventCalendar, parseRRuleString, type EventCalendarApi, type CalendarEvent, type EventCalendarSlotDraft } from "../reui/index.js";
const ecApi: { calendar: EventCalendarApi | null } = { calendar: null };
const ecEvents: CalendarEvent<{ room: string }>[] = [{ id: "a", title: "Sync", start: new Date(), end: new Date(), resourceId: "r1", data: { room: "A" } }];
EventCalendar({ defaultEvents: ecEvents, defaultView: "week", setApi: (api) => { ecApi.calendar = api; }, interval: 30, timeZone: () => "UTC",
	resources: [{ id: "r1", title: "Room 1" }], canSelectSlot: (slot: EventCalendarSlotDraft) => slot.end > slot.start,
	renderEvent: ({ occurrence }) => occurrence.event.title, onEventClick: (occurrence, e) => e.preventDefault() },
EventCalendarNav({ showViewSwitcher: false }), EventCalendarToolbar("tools"), EventCalendarContent());
createEventCalendar({ defaultEvents: ecEvents }).api.findOverlapping({ start: new Date(), end: new Date() }).length;
const ecCalendar = createEventCalendar({ defaultEvents: ecEvents, defaultView: "month" });
EventCalendar({ calendar: ecCalendar, setApi: (api: EventCalendarApi) => api.setView("week") }, EventCalendarContent());
parseRRuleString("FREQ=WEEKLY;BYDAY=MO").freq;
// @ts-expect-error — unknown view
EventCalendar({ defaultView: "year" });

// reui Filters
import { Filters, createFilterQuery as cFQ, createFilterRule as cFR, createFilterGroup as cFG, updateFilterRule as uFR, countFilterRules as cntFR, type FilterField, type FilterQuery } from "../reui/index.js";
const fFields: FilterField[] = [{ id: "title", label: "Title", type: "text" }, { id: "repo", label: "Repo", fields: [{ id: "stars", label: "Stars", type: "number", validate: ({ value }) => (Number(value) < 0 ? "positive" : null) }] }];
const fState = state({ query: cFQ([cFR({ id: "a", path: ["title"], operator: "contains", value: "x" }), cFG({ id: "g", combinator: "or" })]) as FilterQuery });
Filters({ fields: fFields, query: () => fState.query, onQueryChange: (next, details) => { fState.query = next; details.reason; }, showClear: true });
Filters({ variant: "advanced", advancedMode: "inline", reorderable: true, fields: fFields, defaultQuery: uFR(fState.query, "a", { value: "y" }) });
cntFR(fState.query).toFixed();
// @ts-expect-error — unknown variant
Filters({ fields: fFields, variant: "grid" });

// data-grid drag-and-drop tables
import { DataGridTableDnd as DGDnd, DataGridTableDndRows as DGDndRows, DataGridTableDndRowHandle as DGDndHandle, restrictToVerticalAxis as dgVertical } from "../reui/index.js";
DGDnd({ handleDragEnd: (event) => event.over?.id });
DGDndRows({ handleDragEnd: (event) => event.active.id, dataIds: () => ["1", "2"], modifiers: [dgVertical, ({ transform }) => transform], dropIndicator: false });
DGDndHandle({ disabled: true, disabledLabel: "Sorted" });
// @ts-expect-error — dataIds is required
DGDndRows({ handleDragEnd: () => {} });

// reui Cascader
import { Cascader as Csc, CascaderTrigger as CscTrigger, CascaderValue as CscValue, CascaderContent as CscContent, CascaderPanel as CscPanel, CascaderInput as CscInput, CascaderList as CscList, CascaderItems as CscItems, CascaderFooter as CscFooter, CascaderAction as CscAction, withCascader, useCascaderSelection, buildCascaderIndex, getCascaderPath, type CascaderNode } from "../reui/index.js";
const cscItems: CascaderNode<{ hint: string }>[] = [{ value: "a", label: "A", children: [{ value: "a1", label: "A1", data: { hint: "x" } }] }];
const cscState = state({ value: [] as string[] });
Csc({ items: cscItems, multiple: true, max: 2, value: () => cscState.value, onValueChange: (next) => { cscState.value = next; } },
	CscTrigger({ "aria-label": "Pick" }, CscValue({ placeholder: "Pick", display: "leaf" })),
	CscContent(CscPanel(CscInput({ placeholder: "Search" }), CscList({ maxHeight: 240 }, CscItems()),
		CscFooter(withCascader((cascader) => CscAction({ disabled: () => useCascaderSelection(cascader).isEmpty, onSelect: useCascaderSelection(cascader).clear }, "Clear"))))));
getCascaderPath(buildCascaderIndex(cscItems), "a1").map((node) => node.label);
// @ts-expect-error — items is required
Csc({ multiple: true });
TooltipTrigger({ asChild: false }, "i"); ResizablePanelGroup({ onLayoutChange: (layout) => layout.a }, ResizablePanel({ defaultSize: "25%", minSize: "120px" }, "a"));
import { PieChart as PolarPie, Pie as PolarPieSeries, Cell as PolarCell, ChartLabel as PolarLabel, Sector as PolarSector, CollapsibleTrigger as CTrigger } from "../index.js"; ChartContainer({ config }, PolarPie(PolarPieSeries({ data: [{ n: "a", v: 1 }], dataKey: "v", nameKey: "n", activeShape: (sector) => PolarSector({ ...sector, outerRadius: sector.outerRadius + 10 }) }, PolarCell({ fill: "red" }), PolarLabel({ content: ({ viewBox }) => String(viewBox.cx) })))); CTrigger({ asChild: true }, "x");
DateSelector({ value: [dsState, "value"], defaultValue: { period: "year", operator: "is", year: 2020 }, onValueChange: (value: DateSelectorValue) => void value.period });
import { createFileUpload, formatBytes as fuFormatBytes } from "../index.js"; const fu = createFileUpload({ multiple: true, maxFiles: 3, accept: "image/*", onFilesChange: (files) => files.map((item) => item.id) }); fu.input({ class: "sr-only" }); fu.state.files.length; fuFormatBytes(1024);
import { DataGridCellSelection as DGCS, type DataGridCellSelectionApi } from "../reui/index.js"; DGCS({ setApi: (api: DataGridCellSelectionApi | null) => api && api.focusCell("1", "name", { edit: true }) });
Gantt({ scale: [{ scale: "week" }, "scale"], collapsedGroups: () => ["team"], selectedRows: [{ rows: [] }, "rows"], setApi: (api: GanttApi) => api.setScale("month") });
