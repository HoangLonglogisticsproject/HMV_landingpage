import { parcelsRoute } from '@/next/parcels/page';

// Parcels of individuals, from Vietnam and to it (src/next/parcels/page.tsx): its own chrome, without the HMV Trade Desk.
const route = parcelsRoute('vi');
export const generateMetadata = route.generateMetadata;
export default route.Page;
