import { deliveryAdapterFromEnv } from '@/next/inquiry/adapters';
import { inquiryResponse } from '@/next/inquiry/http';
import { createGeneralLogisticsService } from '@/next/inquiry/route-assessment';

// General logistics inquiries (the Contact page's logistics lane, views/consolidation/RouteAssessmentForm): JSON body →
// validation (src/features/route-assessment/validation.js, service `general-logistics-inquiry`) → inquiry service → the
// delivery adapter every inquiry uses; the sheet and the Telegram channel of the logistics pipeline. The service is the
// server's: a request naming another one (the route assessment's included) is refused. Responses: src/next/inquiry/http.js.
const submit = createGeneralLogisticsService(deliveryAdapterFromEnv(process.env));

export const POST = (request: Request) => inquiryResponse(request, submit);
