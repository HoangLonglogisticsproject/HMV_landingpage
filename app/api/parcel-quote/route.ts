import { quoteResponse } from '@/next/parcels/service';

/** A price for a parcel, or what HMV has to look at first (src/next/parcels). Nobody has to say who they are. */
export const POST = (request: Request) => quoteResponse(request);
