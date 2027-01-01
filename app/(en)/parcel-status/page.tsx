import { statusRoute } from '@/next/parcelStatus';

// Asking where a parcel is (src/next/parcelStatus.tsx): its own chrome, without the HMV Trade Desk.
const route = statusRoute('en');
export const metadata = route.metadata;
export default route.Page;
