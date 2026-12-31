'use client';
import { Button } from '@/components/ui/button';
import { useImportDesk } from './deskContext';

/** Opens the dialog for one side of the trade, `role` buyer or supplier, and says what can be done there now. */
export function ImportButton({ role, ...props }) {
  const { c, opens, openWith } = useImportDesk();
  return <Button type="button" size="pill" onClick={() => openWith({ type: 'partner', role })} {...props}>{c.market.action[opens ? 'open' : 'closed'][role]}</Button>;
}
