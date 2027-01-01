import { isPageOpen } from '../pageOpen';
import { logisticsAdapterFromEnv } from './route-assessment';
import { createInquiryService } from './service';

// The intakes HMV opens one at a time. Each has its own switch, read on the server only, and works through the direct Google Sheets delivery
// with its lead group's sheet configured: the webhook and the CMS do not know these records. The switch says one of three things:
// - `on`: requests of customers, and only while the page they are made on is published (pageOpen.ts);
// - `test`: only requests of a signed test session (record-type.js), recorded as TEST: HMV checks the sheet and the channel before any
//   customer is let in. The page and Contact stay as they are when it is off;
// - anything else: off. The page shows no form, the Contact page does not lead to it, and the endpoint answers 503 to anyone, an open tab
//   included.
const INTAKES = {
  gift: { variable: 'GIFT_PARCEL_INTAKE', follows: '', sheet: 'consol', page: '/send-gifts-from-vietnam' },
  // Follows the gift intake, whose customers ask it, unless its own variable says otherwise (`off` stops it alone).
  status: { variable: 'PARCEL_STATUS_INTAKE', follows: 'GIFT_PARCEL_INTAKE', sheet: 'consol', page: '/parcel-status' },
  import: { variable: 'AGRI_IMPORT_INTAKE', follows: '', sheet: 'leads', page: '/ecosystem/agri-trade/imports/us' },
};

/**
 * A Vercel Preview (any deployment that is not Production) never reaches the sheets, the channels or the lanes of these intakes, whatever
 * variables it was given: a branch under review takes no request.
 */
export const isPreview = env => Boolean(env.VERCEL_ENV) && env.VERCEL_ENV !== 'production';

/** @typedef {'gift' | 'status' | 'import'} Intake @typedef {Record<string, string | undefined>} Env */

/** What the switch of one intake allows here. @param {Intake} name @param {Env} env @returns {'on' | 'test' | 'off'} */
export function intakeMode(name, env) {
  const { variable, follows, page } = INTAKES[name];
  if (isPreview(env)) return 'off';
  const said = env[variable] || env[follows];
  if (said === 'on' && isPageOpen(page, env)) return 'on';
  return said === 'test' ? 'test' : 'off';
}

/** The delivery adapter of one intake, or null while it is off. @param {Intake} name @param {Env} env */
export function intakeAdapter(name, env) {
  const adapter = intakeMode(name, env) === 'off' ? null : logisticsAdapterFromEnv(env);
  return adapter?.has?.(INTAKES[name].sheet) === false ? null : adapter;
}

/** Whether customers can send a request: what the page and Contact follow. @param {Intake} name @param {Env} env */
export const isIntakeOpen = (name, env) => intakeMode(name, env) === 'on' && intakeAdapter(name, env) !== null;

/** The service of one intake's endpoint (service.js), with its own `validate` and `record`. @param {Intake} name @param {Env} env @param {object} options */
export function intakeService(name, env, options) {
  const submit = createInquiryService({ ...options, adapter: intakeAdapter(name, env) });
  const testing = intakeMode(name, env) === 'test';
  return async (input, context = {}) => (testing && context.recordType !== 'TEST' ? { status: 'unavailable' } : submit(input, context));
}
