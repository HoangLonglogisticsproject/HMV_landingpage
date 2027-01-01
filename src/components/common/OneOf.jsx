import { FieldError } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { PILL } from './pageClasses';

/**
 * A few options as pills, one of them chosen: `options` as `[id, label]`. `id`: the first option's, which takes the focus when the answer is
 * missing; `note`: a word beside the question (optional).
 */
export function OneOf({ id, legend, note, options, value, error, onChange, className }) {
  return (
    <div className="grid gap-2">
      <p id={`${id}-legend`} className="text-sm font-semibold text-ink">{legend}{note && <small className="ml-2 text-[11px] font-medium text-ink-muted">{note}</small>}</p>
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby={`${id}-legend`} className={cn('gap-2', className)}>
        {options.map(([option, label], i) => (
          <label key={option} className={PILL}>
            <RadioGroupItem value={option} id={i === 0 ? id : undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} />
            {label}
          </label>
        ))}
      </RadioGroup>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}
