# Motion

qrp-shadcdn has no animation library. Components animate with CSS: `tw-animate-css` classes (`animate-in`, `fade-in-0`, `zoom-in-95`, `slide-in-from-top-2`…) keyed on `data-state`/`data-open`, exactly like shadcn's. Overlays leave on their own `animationend`.

## Installed motion: never retime it

Never add or change `duration-*`, `ease-*`, `animate-*` or `transition-*` on components' parts. Button already presses with its own classes; overlays keep their fade, zoom and slide; the accordion animates `--radix-accordion-content-height`.

## House motion: your own code

| Use | Tailwind |
| --- | --- |
| Hover, press, color | `transition-colors` (150ms, no duration or ease class) |
| Reveal or expand | `duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]` |
| Large surface (ceiling) | `duration-300` with the same curve |
| Media hover zoom | `duration-500` with the same curve, `scale-105` at most |

- Press on a custom surface (not Button): `transition-transform active:scale-[0.98] motion-reduce:transition-none`.
- Animate `transform` and `opacity`; color only for hover and press. Never `transition-all` in your own code, never `animate-bounce`.
- An enter animation for content that appears after an action or a load (a field error, a saved notice, rows replacing a `Skeleton`): `animate-in fade-in-0 duration-200`. At most 1 entrance per view.
- Toggling a class with state: `class: () => cn("transition-opacity duration-200", s.visible ? "opacity-100" : "opacity-0")`.
- Loading: a `Skeleton` (it already pulses) in the real layout; a `Spinner` only inside a busy button.
- A JS-driven loop (`requestAnimationFrame`, a timer) is registered with `onDispose` for cleanup and pauses offscreen; never write state every frame for something CSS can do.

## Reduced motion

- Every movement has a `motion-reduce:` path: a fade or an instant change. Content never waits at opacity 0 for an animation that will not run.
- Smooth scroll only under `motion-safe:scroll-smooth`.
- Anything that moves on its own for more than 5 seconds (a marquee, a carousel autoplay) gets a visible pause control and never autoplays under reduced motion.
