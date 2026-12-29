import { giftsRoute } from '@/next/gifts';

// Gift parcels for individuals (src/next/gifts.tsx): its own chrome, without the HMV Trade Desk.
const route = giftsRoute('en');
export const generateMetadata = route.generateMetadata;
export default route.Page;
