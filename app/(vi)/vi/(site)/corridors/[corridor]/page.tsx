import { corridorRoute } from '@/next/ecosystemRoutes';

// The three trade corridors (src/next/ecosystemRoutes.tsx).
const route = corridorRoute('vi');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
