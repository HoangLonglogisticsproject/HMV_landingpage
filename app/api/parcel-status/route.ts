import { inquiryResponse } from '@/next/inquiry/http';
import { statusService } from '@/next/inquiry/parcel-status';

// Where is my parcel (features/parcel-status): a question for HMV's logistics team, open with the gift intake (src/next/inquiry/intake.js).
const submit = statusService(process.env);

export const POST = (request: Request) => inquiryResponse(request, submit);
