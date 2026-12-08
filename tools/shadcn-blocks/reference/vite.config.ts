import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
// The block sources import types without `type` (`import { ChartConfig }
// from "@/components/ui/chart"`) and tsconfig sets verbatimModuleSyntax:
// let oxc drop imports only used as types, as tsc's default would.
export default defineConfig({
  oxc: { typescript: { onlyRemoveTypeImports: false } },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
})
