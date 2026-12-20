import { lineRoute } from '@/next/ecosystemRoutes';

// The three business lines (src/next/ecosystemRoutes.tsx).
const route = lineRoute('vi');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
