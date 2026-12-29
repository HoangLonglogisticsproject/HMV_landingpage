import { logisticsAdapterFromEnv } from './route-assessment';

// The intakes HMV opens one at a time. Each has its own switch, read on the server only and off unless it is exactly `on`, and works through
// the direct Google Sheets delivery with its lead group's sheet configured: the webhook and the CMS do not know these records.
// Off, the page shows no form, the Contact page does not lead to it, and the endpoint answers 503 to anyone, an open tab included.
const INTAKES = {
  gift: { variable: 'GIFT_PARCEL_INTAKE', sheet: 'consol' },
  import: { variable: 'AGRI_IMPORT_INTAKE', sheet: 'leads' },
};

/** The delivery adapter of one intake, or null while it is off. @param {'gift' | 'import'} name @param {Record<string, string | undefined>} env */
export function intakeAdapter(name, env) {
  const { variable, sheet } = INTAKES[name];
  const adapter = env[variable] === 'on' ? logisticsAdapterFromEnv(env) : null;
  return adapter?.has?.(sheet) === false ? null : adapter;
}

/** @param {'gift' | 'import'} name @param {Record<string, string | undefined>} env */
export const isIntakeOpen = (name, env) => intakeAdapter(name, env) !== null;
