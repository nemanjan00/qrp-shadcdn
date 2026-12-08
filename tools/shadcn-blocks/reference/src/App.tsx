import { lazy, Suspense, useEffect, type ComponentType, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"
import { Toaster as Sonner } from "sonner"

import frames from "../../frames.json"

// Renders one shadcn block, picked by `?example=login-01`, inside the same
// frame the qrp host uses (frames.json), so the two DOMs line up. A block
// with a page.tsx is a full page and renders bare; a chart or calendar block
// is one component, framed like the shadcn site previews it.
const modules = import.meta.glob<Record<string, ComponentType>>("./blocks/*/*.tsx")

const exampleName = new URLSearchParams(location.search).get("example") ?? ""
const loader = modules[`./blocks/${exampleName}/page.tsx`] ?? modules[`./blocks/${exampleName}/${exampleName}.tsx`]
const frame = frames.find((entry) => new RegExp(entry.match).test(exampleName))

// A page's `export default function Page`; a chart's one exported function
// (`export function ChartAreaDefault`), next to `export const description`.
const pickComponent = (mod: Record<string, ComponentType>): ComponentType => {
  if (mod.default) {
    return mod.default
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

// shadcn's stock <Toaster/> minus next-themes (the harness page is always
// light), portaled into <body> like qrp-shadcdn's Toaster in host/main.js.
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

function Framed({ children }: { children: React.ReactNode }) {
  if (!frame) {
    return <div id="example-root">{children}</div>
  }
  return (
    <div id="example-root" className={frame.outer}>
      {frame.inner ? <div className={frame.inner}>{children}</div> : children}
    </div>
  )
}

export function App() {
  if (!Example) {
    return (
      <pre id="example-list">
        {JSON.stringify(Object.keys(modules).map((key) => key.split("/")[2]).filter((name, index, all) => all.indexOf(name) === index))}
      </pre>
    )
  }
  return (
    <>
      <Framed>
        <Suspense fallback={null}>
          <Example />
          <Ready />
        </Suspense>
      </Framed>
      <Toaster />
    </>
  )
}

export default App
