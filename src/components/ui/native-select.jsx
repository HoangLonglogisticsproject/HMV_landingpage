import { ChevronDownIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { CONTROL } from "./control"

/** The browser's own select (a phone's own picker), in the look of the other controls. @param {import('react').ComponentProps<'select'>} props */
function NativeSelect({ className, ...props }) {
  return (
    <div
      className="relative w-full min-w-0 has-[select:disabled]:opacity-60"
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        className={cn(CONTROL, "h-12 appearance-none truncate pr-10 disabled:opacity-100", className)}
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  )
}

export { NativeSelect }
