import { lineRoute } from '@/next/ecosystemRoutes';

// The business line with its page under /ecosystem (src/next/ecosystemRoutes.tsx).
const route = lineRoute('vi');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
