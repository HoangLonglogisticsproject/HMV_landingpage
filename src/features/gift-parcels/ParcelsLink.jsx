'use client';
import { PARCELS_PATH } from '@/i18n/routes';
import { Link, useSearchParams } from '@/lib/navigation';

/**
 * To the page of parcels both ways, with what the visitor has said on this one, always from Vietnam: the country and who they are, which the gift
 * page's address keeps (GiftInquiry.jsx).
 */
export function ParcelsLink({ className, children }) {
  const address = useSearchParams();
  const said = ['to', 'as'].filter(name => address.get(name)).map(name => [name, address.get(name)]);
  return <Link to={`${PARCELS_PATH}?${new URLSearchParams([['from', 'gifts'], ['way', 'out'], ...said])}`} prefetch={false} className={className}>{children}</Link>;
}
