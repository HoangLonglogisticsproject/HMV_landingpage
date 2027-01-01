import { amendResponse, registrationResponse, viewResponse } from '@/next/parcels/service';

// The registration of a parcel (src/next/parcels): on a review copy, into a store of its own that no lead, sheet or channel ever reads.
export const POST = (request: Request) => registrationResponse(request);
/** What the link to a registration shows, to whoever holds its code and its key. */
export const GET = (request: Request) => viewResponse(request);
/** On a review copy alone: what HMV's scale said of the parcel, and the customer's word on the price that followed. */
export const PATCH = (request: Request) => amendResponse(request);
