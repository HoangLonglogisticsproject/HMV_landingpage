import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ArrowLeft, ArrowRight, Printer } from 'lucide-react';
import { ZoomTrigger } from '@/components/common/Lightbox';
import { CARD, FOCUS, H2, H3, TEXT } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { importPhotos } from '@/data/agriImportPhotos';
import { track } from '@/lib/analytics';
import Image from '@/lib/image';
import { useLanguageSwitch } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { ROLES, STATUSES } from './contract';

// Loaded where HMV takes import inquiries (`intake`), and on a review copy (`trial`), where it is simulated.
const ImportTrial = lazy(() => import('./ImportTrial').then(m => ({ default: m.ImportTrial })));

const CHIP = 'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-white px-3.5 py-2 text-[15px] font-medium text-ink transition-colors hover:border-(--tone) has-data-[state=checked]:border-(--tone-ink) has-data-[state=checked]:bg-(--tone-wash) has-data-[state=checked]:text-navy';

function Choice({ name, legend, options, value, error, onChange }) {
  return (
    <div className="grid gap-2.5">
      <h3 id={`import-${name}-legend`} className={H3}>{legend}</h3>
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby={`import-${name}-legend`} className="flex flex-wrap gap-2.5">
        {options.map(([id, label], i) => (
          <label key={id} className={CHIP}>
            <RadioGroupItem value={id} id={i === 0 ? `import-${name}` : undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? `import-${name}-error` : undefined} />
            {label}
          </label>
        ))}
      </RadioGroup>
      {error && <p id={`import-${name}-error`} role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  );
}

/** The points to agree on for one application, as the page's own table and the printed sheet show them. */
const Points = ({ use }) => (
  <dl className="grid border-b border-border">
    {use.spec.map(({ title, text }) => (
      <div key={title} className="grid gap-x-6 gap-y-0.5 border-t border-border py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <dt className="text-[15px] font-semibold text-navy">{title}</dt>
        <dd className="text-[15px] leading-relaxed text-ink-muted">{text}</dd>
      </div>
    ))}
  </dl>
);

/** What the printer gets instead of the page, beside it in the document: only while a product is open. */
function PrintSheet({ c, item, use, role, status }) {
  return createPortal(
    <div data-print-sheet className="hidden bg-white p-8 text-black print:block">
      <style>{'@media print{body>:not([data-print-sheet]){display:none!important}}'}</style>
      <p className="font-bold">HMV AgriTrade</p>
      <h2 className="text-2xl font-bold">{item.name}</h2>
      <p>{use.app}</p>
      <Points use={use} />
      <p className="mt-4">{c.desk.role}: {role === 'supplier' ? c.market.supplier : c.desk.buyer}</p>
      <p>{c.desk.status[role].title}: {status ? c.desk.status[role][status] : '……………'}</p>
      <p className="mt-6 text-sm">{c.desk.paper}</p>
    </div>,
    document.body,
  );
}

function ChooseProduct({ c, photos, dispatch }) {
  return (
    <>
      <p className={TEXT}>{c.desk.chooseText}</p>
      <ul className="grid gap-3">
        {c.items.map(item => {
          const photo = importPhotos[item.photo];
          return (
            <li key={item.id}>
              <button type="button" className={cn(CARD, FOCUS, 'flex w-full items-center gap-4 p-3 text-left hover:border-(--tone)')} onClick={() => dispatch({ type: 'product', keepRole: true, product: item.id, use: item.uses[0].id })}>
                {photos && <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="96px" className="size-20 shrink-0 rounded-xl object-cover" />}
                <span className="flex flex-col gap-0.5">
                  <span className="font-display text-[17px] font-bold text-navy">{item.name}</span>
                  <span className="text-sm leading-snug text-ink-muted">{item.text}</span>
                </span>
                <ArrowRight className="ml-auto size-4.5 shrink-0 text-brand" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ProductDetail({ lang, c, item, state, dispatch, trial, intake, photos }) {
  const { role, status } = state;
  const [missing, setMissing] = useState(false);
  const photo = importPhotos[item.photo];
  const use = item.uses.find(({ id }) => id === state.use) ?? item.uses[0];
  const words = c.desk.status[role];
  const count = (event, also) => track(event, { market: state.market, product: use.id.toLowerCase(), role, locale: lang, ...also });
  const prepare = () => {
    if (status) {
      dispatch({ type: 'form' });
      return;
    }
    flushSync(() => setMissing(true));
    document.getElementById('import-status')?.focus();
  };
  return (
    <>
      {photos && <figure className="grid gap-2">
        <ZoomTrigger image={item.photo} title={c.enlarge} className={cn('overflow-hidden rounded-2xl', FOCUS)}>
          <Image src={photo.src} alt={photo.alt[lang]} width={photo.width} height={photo.height} sizes="(max-width: 639px) 100vw, 560px" className="aspect-[21/9] w-full object-cover" />
        </ZoomTrigger>
        <figcaption className="text-[13px] text-ink-muted">{photo.alt[lang]} · {photo.author} · {photo.licence}</figcaption>
      </figure>}
      <Choice name="use" legend={c.desk.use} options={item.uses.map(({ id, app }) => [id, app])} value={use.id} onChange={next => dispatch({ type: 'use', use: next })} />
      <Points use={use} />
      <Choice name="role" legend={c.desk.role} options={ROLES.map(id => [id, id === 'supplier' ? c.market.supplier : c.desk.buyer])} value={role} onChange={next => dispatch({ type: 'role', role: next })} />
      {/* Another role or application asks again: the group is a new one, with nothing chosen. */}
      <Choice key={`${role}-${use.id}`} name="status" legend={words.title} options={STATUSES.map(id => [id, words[id]])} value={status} error={missing && !status ? c.desk.must : undefined} onChange={next => {
        count('import_status', { status: next.toLowerCase() });
        dispatch({ type: 'status', status: next });
      }} />
      <p className="text-sm leading-relaxed text-ink-muted">{status ? `${c.gmo.items[STATUSES.indexOf(status)].text} ` : ''}{c.desk.note}</p>
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
        {(trial || intake) && <Button type="button" size="pill" onClick={prepare}>{c.desk.prepare[role]}</Button>}
        <Button type="button" variant={trial || intake ? 'outline' : 'default'} size="pill" onClick={() => {
          count('import_print');
          window.print();
        }}>
          <Printer aria-hidden="true" />
          {c.desk.print}
        </Button>
        {!intake && <p className="w-full text-sm text-ink-muted">{c.desk.closed}</p>}
      </div>
      <PrintSheet c={c} item={item} use={use} role={role} status={status} />
    </>
  );
}

/** One product's specifications and the choices of one side of the trade, in a panel at the right of the page. */
export function ImportDialog({ lang, c, state, dispatch, trial, intake, photos, onClose }) {
  const { open, step, product, use, role, status, direct } = state;
  const title = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const { select } = useLanguageSwitch();
  const item = c.items.find(({ id }) => id === product);
  const view = `${step}-${product}`;
  // Each step is read from its title, at the top of the panel.
  useEffect(() => {
    title.current?.focus();
    title.current?.closest('[data-slot=dialog-content]')?.scrollTo(0, 0);
  }, [view]);
  let heading = c.desk.choose[role];
  if (step === 'detail' && item) heading = item.name;
  if (step === 'form') heading = c.desk.prepare[role];
  return (
    <Dialog open={open} onOpenChange={next => !next && onClose()}>
      <DialogContent
        data-brand="agri-trade"
        data-import-dialog
        closeLabel={c.close}
        aria-describedby={undefined}
        onOpenAutoFocus={event => {
          event.preventDefault();
          title.current?.focus();
        }}
        className="top-0 right-0 left-auto h-dvh max-w-[640px] translate-x-0 translate-y-0 content-start gap-6 overflow-y-auto rounded-none border-0 p-5 data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100 sm:max-w-[640px] sm:p-8"
      >
        <div className="flex min-h-11 items-center gap-4 pr-14">
          {!(step === 'detail' && direct) && step !== 'choose' && (
            <Button type="button" variant="link" size="text" className="min-h-11" onClick={() => dispatch({ type: 'back' })}>
              <ArrowLeft aria-hidden="true" />
              {c.desk.back}
            </Button>
          )}
          <Button type="button" variant="link" size="text" lang={lang === 'vi' ? 'en' : 'vi'} className="ml-auto min-h-11" onClick={() => select(lang === 'vi' ? 'en' : 'vi')}>{c.desk.other}</Button>
        </div>
        <div className="grid gap-1.5">
          <p className="text-sm font-semibold text-(--tone-ink)">HMV AgriTrade · {c.market.crumb}</p>
          <DialogTitle ref={title} tabIndex={-1} className={cn(H2, 'outline-none')}>{heading}</DialogTitle>
        </div>
        {trial && <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-300">{c.preview}</p>}
        {step === 'choose' && <ChooseProduct c={c} photos={photos} dispatch={dispatch} />}
        {step === 'detail' && item && <ProductDetail lang={lang} c={c} item={item} state={state} dispatch={dispatch} trial={trial} intake={intake} photos={photos} />}
        {step === 'form' && item && (trial || intake) && (
          <Suspense fallback={null}>
            <ImportTrial lang={lang} c={c} item={item} intake={intake} state={{ market: state.market, use, role, status, draft: state.draft }} onDraft={patch => dispatch({ type: 'draft', patch })} />
          </Suspense>
        )}
      </DialogContent>
    </Dialog>
  );
}
