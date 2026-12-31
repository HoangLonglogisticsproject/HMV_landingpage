import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Plus, Trash2 } from 'lucide-react';
import { FormField } from '@/components/common/FormField';
import { FieldError } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { KINDS, LIMITS } from './rules';

/** One item: its category and its name. Found outside the service, it can only be taken out. */
function ItemFields({ c, item, id, position, removable, isRefused, message, domId, onItem, onRemove }) {
  const label = `${c.check.item} ${position + 1}`;
  return (
    <li className="grid items-start gap-3 min-[560px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <FormField id={domId(`${id}-kind`)} label={c.check.kind} error={message(`${id}-kind`)}>
        {aria => (
          <NativeSelect id={domId(`${id}-kind`)} value={item.kind} disabled={isRefused} onChange={e => onItem({ kind: e.target.value })} {...aria}>
            <option value="">{c.check.choose}</option>
            {KINDS.map(kind => <option key={kind} value={kind}>{c.check.kinds[kind]}</option>)}
          </NativeSelect>
        )}
      </FormField>
      <FormField id={domId(`${id}-name`)} label={c.check.name} error={message(`${id}-name`)}>
        {aria => <Input id={domId(`${id}-name`)} value={item.name} maxLength={LIMITS.item} placeholder={c.check.nameHint} onChange={e => onItem({ name: e.target.value })} {...aria} />}
      </FormField>
      {removable && !isRefused && (
        <Button type="button" variant="ghost" size="icon" className="size-11 min-[560px]:mt-6.5" aria-label={`${c.check.removeItem}: ${item.name.trim() || label}`} onClick={onRemove}>
          <Trash2 aria-hidden="true" />
        </Button>
      )}
      {isRefused && (
        <div className="grid justify-items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-ink min-[560px]:col-span-3">
          <p>{c.check.locked}</p>
          <Button type="button" variant="outline" size="chip" className="font-semibold" onClick={onRemove}>{c.check.separate}</Button>
        </div>
      )}
    </li>
  );
}

/** One parcel: its items, then its packed weight and outside size, which can follow and are shown when asked for. Several parcels are described one by one. */
export function ParcelFields({ c, parcel, position, only, refused, message, domId, onSize, onItem, onAdd, onRemoveItem, onRemove }) {
  const id = `p${position}`;
  const sides = ['l', 'w', 'h'];
  const [asked, setAsked] = useState(false);
  const packed = asked || Boolean(parcel.kg || parcel.l || parcel.w || parcel.h);
  const sizeError = sides.map(side => message(`${id}-${side}`)).find(Boolean);
  const sizeAria = side => (sizeError ? { 'aria-invalid': Boolean(message(`${id}-${side}`)) || undefined, 'aria-describedby': domId(`${id}-size-error`) } : {});
  return (
    <fieldset className="grid min-w-0 gap-4 border-t border-border pt-5">
      <legend className="float-left font-display text-[17px] font-bold text-navy">{c.check.parcel} {position + 1}</legend>
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm leading-relaxed text-ink-muted">{c.check.parcelNote}</p>
        {!only && <Button type="button" variant="link" size="text" className="min-h-11 shrink-0 text-sm" onClick={onRemove}>{c.check.removeParcel}<span className="sr-only"> {position + 1}</span></Button>}
      </div>
      <ul className="grid gap-5">
        {parcel.items.map((item, i) => (
          <ItemFields
            key={item.key}
            c={c}
            item={item}
            id={`${id}-i${i}`}
            position={i}
            removable={parcel.items.length > 1}
            isRefused={refused.includes(item.key)}
            message={message}
            domId={domId}
            onItem={patch => onItem(i, patch)}
            onRemove={() => onRemoveItem(i)}
          />
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-6">
        {onAdd && (
          <Button type="button" variant="link" size="text" className="min-h-11 text-sm" onClick={onAdd}>
            <Plus aria-hidden="true" />
            {c.check.addItem}
          </Button>
        )}
        {!packed && (
          <Button
            type="button"
            variant="link"
            size="text"
            className="min-h-11 text-sm"
            onClick={() => {
              flushSync(() => setAsked(true));
              document.getElementById(domId(`${id}-kg`))?.focus();
            }}
          >
            <Plus aria-hidden="true" />
            {c.check.sizeLater}
          </Button>
        )}
      </div>
      {packed && <div className="grid gap-4 min-[560px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <FormField id={domId(`${id}-kg`)} label={c.check.kg} error={message(`${id}-kg`)}>
          {aria => <Input id={domId(`${id}-kg`)} inputMode="decimal" maxLength={8} value={parcel.kg} onChange={e => onSize('kg', e.target.value)} {...aria} />}
        </FormField>
        <fieldset aria-labelledby={domId(`${id}-size`)} className="grid min-w-0 content-start gap-1.5">
          <p id={domId(`${id}-size`)} className="text-sm leading-normal font-semibold text-ink">{c.check.size}</p>
          <div className="grid grid-cols-3 gap-2">
            {sides.map(side => (
              <Input key={side} id={domId(`${id}-${side}`)} aria-label={`${c.check.sides[side]} (cm)`} placeholder={c.check.sides[side]} inputMode="decimal" maxLength={8} value={parcel[side]} onChange={e => onSize(side, e.target.value)} {...sizeAria(side)} />
            ))}
          </div>
          {sizeError && <FieldError id={domId(`${id}-size-error`)}>{sizeError}</FieldError>}
        </fieldset>
      </div>}
    </fieldset>
  );
}
