import { brandRoute } from '@/next/ecosystemRoutes';

// The brands with their landing page under /ecosystem (src/next/ecosystemRoutes.tsx).
const route = brandRoute('en');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
