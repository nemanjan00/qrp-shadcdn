# qrp proposals from the ReUI port

These are the qrp-level issues the ReUI port (waves 1-2) found. They come from
the `qrpTodos` of each family in waves12.json and from every `TODO(qrp` marker in
`reui/`, `components/`, `utils/` and `tools/reui-port/ported/`. Duplicates are
merged.

All checks ran against qrp **0.15.1**: the source in `/home/nemanjan00/qrp/qrp`
and the installed copy in `node_modules/@nemanjan00/qrp/dist`. Both give the
same results. The task named `/home/nemanjan00/rfe` as the source path, but that
path does not exist. The qrp source is in `/home/nemanjan00/qrp/qrp`.

The repro scripts are `node --test` scripts that use happy-dom. They are in the
session scratchpad
(`/tmp/claude-1000/-home-nemanjan00-qrp/5cb6b93a-.../scratchpad/qrp-repro/`).
To run them against the installed build, set `QRP=dist`. Each section below
includes its minimal repro.

Status tags:
- **[REPRODUCED]**: the failure was reproduced with a test.
- **[SOURCE]**: confirmed by reading the source only.
- **[NOT REPRODUCED]**: the claim could not be confirmed.

Part A covers qrp core and qrp behaviors. Part B, at the end, covers issues
inside qrp-shadcdn that need no change to qrp.

---

## Part A: qrp

**Status: P1-P5 shipped in qrp 0.16.0** (plus boolean `aria-*` written as
`"true"`/`"false"` by `el()`, which replaced `utils/aria.js`). qrp-shadcdn
0.5.0 requires it and has dropped the workarounds listed under each proposal,
except `c-stepper-20.js`'s refocus in `onOpenChange` (B5: it needs a
DropdownMenu `finalFocus` on the non-modal `moveFocus` path, a qrp-shadcdn
change). The sections below are the original analysis.

### P1. A `DocumentFragment` child in a reactive position crashes `when()`, thunk children and `list()` [REPRODUCED]

This is the most frequent issue in the port. It was reported separately by
filters, data-grid, stepper, gantt, emoji-picker and event-calendar.

**Problem.** `toNodes()` (`qrp/index.js:881`) treats a `DocumentFragment` as an
ordinary `Node` (`if(value instanceof Node) return [value]`, line 907). When the
fragment is inserted, its children move out and it becomes empty, but the
caller still records `[fragment]` as "my nodes". A `DocumentFragment` has no
`.remove()`, so the next update fails in three places:

| position | when it fails | error |
|---|---|---|
| `when()` branch (`setupWhen`, `index.js:1032`) | on the first branch switch and on dispose | `node.remove is not a function` (dist: `f.remove` / `i.remove`) |
| thunk child `() => frag` (`appendChild`, `index.js:969`) | on the first re-render | `node.remove is not a function` (dist: `c.remove`) |
| `list()` row returning a fragment | **first render** with 2 or more rows: `moveRow` uses the empty fragment as `ref` (`index.js:1221`, `ref.parentNode` is null). With one row, removing it fails | `Cannot read properties of null (reading 'insertBefore')` / `node.remove is not a function` |

In every case the old DOM is left behind.

qrp's own `html` template triggers this too: ``html`<b>a</b><i>b</i>` `` returns
a `DocumentFragment` (documented in `docs/API.md:679`), so
``when(c, () => html`<b/><i/>`)`` throws as soon as `c` changes. In qrp-shadcdn,
every overlay built on `popupRoot` returns a fragment (Tooltip, Popover,
DropdownMenu, Select, and others), so the problem is common there.

**Minimal repro** (`repro.test.mjs`, tests 1-3b; `html.test.mjs`):
```js
const frag = (...k) => { const f = document.createDocumentFragment(); f.append(...k); return f; };
const s = state({ on: true, n: 0, items: [1, 2] });
el("div", {}, when(() => s.on, () => frag(el("b"), el("i"))));  s.on = false; // throws
el("div", {}, () => frag(el("b", {}, String(s.n))));             s.n = 1;      // throws
el("ul", {}, list(() => s.items, x => x, x => frag(el("li", {}, x))));          // throws at build
```

**Proposed fix.** Flatten a fragment in `toNodes`, before the generic `Node`
case:
```js
if(value instanceof DocumentFragment) {   // or value.nodeType === 11
	return [...value.childNodes];
}
```
Every caller (the thunk region, `setupWhen`, `buildRow`, `mount`) already
handles a node array. Rows with more than one node already go through
`startRange`. Add regression tests to `test/core.test.js` and
`test/list.test.js`.

**qrp-shadcdn workarounds this would remove:**
- `reui/filters.chrome.js:1092-1096`: spreads the Tooltip fragment in `pathSegments`
- `reui/data-grid.js:3251-3252, 3271`: `fragmentNodes()` around `Select` in `DataGridPagination`
- `reui/gantt.core.js:591-596`: `ganttLazy` returns `childNodes`
- `reui/event-calendar.js:262, 267-268, 386, 440`: `nodesOf()`
- `reui/event-calendar.views.js:105, 412, 561`: `children()`
- `tools/reui-port/ported/examples/c-stepper-16.js:132-137`: `[...Tooltip(...)]`
- `tools/reui-port/ported/examples/c-stepper-20.js:302-304`: `[...DropdownMenu(...)]`
- `tools/reui-port/ported/examples/c-emoji-picker-3.js:141-143`: restructured so the list row is the button rather than the Tooltip root

---

### P2. `anchored()` measures the floating element after CSS transforms [REPRODUCED with stubbed geometry]

Reported by color-picker and emoji-picker.

**Problem.** `behaviors/anchored.js:143` sizes the popup with
`floating.getBoundingClientRect()`. That rect includes transforms. At open time,
tw-animate's `zoom-in-95` entry animation is still running, so the size is up to
5% too small. Every placement that subtracts the size from a position is then
off: `align: "end"` and `"center"` on the cross axis, and `side: "top"`/`"left"`
on the main axis. In c-color-picker-12 this is about 16px. A popup flipped above
its trigger also sits 5% of its height too low. The `ResizeObserver` does not
correct it, because a transform does not change the layout size.

**Minimal repro** (`repro.test.mjs`, test 5). happy-dom has no layout, so the
rects are stubbed:
```js
// layout box 320x200, visual box (scale .95) 304x190
Object.defineProperty(floating, "offsetWidth", { value: 320 });
Object.defineProperty(floating, "offsetHeight", { value: 200 });
floating.getBoundingClientRect = () => rect(0, 0, 304, 190);
anchored({ getBoundingClientRect: () => rect(500, 100, 40, 30) }, floating, { align: "end" });
floating.style.left // "236px"; with the layout size it would be 220px
```

**Proposed fix.** Measure the untransformed layout box when the element is an
`HTMLElement`, and fall back to the bounding rect otherwise:
```js
const size = floating instanceof HTMLElement
	? { width: floating.offsetWidth, height: floating.offsetHeight }
	: (({ width, height }) => ({ width, height }))(floating.getBoundingClientRect());
```
`offset*` is rounded to whole pixels, which is fine for placement. If subpixel
precision is needed, use `getComputedStyle` width and height when the element is
`box-sizing: border-box`.

**qrp-shadcdn workarounds this would remove:**
- `reui/emoji-picker.js:1646-1663`: `PickerPopover` calls `handle.update()` again on `animationend`
- c-color-picker-12: no workaround. The drift is below the 3% pixel threshold, so it is not fixed.

---

### P3. `anchored()` has no cross-axis fallback when neither main-axis side fits [REPRODUCED with stubbed geometry]

Reported by date-selector.

**Problem.** `chooseSide` (`behaviors/anchored.js:69`) only compares the
preferred side with its opposite. A popup taller than the space both above and
below its trigger stays on the preferred side and overflows the viewport.
Floating UI's `flip({ fallbackAxisSideDirection })`, which Base UI uses, tries
the perpendicular sides in that case. In c-date-selector-2, Base UI moves the
tall popover to the right of the trigger.

**Minimal repro** (`repro.test.mjs`, test 6). The viewport is 1000x800, the
trigger is at y=350 with height 30, and the popup is 300x600:
```js
anchored(trigger, floating, { side: "bottom" });
floating.dataset.side  // "bottom"; top = 384px, so the bottom edge is at 984 > 800
```
There is 650px free to the right, so a right-side placement would fit.

**Proposed API.**
```js
anchored(trigger, floating, { side: "bottom", fallbackAxisSide: "end" | "start" | "none" })
```
When neither the preferred side nor its opposite fits, try the perpendicular
sides in the given order: `"end"` tries right then left (in RTL, the logical
end), and `"start"` tries the reverse. Pick the first side that fits. If none
fits, keep the side with the most space. Then apply the existing cross-axis
shift.

Recommended defaults:
- Default `"none"` keeps current behavior.
- qrp-shadcdn's `utils/layer.js` (`PLACEMENT_DEFAULTS`, line 26) can then pass `"end"` to match Base UI.

The `data-side` output and the `transformOrigin` logic already handle the
left/right sides.

**qrp-shadcdn workarounds this would remove:** none in code. c-date-selector-2
is left overflowing and counted as a known diff.

---

### P4. Keyed `list()` reorder drops focus from a moved row [REPRODUCED]

Reported by data-grid.

**Problem.** The reorder pass (`qrp/index.js:1395-1410`) keeps the longest
increasing subsequence in place and moves every other row with
`insertBefore` (`moveRow`, line 1219). Moving a node removes it from the
document and inserts it again, so if the moved row contains
`document.activeElement`, the browser blurs it. For example, a pinned row's
button or a dragged row's grip loses focus. React's reconciler often moves
different rows, so the same interaction keeps focus there. Using the LIS is
fine. The problem is the focus loss.

**Minimal repro** (`repro.test.mjs`, test 4):
```js
const s = state({ items: ["a", "b", "c"] });
el("div", {}, list(() => s.items, x => x, x => el("button", { id: "btn-" + x }, x)));
btnC.focus();
s.items = ["c", "a", "b"];   // LIS keeps a,b and moves only btn-c, the focused node
document.activeElement       // body, so focus is lost (happy-dom matches browsers here)
```

**Proposed fix.** Do this in `moveRow` or once around the reorder loop:
1. Where `Element.prototype.moveBefore` exists (Chromium 133+), use `parent.moveBefore(node, ref)`. It keeps focus, selection, iframe state and CSS animation state.
2. Otherwise, before the loop, record `document.activeElement` if one of the moved ranges contains it. After the loop, if that element is still connected and is no longer focused, call `focus({ preventScroll: true })` on it.

Optionally, add an option such as `list(..., { preserveFocus: false })` to turn
this off.

**qrp-shadcdn workarounds this would remove:**
- `reui/data-grid.js:852-871`: `keepFocusAcrossMove()`, and its call in `objectList` at line 882

---

### P5. `trapFocus()` always restores focus to the element focused before it, with no option to change that [REPRODUCED]

This was reported against qrp-shadcdn's Dialog (event-calendar). The root cause
is in qrp.

**Problem.** `behaviors/trap-focus.js:45` takes only `node`. When disposed, it
always focuses `previouslyFocused`. Base UI's Dialog returns focus only to its
own `DialogTrigger`, and does not move focus at all when it was opened
programmatically. Radix and Base UI menus also allow a custom target
(`finalFocus` / `onCloseAutoFocus`). Because `trapFocus` accepts no options,
qrp-shadcdn's `utils/layer.js:251` (`trapFocus(content)`) cannot provide either
behavior.

**Minimal repro** (`trap.test.mjs`):
```js
opener.focus();
const undo = trapFocus(dialog, { returnFocus: false });  // the second argument is ignored
undo();
document.activeElement === opener  // true
```

**Proposed API.** Use the same option names as `layer.js`'s `moveFocus`:
```js
trapFocus(node, {
	initialFocus,   // Element | () => Element | false   (default: first tabbable, or node)
	returnFocus     // boolean | Element | () => Element | null   (default: true = previouslyFocused)
})
```

**qrp-shadcdn workarounds this would remove** (once `utils/layer.js` passes the
options through):
- `tools/reui-port/ported/examples/c-event-calendar-3.js:194-200`: blurs the opener before opening the Dialog
- `tools/reui-port/ported/examples/c-stepper-20.js:304-310`: refocuses the row in `onOpenChange`. This one only goes away if the DropdownMenu also gets `finalFocus` through the non-modal `moveFocus` path. See B5.

---

### Reclassified: `TODO(qrp)` markers that belong to qrp-shadcdn

- `reui/file-type.js:787` (`mergeArbitrary`): `utils/merge.js` is part of qrp-shadcdn. See B1.
- `reui/gantt.view.js:1799` ("a ScrollArea option for content that sizes against the viewport"): `ScrollArea` is `components/scroll-area.js` in qrp-shadcdn. See B2.

---

## Part B: qrp-shadcdn internal (no qrp change needed)

### B1. `utils/merge.js` conflict groups differ from tailwind-merge [REPRODUCED]

Each case below shows the input, what `mergeClasses` returns, and what
tailwind-merge returns:

| input | `mergeClasses` | tailwind-merge |
|---|---|---|
| `[--x:a] [--x:b]` | both kept | `[--x:b]` |
| `border-s-0 border-input` | `border-input` | both kept |
| `border-e border-b-primary/40` | `border-b-primary/40` | both kept |
| `border-collapse border-input` | `border-input` | both kept |
| `border-spacing-2 border-input` | `border-input` | both kept |
| `translate-y-1 translate-y-2` | both kept | `translate-y-2` |
| `-translate-y-1/2 translate-y-0` | both kept | `translate-y-0` |
| `to-ring/80 to-success` | both kept | `to-success` |
| `leading-5 text-sm` | both kept | `text-sm` |

The root cause is that every unknown `border-*` class is filed as a border
colour. Translate, gradient-stop and arbitrary-property groups are missing. The
rule that a font-size class overrides an earlier `leading-*` class is also
missing. `border-collapse` vs `border-separate` and `border-spacing-*` vs itself
already resolve correctly.

**Fix:** add these groups:
- `border-w-s` and `border-w-e` (with x/y/t/r/b/l siblings)
- `border-collapse`
- `border-spacing(-x|-y)`
- `translate-x`, `translate-y` and `translate`
- `from-`, `via-` and `to-` colour stops
- arbitrary properties keyed by property name
- a font-size → leading conflict

**Workarounds this would remove:**
- `reui/file-type.js:787-792`: `mergeArbitrary`
- `reui/number-field.js:667-673`: `stepperClass`
- `reui/event-calendar.views.js:774`
- `reui/data-grid.js:85-96`: `OWN_GROUPS`
- `reui/timeline.js:32, 59`: `lastTranslateWins`
- `reui/stepper.js:373-379`: `sizeResetsLeading`
- hand-dropped `to-*` classes in c-stepper-16, -17, -18 and -27

### B2. `components/scroll-area.js` is Radix-shaped [SOURCE]

`ScrollArea` (`components/scroll-area.js:135-155`) wraps content in a
`display: table` div. Its scrollbar is always mounted, and it sets no
`data-has-overflow-x/y` attributes. ReUI expects Base UI's ScrollArea
(`ScrollArea.Content`, overflow attributes).

**Fix:** a Base UI-shaped variant or option, with no table wrapper, overflow
data attributes, and a content part that sizes against the viewport.

**Removes:**
- `reui/autocomplete.js:107`: private scroll area
- `reui/filters.menu.js:46`
- `reui/gantt.view.js:1795-1807`: `unwrapViewport` / `scrollContent`

### B3. `SelectTrigger` `nameByValue` decides too early [SOURCE; not reproduced]

`components/select.js:328` checks `trigger.labels` once, in a microtask after
construction. Inside Dialog or Popover content that is not yet mounted, the
`<label for>` is not yet connected to the trigger. The check then sees no label,
and the trigger gets `aria-labelledby` pointing at its own value.

**Fix:** re-check when the trigger connects or first opens. Alternatively,
resolve the label lazily (`trigger.getRootNode().querySelector(`label[for=…]`)`)
and remove the attribute if a label shows up later.

**Removes:**
- `tools/reui-port/ported/examples/c-gantt-1.js:288`
- `tools/reui-port/ported/examples/c-event-calendar-1.js:484`
- `tools/reui-port/ported/examples/c-event-calendar-3.js:236`

### B4. `utils/popup.js` `hoverIntent` opens on any focus [SOURCE]

`hoverIntent` (`utils/popup.js:36-52`) adds a plain `focus` listener. A click
fires `pointerdown`, which closes the tooltip and clears the timer, and then
`focus`, which schedules the open again. So the tooltip reopens after a press,
even though the pointer has not left the trigger. Base UI opens only on keyboard
focus and stays closed after a press until the pointer leaves.

The gantt "reopens after press" report and the event-calendar "opens on click
focus" report are very likely the same root cause.

**Fix:**
- In `show` for focus, open only if `trigger.matches(":focus-visible")`.
- Keep a `pressed` flag that is set on `pointerdown` and cleared on `pointerleave`, and use it to suppress opening.

**Removes:**
- `reui/event-calendar.views.js:117-119`: `tooltipFocusFromKeyboard`
- `reui/gantt.nav.js:84-98`
- `reui/gantt.bar.js:71, 207`: the `pressed` flags

### B5. Overlay a11y wiring and focus options differ from Base UI [SOURCE]

- **DropdownMenu:**
  - It does not write Base UI's wiring: content `aria-labelledby` pointing at the trigger, group `aria-labelledby` pointing at its label, an `aria-hidden` label, and item ids.
  - It adds `aria-orientation`.
  - It has no `finalFocus` option.
- **Tooltip:** when open, it writes role, id and `aria-describedby`, which Base UI does not.

**Removes:**
- `reui/gantt.nav.js:236-258`
- the matching code in `reui/filters.js`
- the refocus in `tools/reui-port/ported/examples/c-stepper-20.js`
- the parts of the stepper and gantt scenarios that avoid opening these overlays

The `finalFocus` option depends on P5 for the modal path only.

### B6. Dialog focus return when opened without a trigger

This is qrp-shadcdn's side of P5. `utils/layer.js:251` should pass
`returnFocus: false` (or the DialogTrigger) to `trapFocus` once P5 exists.
Until then, `layer.js` could save and restore focus itself.

### B7. `components/carousel.js` cannot be stripped back to Embla's markup [SOURCE]

`role` and `aria-roledescription` cannot be set to `undefined`. The component
always writes `data-orientation` and a `carousel-track` slot, and the arrow-key
handler cannot be turned off.

Note: the handler is a bubble-phase `keydown` on the root
(`components/carousel.js:245`), not a capture-phase one as the TODO says.

**Removes:**
- `tools/reui-port/ported/examples/c-stepper-18.js:293-301`

### B8. `components/calendar.js` options [SOURCE]

The component does not expose react-day-picker's `formatters`, `classNames` or
`components.DayButton`.

**Removes:**
- `reui/date-selector.js:505-539`: the Calendar is rebuilt per month and its nodes are restyled
- event delegation for range hover

### B9. `components/combobox.js` has no "button trigger, input in the popup" mode [SOURCE]

`reui/phone-input.js` (around line 1084, `layerWhen`) handles all of the
following by hand:
- open and close
- filtering
- arrow-key highlight that loops through the input
- Enter and click to select
- Escape returning focus to the trigger
- `aria-activedescendant`
- the selected-only check indicator

A Combobox mode for this pattern would remove that code.

### B10. Stock components are new-york/Radix-shaped, not base-vega/Base UI

- `CardContent` (`components/card.js:13`) does not have base-vega's `flex flex-col gap-3`. The classes are added by hand in c-event-calendar-2, -4 and -5 (around lines 107 and 149).
- Tabs, Progress and RadioGroup/Field have Radix structure. This blocks c-file-type-5, -8 and -12, plus about 8 tabs examples, 19 progress examples and 21 radio-group examples.

Decide one of two options:
- port Base UI structure into `components/`
- add harness mapping rules

### B11. `reui/tree` has no `selectionFeature` [SOURCE]

`isSelected()` always returns `false` (`reui/tree*.js`, around line 226), and
rows get no `data-selected`. c-stepper-20 and -21 draw the selection in the
example. This is owned by the tree port.

### B12. The converter keeps inline `type` import specifiers [REPRODUCED]

`tools/reui-port/src/convert/index.js` (`example`, around line 366) handles a
`type` import incorrectly.

Input:
```ts
import { FileType, type FileTypeName } from "@/components/reui/file-type"
```
Output:
```js
import { FileType, FileTypeName } from "@nemanjan00/qrp-shadcdn/reui"
```
The output is a value import, which fails at runtime in ESM.

Plain `@babel/preset-typescript` removes the specifier correctly. The custom
`qrpPlugin`, which runs before presets, rewrites the import and loses
`importKind`.

**Fix:** in `qrpPlugin`, drop specifiers with `importKind === "type"` (and
declarations with `importKind === "type"`) before rewriting.

**Removes:** the hand edits in the file-type examples.
