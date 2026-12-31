import { inquiryResponse } from '@/next/inquiry/http';
import { createCommerceCargoService, logisticsAdapterFromEnv } from '@/next/inquiry/route-assessment';

// Assessment requests of fulfillment companies to HMV Global Commerce Network (/ecosystem/commerce-network): JSON body → validation
// (src/features/route-assessment/validation.js, service `commerce-cargo-assessment`: aggregated volumes and controlled choices
// only, any other key refused) → inquiry service → the logistics sheet and channel, through the general logistics inquiry's
// delivery modes (direct Sheets, or `log` outside production; any other mode answers 503). Responses: src/next/inquiry/http.js.
const submit = createCommerceCargoService(logisticsAdapterFromEnv(process.env));

export const POST = (request: Request) => inquiryResponse(request, submit);
