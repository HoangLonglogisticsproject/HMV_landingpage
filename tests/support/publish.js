import { afterEach } from 'vitest';
import { PAGES } from '@/i18n/routes.js';

const SITE = [...PAGES];
const PREPARED = ['/send-gifts-from-vietnam', '/parcel-status', '/ecosystem/agri-trade/imports/us', '/international-parcels'];
/** Until the end of the test, the only prepared pages that are published are these ones, whichever HMV has published by now. */
export const publish = (...paths) => PAGES.splice(0, Infinity, ...SITE.filter(path => !PREPARED.includes(path)), ...paths);
afterEach(() => void PAGES.splice(0, Infinity, ...SITE));
