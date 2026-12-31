import { importRoute } from '@/next/ecosystemRoutes';

// What HMV Global AgriTrade prepares to import, by market (src/next/ecosystemRoutes.tsx). Prepared, not published: src/next/pageOpen.ts.
const route = importRoute('en');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
