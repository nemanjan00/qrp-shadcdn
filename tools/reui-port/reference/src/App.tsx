import { lazy, Suspense, useEffect, type ComponentType, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"
import { Toaster as Sonner } from "sonner"

// Renders one ReUI example, picked by `?example=c-rating-3`, inside the same
// frame the qrp host uses, so the two DOMs line up for comparison.
const modules = import.meta.glob<Record<string, ComponentType>>("./components/examples/*.tsx")

const exampleName = new URLSearchParams(location.search).get("example") ?? ""
const loader = modules[`./components/examples/${exampleName}.tsx`]

// The example's component: ReUI's convention is `export function Pattern`
// (a few use a default export). Some examples name it after themselves
// (c-chart-1 `ChartBar`, c-progress-4 `BaseProgressStatus`); then it is the
// module's one exported function. The qrp port always exports it as default
// (host/main.js), so both sides render the same single component.
const pickComponent = (mod: Record<string, ComponentType>): ComponentType => {
  if (mod.Pattern ?? mod.default) {
    return mod.Pattern ?? mod.default
  }
  const components = Object.values(mod).filter((value) => typeof value === "function")
  if (components.length !== 1) {
    throw new Error(`${exampleName}: expected one exported component, found ${components.length}`)
  }
  return components[0]
}

const Example = loader
  ? lazy(() => loader().then((mod) => ({ default: pickComponent(mod) })))
  : null

// shadcn's stock <Toaster/> (components/ui/sonner.tsx, which ReUI's examples
// assume the app mounts but radix-vega's reference install leaves out), minus
// next-themes: the harness page is always light. Portaled straight into
// <body> like qrp-shadcdn's Toaster in host/main.js, so a shown toast is
// compared under /portals. An empty one is dropped by the diff.
const TOASTER_STYLE = {
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "var(--border)",
  "--border-radius": "var(--radius)",
} as CSSProperties

function Toaster() {
  return createPortal(
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={TOASTER_STYLE}
    />,
    document.body
  )
}

function Ready() {
  useEffect(() => {
    document.fonts.ready.then(() => {
      document.body.dataset.ready = "true"
    })
  }, [])
  return null
}

export function App() {
  if (!Example) {
    return (
      <pre id="example-list">
        {JSON.stringify(Object.keys(modules).map((key) => key.replace(/^.*\/|\.tsx$/g, "")))}
      </pre>
    )
  }
  return (
    <>
      <div id="example-root" className="flex min-h-svh items-center justify-center p-10">
        <Suspense fallback={null}>
          <Example />
          <Ready />
        </Suspense>
      </div>
      <Toaster />
    </>
  )
}

export default App
