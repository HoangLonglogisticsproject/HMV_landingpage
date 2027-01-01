import { giftRecord, validateGift } from '@/features/gift-parcels/contract';
import { SHORT, requestRecord, validateRequest } from '@/features/gift-parcels/request';
import { LANES } from '@/data/logistics/giftSeason';
import { intakeMode, intakeService } from './intake';
import { SENDING_MS, giftLanes } from './laneBoard';

/**
 * For HMV's own check of the intake (`test`: intake.js), no customer involved, outside the season: every lane as if confirmed, but Canada,
 * which waits for its schedule, so that a request for advice can be checked too.
 */
const TRIED = {
  season: { on: false, endsAt: '' },
  lanes: Object.fromEntries(Object.keys(LANES).map(id => [id, { status: id === 'CA' ? 'pending' : 'open', cutoff: null, yearRound: id !== 'CA', waitlist: false, updatedBy: 'test', updatedAt: '2026-12-01T00:00:00+07:00' }])),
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
    return (body?.form === SHORT ? validateRequest : validateGift)(body, now(), at);
  };
  const record = (value, meta) => (value.form === SHORT ? requestRecord : giftRecord)(value, meta);
  return intakeService('gift', env, { now: () => new Date(now()), validate, record });
}
