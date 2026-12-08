"use client"

import { useState } from "react"

import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@/components/ui/marker"
import { GitMergeIcon, FileTextIcon, CheckIcon, RotateCcwIcon } from "lucide-react"

// asChild merges the row onto the anchor rather than wrapping it, so the
// marker's own classes land on the anchor and the primitive's link treatment
// comes for free. A button gets no such treatment, which is why only the
// button carries a hover.
//
// The button toggles real state and the row rewrites itself, because a control
// that only looks clickable is a decorative control. That is the one reason
// this file is a client component.
//
// The icon swap is two complete elements behind a ternary instead of one
// element with a computed name, because every library prop has to stay a
// literal string for the registry installer to rewrite it.
export function Pattern() {
  const [reverted, setReverted] = useState(false)

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <Marker asChild>
        <a href="#">
          <MarkerIcon>
            <GitMergeIcon
            />
          </MarkerIcon>
          <MarkerContent>Review pull request #412</MarkerContent>
        </a>
      </Marker>
      <Marker asChild>
        <a href="#">
          <MarkerIcon>
            <FileTextIcon
            />
          </MarkerIcon>
          <MarkerContent>Open the diff for rate-limit.ts</MarkerContent>
        </a>
      </Marker>
      <Marker asChild>
        <button
          type="button"
          className="hover:text-foreground transition-colors"
          onClick={() => setReverted((value) => !value)}
        >
          <MarkerIcon>
            {reverted ? (
              <CheckIcon
              />
            ) : (
              <RotateCcwIcon
              />
            )}
          </MarkerIcon>
          <MarkerContent>
            {reverted ? "Undo the revert" : "Revert this change"}
          </MarkerContent>
        </button>
      </Marker>
      {/* Mounted empty from the first render, not inserted on the click: a
          live region added at the same moment as its text is not reliably
          announced, and the button's own label changes silently. */}
      <span role="status" aria-live="polite" className="sr-only">
        {reverted ? "Change reverted" : ""}
      </span>
    </div>
  )
}