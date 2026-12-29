'use client';
import { useId, useState } from 'react';
import { ArrowDown, ArrowRight, Search } from 'lucide-react';
import { CARD, H3, TEXT_LINK } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { importPhotos } from '@/data/agriImportPhotos';
import Image from '@/lib/image';
import { cn } from '@/lib/utils';
import { useImportDesk } from './deskContext';
import { asksStatus, matches } from './search';

/**
 * The products of the market with their photographs, all shown at once; the search narrows them, with or without accents. A search for Non-GMO
 * or GMO is first answered with what the status means here: the products below it are not certified ones.
 */
export function ImportProducts({ lang }) {
  const { c, photos, openWith } = useImportDesk();
  const [query, setQuery] = useState('');
  const id = useId();
  const shown = c.items.filter(item => matches(item, query));
  return (
    <div className="flex flex-col gap-6">
      <div className="relative w-full max-w-[420px]">
        <label htmlFor={id} className="sr-only">{c.products.search}</label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <Input id={id} type="search" value={query} placeholder={c.products.search} maxLength={60} onChange={e => setQuery(e.target.value)} className="pl-10.5" />
      </div>
      <output className="sr-only">{query && c.products.found(shown.length)}</output>
      {shown.length > 0 && asksStatus(query) && (
        <div data-status-note className={cn(CARD, 'flex max-w-[760px] flex-col items-start gap-1.5 bg-(--tone-wash) p-5')}>
          <p className="font-display text-[17px] font-bold text-navy">{c.gmo.asked.title}</p>
          <p className="text-[15px] leading-relaxed text-ink">{c.gmo.asked.text}</p>
          <a href="#gmo" className={TEXT_LINK}>{c.gmo.meaning}<ArrowDown className="size-4" aria-hidden="true" /></a>
        </div>
      )}
      {shown.length > 0 ? (
        <ul className="grid gap-5 lg:grid-cols-2">
          {shown.map(item => {
            const photo = photos.includes(item.photo) && importPhotos[item.photo];
            return (
              <li key={item.id} data-product={item.id} className={cn(CARD, 'group relative grid overflow-hidden shadow-[0_18px_40px_-30px_rgb(0_41_123/.4)]', photo && 'sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]')}>
                {photo && <Image src={photo.src} alt={photo.alt[lang]} width={photo.width} height={photo.height} sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 58vw, 380px" loading="lazy" decoding="async" className="aspect-[16/10] size-full object-cover sm:aspect-square" />}
                <div className="flex flex-col items-start gap-3 p-5 sm:p-6">
                  <h3 className={cn(H3, 'text-[21px]')}>{item.name}</h3>
                  <ul className="flex list-disc flex-col gap-1 pl-4.5 text-[15px] leading-snug text-ink-muted">{item.uses.map(use => <li key={use.id}>{use.app}</li>)}</ul>
                  <p className="text-[15px] leading-snug font-medium text-ink">{c.gmo.card}</p>
                  <Button type="button" variant="link" size="text" className="mt-auto min-h-11 after:absolute after:inset-0" onClick={() => openWith({ type: 'product', product: item.id, use: item.uses[0].id })}>
                    {c.products.view}
                    <span className="sr-only">: {item.name}</span>
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex flex-wrap items-center gap-x-4 text-ink">
          {c.products.none}
          <Button type="button" variant="link" size="text" className="min-h-11" onClick={() => setQuery('')}>{c.products.clear}</Button>
        </p>
      )}
    </div>
  );
}
