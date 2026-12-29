import { isIntakeOpen } from './inquiry/intake';

/**
 * The needs the Contact form does not take, each with the page that does (their words: data/contactPage.js `others`): a gift parcel of an
 * individual, and for HMV AgriTrade's imports a buyer and a supplier, who do not send the same request. `#supplier` opens the supplier's
 * own first step (features/agri-imports/ImportDesk.jsx).
 */
const NEEDS = [
  { id: 'gift', to: '/send-gifts-from-vietnam', intake: 'gift' },
  { id: 'importBuyer', to: '/ecosystem/agri-trade/imports/us', intake: 'import' },
  { id: 'importSupplier', to: '/ecosystem/agri-trade/imports/us#supplier', intake: 'import' },
] as const;

/** Shown only while that page is open and takes requests: never a link to a 404, nor to a page where nothing can be sent. */
export const otherNeeds = () => NEEDS.filter(({ intake }) => isIntakeOpen(intake, process.env));
