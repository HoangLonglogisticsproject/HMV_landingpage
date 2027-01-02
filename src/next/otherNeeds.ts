import { isIntakeOpen } from './inquiry/intake';
import { isPageOpen } from './pageOpen';

const GIFTS = '/send-gifts-from-vietnam';
const PARCELS = '/international-parcels';
const STATUS = '/parcel-status';
const IMPORTS = '/ecosystem/agri-trade/imports/us';
const importsOpen = () => isIntakeOpen('import', process.env);

/**
 * The needs the Contact form does not take, each with the page that does (their words: data/contactPage.js `others`): a gift parcel of an
 * individual, any personal parcel from or to Vietnam, and for HMV Global AgriTrade's imports a buyer and a supplier, who do not send the same request. `#supplier` opens the supplier's
 * own first step (features/agri-imports/ImportDesk.jsx). `?from=contact` is recorded with a gift request and a parcel's (ENTRIES of either contract.js).
 *
 * Shown only while its page is open: never a link to a 404. An import also needs its intake, for its page is about sending a request; the
 * gift page has a use of its own without one (what can go, how to pack, a text to keep), and in or out of season it is found from here.
 */
const NEEDS = [
  { id: 'gift', to: `${GIFTS}?from=contact`, isOpen: () => isPageOpen(GIFTS) },
  { id: 'parcels', to: `${PARCELS}?from=contact`, isOpen: () => isPageOpen(PARCELS) },
  { id: 'status', to: STATUS, isOpen: () => isPageOpen(STATUS) },
  { id: 'importBuyer', to: IMPORTS, isOpen: importsOpen },
  { id: 'importSupplier', to: `${IMPORTS}#supplier`, isOpen: importsOpen },
];

export const otherNeeds = () => NEEDS.filter(({ isOpen }) => isOpen()).map(({ id, to }) => ({ id, to }));
