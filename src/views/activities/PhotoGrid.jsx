'use client';
import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { FOCUS } from '@/components/common/pageClasses';
import Image from '@/lib/image';
import { cn } from '@/lib/utils';

/** Photographs under their captions; each opens full size in a dialog. `items`: [{ src, width, height, label }]. */
export function PhotoGrid({ items, note, closeLabel, eager = 0 }) {
  // The photograph stays while its dialog closes.
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const show = (event, photo) => {
    event.currentTarget.focus(); // Safari does not focus a clicked button; the dialog gives focus back to what had it.
    setSelected(photo);
    setOpen(true);
  };
  return (
    <>
      <ul className="activity-grid grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((photo, i) => (
          <li key={photo.src}>
            <figure className="flex flex-col gap-3">
              <button type="button" onClick={event => show(event, photo)} aria-label={`${photo.label} ${i + 1}`} className={cn('activity-photo group cursor-zoom-in overflow-hidden rounded-2xl bg-sky-deep', FOCUS)}>
                <Image
                  src={photo.src}
                  alt={photo.label}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 46vw, 372px"
                  loading={i < eager ? 'eager' : 'lazy'}
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </button>
              <figcaption className="text-[15px] leading-snug text-ink">{photo.label}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="photo-dialog" closeLabel={closeLabel}>
          <DialogTitle>{selected?.label}</DialogTitle>
          <DialogDescription>{note}</DialogDescription>
          {/* A plain <img>: next/image's width and height attributes change how the dialog sizes it (measured: up to
              5% larger). These sources are the original photographs (at most 1600 px), served as they are. */}
          {selected && <img src={selected.src} alt={selected.label} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
