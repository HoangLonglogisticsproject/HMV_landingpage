import { giftRecord, validateGift } from '@/features/gift-parcels/contract';
import { LANES } from '@/data/logistics/giftSeason';
import { intakeMode, intakeService } from './intake';
import { SENDING_MS, giftLanes } from './laneBoard';

/** For HMV's own check of the intake (`test`: intake.js), no customer involved: every lane as if confirmed, outside the season. */
const TRIED = {
  season: { on: false, endsAt: '' },
  lanes: Object.fromEntries(Object.keys(LANES).map(id => [id, { status: 'open', cutoff: null, yearRound: true, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-01T00:00:00+07:00' }])),
};

/**
 * The service behind POST /api/gift-parcel. The lanes and the clock are the server's when the request arrives, whatever the page showed;
 * `lanes`: what operations say of each lane now (laneBoard.js), asked for only while customers' requests are taken.
 */
export function giftService(env, { now = Date.now, config, lanes = giftLanes } = {}) {
  const mode = intakeMode('gift', env);
  const situation = async () => {
    if (mode === 'test') return TRIED;
    return mode === 'on' ? { lanes: await lanes(SENDING_MS) } : undefined;
  };
  const validate = async body => {
    const at = config ?? await situation();
    return validateGift(body, now(), at);
  };
  return intakeService('gift', env, { now: () => new Date(now()), validate, record: giftRecord });
}
