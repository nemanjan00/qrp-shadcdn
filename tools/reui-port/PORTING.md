# Porting a ReUI piece to qrp-shadcdn

This is the brief for anyone (person or agent) porting one ReUI primitive or
example. Read `../../CLAUDE.md` first: its rules apply here unchanged. Read
qrp's `docs/SHARP-EDGES.md` (in `node_modules/@nemanjan00/qrp/docs/`) too:
thunk-vs-value and `list()` vs `.map()` are the usual mistakes.

## The bar

`npm run compare -- <examples…>` passes for every example that uses the piece,
plus the repo gates from the qrp-shadcdn root: `npm test`, `npm run lint`,
`npm run typecheck`, `npm run check:types`, `npm run build`.

## Porting a primitive

1. **Read the source.** It is in
   `reference/src/components/reui/<name>.tsx` (or a folder). It is ReUI's
   `radix-vega` build, the exact class strings the comparison checks. Find its
   examples with
   `grep -l 'components/reui/<name>' reference/src/components/examples/*.tsx`.
2. **Write `reui/<name>.js`** in the package root (the `reui/` folder next to
   `components/`). Follow the house style of `components/*.js` and
   `reui/rating.js`:
   - `Comp(props?, ...children)` via `parseArgs`/`pick`/`part`.
   - `variants()` in place of `cva`, `cn` for merging.
   - Controlled values through `controllable()` (plain, thunk, or
     `[state, key]`), with `default*` and `on*Change`.
   - Open state through `disclosure`, and overlays through `utils/layer.js`
     and `utils/popup.js`.
   - Dynamic children through `list()` and `when()`.
   - Class strings copied verbatim from the TSX.
   - **Radix parts become qrp-shadcdn parts.** A Radix `Popover`,
     `Select`, `Menu` and so on map to the existing qrp-shadcdn component of
     the same role. Don't rebuild one inline.
   - **React-only libraries:**
     - `@dnd-kit` → pointer events, or `@dnd-kit/dom` if it carries its weight.
     - `@tanstack/react-table` → `@tanstack/table-core`, or qrp's
       `table`/`datagrid`.
     - `@tanstack/react-virtual` → `@tanstack/virtual-core`.
     - `react-phone-number-input` → `libphonenumber-js`.
     - `react-day-picker` → qrp-shadcdn's `Calendar`.
     - `date-fns` and `shiki` are framework-free; keep them.

     Any new runtime dependency must be optional for users who don't import
     the piece: no import from `index.js`, only from `reui/<name>.js`.
     Install it with `npm install`, never by editing `package.json`.
   - Icons the piece draws go into `icons/index.js` (lucide path data, see
     `StarIcon`).
3. **Export and test it:**
   - Add `export * from "./<name>.js";` to both `reui/index.js` and
     `reui/index.d.ts`, and its own entry to the root package.json
     `exports` (`"./reui/<name>": { "types": "./reui/<name>.d.ts", "default":
     "./reui/<name>.js" }`); `npm run check:types` and
     `test/treeshake.test.js` then check it (list any optional peer it uses
     in that test's `PRIMITIVE_PEERS`).
   - Declare the types in `reui/<name>.d.ts` (see `reui/rating.d.ts`).
   - Add a `test/reui-<name>.test.js` with `node --test` + happy-dom (see
     `test/reui-rating.test.js`).
4. **Convert its examples:** `npm run convert -- <examples…>`. Open each
   generated file and clear its `TODO(reui-port)` lines.
   - If you edit a generated file by hand, delete its `@generated` line so
     `convert` won't overwrite it.
   - **Scenarios:** for every interactive example, write
     `scenarios/<example>.json` with steps that exercise the behavior:
     open/close, keyboard navigation, selection, drag. Re-run with
     `--fresh-reference` afterwards.
5. **Compare and fix until it passes.** The report names the path of every
   difference (`/root/div[stepper]/nav[stepper-nav]/…`). Diff images are in
   `snapshots/diff/<example>/<state>.png`, and both sides' screenshots in
   `snapshots/{reference,qrp}/<example>/`. Look at them.

## When the comparison is wrong

Sometimes a failure isn't the port's fault: React internals, Base UI
attributes with no meaning, or a timing artifact. Fix the normalization in
`src/normalize/index.js` or `src/diff/index.js`, and keep the fix as narrow
as possible. Write down why next to the rule. Never loosen a check just to
make one example pass.

## When qrp is missing something

Don't build a parallel engine in qrp-shadcdn (CLAUDE.md). Write the smallest
workaround that passes, mark it `// TODO(qrp): <what qrp should provide>`, and
list it in your report. qrp patches are proposed to the maintainer, not
applied here.
