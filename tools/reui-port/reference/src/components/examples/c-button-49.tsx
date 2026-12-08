import { Button } from "@/components/ui/button"
import { ChevronLeftIcon } from "lucide-react"

export function Pattern() {
  return (
    <Button variant="link" asChild>
      <a href="#">
        <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
        Go back
      </a>
    </Button>
  )
}