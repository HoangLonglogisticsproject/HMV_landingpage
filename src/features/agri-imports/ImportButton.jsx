'use client';
import { Button } from '@/components/ui/button';
import { useImportDesk } from './deskContext';

/** Opens the dialog for one side of the trade: `role` buyer or supplier. */
export function ImportButton({ role, children, ...props }) {
  const { openWith } = useImportDesk();
  return <Button type="button" size="pill" onClick={() => openWith({ type: 'partner', role })} {...props}>{children}</Button>;
}
