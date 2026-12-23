import { Badge } from '@/components/ui/badge';

/** "In development": what is proposed, never shown as established. */
export function StatusBadge({ children }) {
  return <Badge data-status="proposed" className="border-amber-300 bg-amber-50 text-amber-800">{children}</Badge>;
}
