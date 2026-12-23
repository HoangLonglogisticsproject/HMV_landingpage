import { commerceCargoRoute } from '@/next/ecosystemRoutes';

// The cargo program for fulfillment companies, in development, under Logistics Services (src/next/ecosystemRoutes.tsx).
const route = commerceCargoRoute('vi');
export const metadata = route.metadata;
export default route.Page;
