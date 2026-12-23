import { cn } from "@/lib/utils"
import { CONTROL } from "./control"

/** @param {import('react').ComponentProps<'textarea'>} props */
function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(CONTROL, "field-sizing-content min-h-24 resize-y py-3", className)}
      {...props}
    />
  )
}

export { Textarea }
