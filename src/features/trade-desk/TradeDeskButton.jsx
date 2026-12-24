'use client';
import { Button } from '@/components/ui/button';
import { openTradeDesk } from './open';

// A call to action that opens the HMV Trade Desk; usable from server-rendered pages.
export function TradeDeskButton({ product, source, segment, mode, children, ...props }) {
  const open = event => {
    event.currentTarget.focus(); // Safari does not focus a clicked button; the dialog gives focus back to what had it.
    openTradeDesk({ product, source, segment, mode });
  };
  return (
    <Button type="button" {...props} onClick={open}>
      {children}
    </Button>
  );
}
