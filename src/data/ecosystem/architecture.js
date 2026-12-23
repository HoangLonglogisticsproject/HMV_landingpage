// HMV Global's business architecture, small enough for the site header: three business lines, the integrated supply-chain
// capability that connects them (not a line, and not logistics under another name), the cargo program for fulfillment
// companies (a program of Logistics Services, in development), and the three trade corridors. Names are descriptive
// labels, not brand names: the owner has not approved line names yet. Each line lives on one URL, an indexed page where
// one already served that intent (/trade-solutions, /logistics), so no concept has two pages. Strategic Projects (wind
// energy) are in no line and no menu. The pages' copy is ecosystem.js.
//
// `pillars`: the internal pillars a line groups (P01 Agriculture & Agro Trade, P02 Global Sourcing & International Trade,
// P03 Supply Chain & Logistics, P04 Commerce Logistics; P05 Strategic Ventures in none). They organise CRM, permissions,
// reporting and lead routing and are never rendered.
import { resolve } from '@/data/localized.js';

const t = (en, vi) => lang => ({ en, vi })[lang];

const LINES = [
  {
    id: 'agri-trade',
    path: '/ecosystem/agri-trade',
    pillars: ['P01'],
    corridors: ['us-vietnam', 'vietnam-cambodia-global'],
    name: t('Agricultural Trade', 'Thương mại nông sản'),
  },
  {
    id: 'sourcing-trade',
    path: '/trade-solutions',
    pillars: ['P02'],
    corridors: ['us-vietnam', 'vietnam-cambodia-global', 'vietnam-cambodia'],
    name: t('Sourcing & International Trade', 'Tìm nguồn & Thương mại quốc tế'),
  },
  {
    id: 'logistics',
    path: '/logistics',
    pillars: ['P03'],
    corridors: ['vietnam-cambodia-global', 'vietnam-cambodia'],
    name: t('Logistics Services', 'Dịch vụ logistics'),
  },
];

const COMMERCE_CARGO = {
  id: 'commerce-cargo',
  line: 'logistics',
  path: '/logistics/commerce-cargo',
  pillars: ['P04'],
  name: t('Cargo program for fulfillment companies', 'Chương trình cargo cho doanh nghiệp fulfillment'),
};

/** The capability that connects the lines: one commercial point of contact from sourcing to delivery. */
const SUPPLY_CHAIN = { id: 'supply-chain', path: '/supply-chain', name: t('Integrated Supply Chain', 'Chuỗi cung ứng tích hợp') };

const CORRIDORS = [
  { id: 'us-vietnam', code: 'C1', name: t('U.S. – Vietnam', 'Hoa Kỳ – Việt Nam'), route: t('U.S. → Vietnam', 'Hoa Kỳ → Việt Nam') },
  {
    id: 'vietnam-cambodia-global',
    code: 'C2',
    name: t('Vietnam & Cambodia – Global', 'Việt Nam & Campuchia – Toàn cầu'),
    route: t('Vietnam & Cambodia → Global', 'Việt Nam & Campuchia → Toàn cầu'),
  },
  { id: 'vietnam-cambodia', code: 'C3', name: t('Vietnam – Cambodia', 'Việt Nam – Campuchia'), route: t('Vietnam ↔ Cambodia', 'Việt Nam ↔ Campuchia') },
];

const PATHS = Object.fromEntries([...LINES, COMMERCE_CARGO, SUPPLY_CHAIN].map(entry => [entry.id, entry.path]));

/** The lines whose page is the business-line page under /ecosystem (the others are their service pages). */
export const LINE_IDS = LINES.filter(line => line.path.startsWith('/ecosystem/')).map(line => line.id);
export const CORRIDOR_IDS = CORRIDORS.map(corridor => corridor.id);

/** The English key path of a business line, the cargo program or the supply-chain capability. */
export const linePath = id => PATHS[id];
export const corridorPath = id => `/corridors/${id}`;

/** The architecture in `lang`: the lines, the cargo program, the capability and the corridors (each with its lines). */
export const architecture = lang =>
  resolve(
    {
      lines: LINES,
      commerceCargo: COMMERCE_CARGO,
      supplyChain: SUPPLY_CHAIN,
      corridors: CORRIDORS.map(corridor => ({ ...corridor, lines: LINES.filter(line => line.corridors.includes(corridor.id)).map(line => line.id) })),
    },
    lang,
  );
