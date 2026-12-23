'use client';
import { createContext, useContext, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// Image preview for server-rendered galleries: the page stays a server component; only the thumbnails
// (`ZoomTrigger`) and the page's own preview markup (`LightboxPreview`) run on the client.
const LightboxContext = createContext(null);

export function Lightbox({ children }) {
  // The image stays while the preview closes, so it fades out with its photograph.
  const [image, setImage] = useState(null);
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({
    image,
    open,
    setOpen,
    show: next => {
      setImage(next);
      setOpen(true);
    },
  }), [image, open]);
  return <LightboxContext.Provider value={value}>{children}</LightboxContext.Provider>;
}

/** A thumbnail that opens the preview: a button, so mouse, Enter and Space all open it. Laid out as the block it wraps. */
export function ZoomTrigger({ image, className, title, children }) {
  const { show } = useContext(LightboxContext);
  const open = event => {
    event.currentTarget.focus(); // Safari does not focus a clicked button; the dialog gives focus back to what had it.
    show(image);
  };
  return (
    <button type="button" className={cn('block w-full text-left', className)} title={title} onClick={open}>
      {children}
    </button>
  );
}

/**
 * The open photograph, whole, on a dark ground, in a modal dialog: Escape, its close button and a click beside it close it, and
 * focus returns to the thumbnail. `children(image)`: the photograph; `label(image)`: the dialog's name.
 */
export function LightboxPreview({ label, closeLabel, children }) {
  const { image, open, setOpen } = useContext(LightboxContext);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-auto max-w-none border-0 bg-transparent p-0 shadow-none sm:max-w-none" overlayClassName="bg-[rgb(0_18_51/.92)]" closeLabel={closeLabel} aria-describedby={undefined}>
        <DialogTitle className="sr-only">{image && label(image)}</DialogTitle>
        {image && children(image)}
      </DialogContent>
    </Dialog>
  );
}
