import { giftRecord, validateGift } from '@/features/gift-parcels/contract';
import { intakeAdapter } from './intake';
import { createInquiryService } from './service';

/** The service behind POST /api/gift-parcel. The lanes and the clock are the server's when the request arrives, whatever the page showed. */
export const giftService = (env, { now = Date.now, config } = {}) =>
  createInquiryService({ adapter: intakeAdapter('gift', env), now: () => new Date(now()), validate: body => validateGift(body, now(), config), record: giftRecord });
