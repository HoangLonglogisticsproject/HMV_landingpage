import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';

// What the inquiry forms (Quick RFQ, HMV Trade Desk, the shipment forms) build their fields from.

/** The attributes of a control with an error message (below it, `${id}-error`). */
const invalid = (id, error) => (error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {});

/** A labelled control with its error. `children(aria)` renders the control; `note`: a word beside the label (required, optional). */
export function FormField({ id, label, note, error, className, children }) {
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>
        {label}
        {note && <> <small className="text-[11px] font-medium text-ink-muted">{note}</small></>}
      </FieldLabel>
      {children(invalid(id, error))}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}

/** The consent every inquiry needs, never given in advance. `children`: its sentence, with the privacy notice. */
export function ConsentField({ id, checked, onChange, error, className, children, ...props }) {
  return (
    <Field className={className}>
      <label htmlFor={id} className="flex min-h-11 items-start gap-3 py-2 text-sm leading-relaxed text-ink">
        <Checkbox id={id} required checked={checked} onCheckedChange={next => onChange(next === true)} className="mt-px" {...props} {...invalid(id, error)} />
        <span>{children}</span>
      </label>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
