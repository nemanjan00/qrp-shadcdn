import { lazy, Suspense, useEffect, type ComponentType } from "react"

// Renders one ReUI example, picked by `?example=c-rating-3`, inside the same
// frame the qrp host uses, so the two DOMs line up for comparison.
const modules = import.meta.glob<Record<string, ComponentType>>("./components/examples/*.tsx")

const exampleName = new URLSearchParams(location.search).get("example") ?? ""
const loader = modules[`./components/examples/${exampleName}.tsx`]

const Example = loader
  ? lazy(() => loader().then((mod) => ({ default: mod.Pattern ?? mod.default })))
  : null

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
    <div id="example-root" className="flex min-h-svh items-center justify-center p-10">
      <Suspense fallback={null}>
        <Example />
        <Ready />
      </Suspense>
    </div>
  )
}

export default App
