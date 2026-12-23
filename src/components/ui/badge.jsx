import { cn } from "@/lib/utils"

/** @param {import('react').ComponentProps<'span'>} props */
function Badge({ className, ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        className
      )}
      {...props}
    />
  )
}

export { Badge }
