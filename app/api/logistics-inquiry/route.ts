import { inquiryResponse } from '@/next/inquiry/http';
import { createGeneralLogisticsService, logisticsAdapterFromEnv } from '@/next/inquiry/route-assessment';

// General logistics inquiries (the Contact page's logistics lane, features/route-assessment/RouteAssessmentForm): JSON body →
// validation (src/features/route-assessment/validation.js, service `general-logistics-inquiry`) → inquiry service → the
// direct Sheets delivery: the sheet and the Telegram channel of the logistics pipeline. Only INQUIRY_DELIVERY=sheets (and the
// local `log` mode) carry it; any other mode answers 503 (logisticsAdapterFromEnv). The service is the server's: a request naming
// another one (the route assessment's included) is refused. Responses: src/next/inquiry/http.js.
const submit = createGeneralLogisticsService(logisticsAdapterFromEnv(process.env));

export const POST = (request: Request) => inquiryResponse(request, submit);
