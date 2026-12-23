import { CircleAlertIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

function Field({ className, ...props }) {
  return (
    <div
      data-slot="field"
      className={cn("grid content-start gap-1.5", className)}
      {...props}
    />
  )
}

function FieldLabel({ ...props }) {
  return <Label data-slot="field-label" {...props} />
}

/** In words and with an icon, never by colour alone. Not an alert: the form moves focus to the field, which this describes. */
function FieldError({ className, children, ...props }) {
  return (
    <p
      data-slot="field-error"
      className={cn(
        "flex items-start gap-1.5 text-[13px] leading-normal text-destructive",
        className
      )}
      {...props}
    >
      <CircleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}

export { Field, FieldError, FieldLabel }
