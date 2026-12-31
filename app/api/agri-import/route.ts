import { importService } from '@/next/inquiry/agri-import';
import { inquiryResponse } from '@/next/inquiry/http';

// Buyer interest and supplier introductions for HMV Global AgriTrade’s imports (features/agri-imports), off until HMV opens the intake:
// src/next/inquiry/intake.js.
const submit = importService(process.env);

export const POST = (request: Request) => inquiryResponse(request, submit);
