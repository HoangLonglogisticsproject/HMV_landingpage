import { Suspense, lazy, useSyncExternalStore } from 'react';
import { Input } from '@/components/ui/input';

// The phone number of the Contact form, with the dialling codes (components/ui/phone-input), loaded apart from the page and in the
// browser only. Until then a control of the same size; if its code cannot load, a plain telephone field, so a lead is never
// lost for it: the server checks the number either way.

function PlainPhone({ lang: _lang, onChange, ...props }) {
  return <Input type="tel" autoComplete="tel" placeholder="+84 912 345 678" {...props} onChange={e => onChange(e.target.value, true)} />;
}
const PhoneInput = lazy(() => import('@/components/ui/phone-input').then(m => ({ default: m.PhoneInput })).catch(() => ({ default: PlainPhone })));

const never = () => () => undefined;

/** @param {Parameters<typeof import('@/components/ui/phone-input').PhoneInput>[0]} props */
export function PhoneField(props) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  const waiting = <Input type="tel" id={props.id} disabled />;
  if (!inBrowser) return waiting;
  return (
    <Suspense fallback={waiting}>
      <PhoneInput {...props} />
    </Suspense>
  );
}
