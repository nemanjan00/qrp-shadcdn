import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

// lucide-react 1.x dropped its brand icons (GithubIcon), which some fetched
// ReUI examples still import. Every `lucide-react` import is routed to a shim
// that re-exports the package plus those icons (src/harness/lucide-react.ts);
// the shim itself still gets the real package.
const LUCIDE_SHIM = resolve(import.meta.dirname, "./src/harness/lucide-react.ts")
const lucideBrands = (): Plugin => ({
  name: "reui-port:lucide-brands",
  enforce: "pre",
  resolveId: (source, importer) => {
    return source === "lucide-react" && importer && !importer.startsWith(LUCIDE_SHIM) ? LUCIDE_SHIM : null
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [lucideBrands(), react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
})
