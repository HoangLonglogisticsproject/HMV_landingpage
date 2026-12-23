import { Label as LabelPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

/** @param {import('react').ComponentProps<typeof LabelPrimitive.Root>} props */
function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex flex-wrap items-baseline gap-x-2 text-sm leading-snug font-semibold text-ink",
        className
      )}
      {...props}
    />
  )
}

export { Label }
