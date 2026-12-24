import { cn } from "@/lib/utils"
import { CONTROL } from "./control"

/** @param {import('react').ComponentProps<'input'>} props */
function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(CONTROL, "h-12", className)}
      {...props}
    />
  )
}

export { Input }
