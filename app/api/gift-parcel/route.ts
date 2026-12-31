import { giftService } from '@/next/inquiry/gift-parcel';
import { inquiryResponse } from '@/next/inquiry/http';

// Gift parcel requests of individuals (features/gift-parcels), off until HMV opens the intake: src/next/inquiry/intake.js.
const submit = giftService(process.env);

export const POST = (request: Request) => inquiryResponse(request, submit);
