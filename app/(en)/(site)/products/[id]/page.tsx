import { catalogueRoute } from '@/next/ecosystemRoutes';

// A product or a product group of the HMV Global AgriTrade catalogue (src/next/ecosystemRoutes.tsx).
const route = catalogueRoute('en');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
