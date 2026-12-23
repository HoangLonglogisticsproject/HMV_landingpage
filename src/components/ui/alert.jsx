import { cn } from "@/lib/utils"

/** What went wrong and the way on from it, announced at once. @param {import('react').ComponentProps<'div'>} props */
function Alert({ className, ...props }) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(
        "grid justify-items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-ink outline-none",
        className
      )}
      {...props}
    />
  )
}

export { Alert }
