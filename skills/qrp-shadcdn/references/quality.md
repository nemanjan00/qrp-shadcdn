# Quality gates (qrp, security, accessibility, self-checks)

This is the **done gate**: before you call UI work finished, run `validate_usage` on every file you wrote or changed (`files` plus `cwd` for the project checks), call `get_audit_checklist` and pass every item, run the self-checks below, lint, and look at the page in a browser (light and dark, 390px wide). Then compare with [anti-patterns.md](./anti-patterns.md) and hand back in the 5 lines at the end.

## qrp correctness

- Everything that should update is a thunk, a `[state, "key"]` binding, `list()` or `when()`; no bare `s.x` where the value changes later.
- Changing arrays render through `list()` with a unique, stable key.
- Listeners on `window`/`document`, timers, observers and sockets are removed in `onDispose()`.
- One qrp core: npm imports only, no CDN URL, no `dist/` path; `npm ls @nemanjan00/qrp` shows one version.
- Multi-key updates are wrapped in `batch()`; effects read only the keys they mean (`untracked()` for the rest).

## Security

- Never `innerHTML` with data. Render data as text children; `html` from qrp escapes interpolations.
- External links (`target: "_blank"`) always pair `rel: "noopener noreferrer"`.
- No real PII, secrets or tokens in demo or committed code.

## Accessibility

- Items that navigate are real anchors (`as: "a", href`), with a hover affordance.
- `aria-current: "page"` on the current route link.
- Destructive confirms use `AlertDialog` (or `confirmDialog({ destructive: true })`), not `Dialog`.
- Icon-only buttons have an `aria-label`; decorative icons are `aria-hidden`.
- Buttons that do not submit are `type: "button"` (qrp-shadcdn's `Button` defaults to it; a raw `el("button")` does not).
- Keyboard and focus: everything interactive is reachable with a visible focus ring; overlays trap focus and close on Escape (the components do this; never re-implement it).
- Async UI announces itself: loading and error messages use `role: "status"` or `"aria-live": "polite"`.

## Scroll mechanics

- Scroll regions get their height from the parent: a `min-h-0` + flex chain down to the scroll container (`ScrollArea` or `overflow-auto`). Never guess a `max-h`.

## Self-checks

After every UI edit, run these with ripgrep on `<files>`: each file you wrote or changed, never `components/ui`, `components/reui` or `lib/`. A clean check prints nothing.

```sh
# C1 React habits: JSX, hooks, React imports, className={…}
rg -nH 'from ["\x27]react|\buse(State|Effect|Memo|Ref|Callback|Context|Reducer)\(|className=\{|on[A-Z]\w*=\{|<[A-Z][A-Za-z.]*[ />]' <files> | rg -v ':[0-9]+:\s*(//|/\*|\*)'
# C2 snapshots: spread .map() children, a live prop given a bare state read
rg -nH '\.\.\.\s*[\w.]+\.(map|filter)\(|\b(value|checked|open|disabled|pressed|selected):\s*[a-z]\w*\.\w+\s*[,})]' <files> | rg -v ':[0-9]+:\s*(//|/\*|\*)'
# C3 state color: raw palette on a line that names a state
rg -nH '\b(text|bg|border|ring|fill|stroke)-(red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet)-[0-9]{2,3}\b' <files> | rg -i ':[0-9]+:.*\b(success|paid|active|completed?|done|approved|online|healthy|error|failed|overdue|declined|warning|pending|degraded|processing|running|queued)\b'
# C4 structure: raw table/select, hand-built overlay, innerHTML, a second qrp core
rg -nH 'el\(\s*["\x27](table|select)["\x27]|fixed inset-0|\.innerHTML\s*=|(cdn\.jsdelivr\.net|esm\.sh|unpkg\.com)/[^"\x27]*@nemanjan00/qrp|@nemanjan00/qrp(-shadcdn)?/dist/' <files> | rg -v ':[0-9]+:\s*(//|/\*|\*)'
# C5 motion: transition-all, bounce, will-change in your own code
rg -nH 'transition-all|animate-bounce|will-change' <files> | rg -v ':[0-9]+:\s*(//|/\*|\*)'
```

Fix every hit, run again, stop after the second run and list what is left with file and line. A C2 hit stays only when the value is truly static (say why); a C4 `el("table")` stays only for a static, non-data table.

No `rg`: run each pattern with your own search tool. No shell: `validate_usage` covers C1, C2 and C4.

## Hand-back

End your reply with these 5 lines:

1. Installed: each registry item (or "none: npm imports only").
2. State: the `state()` objects and what binds to them.
3. States: covered, or which are missing.
4. Checks: `validate_usage`, C1 to C5, the audit checklist, lint, a browser look; each one run, or "not run" and why.
5. Deviations: any rule broken or check hit left, with file:line and why.
