import { commerceCargoRoute } from '@/next/ecosystemRoutes';

// Commerce Cargo, a program of HMV Supply Chain (src/next/ecosystemRoutes.tsx).
const route = commerceCargoRoute('en');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const metadata = route.metadata;
export default route.Page;
