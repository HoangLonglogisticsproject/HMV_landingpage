// The public brand architecture, small enough for the site header: three business lines (HMV Agri Trade, HMV Trade
// Services, HMV Supply Chain) and the three trade corridors the site and every inquiry are organised by, with their names
// and URLs. Commerce Cargo is a program of HMV Supply Chain, not a line or a corridor; Strategic Ventures is in no line and
// no menu. The pages' copy is ecosystem.js.
//
// `pillars`: the internal pillars a line groups (P01 Agriculture & Agro Trade, P02 Global Sourcing & International Trade,
// P03 Supply Chain & Logistics, P04 Commerce Logistics; P05 Strategic Ventures in none). They organise CRM, permissions,
// reporting and lead routing and are never rendered.
import { resolve } from '@/data/localized.js';

const t = (en, vi) => lang => ({ en, vi })[lang];

const LINES = [
  { id: 'agri-trade', pillars: ['P01'], corridors: ['us-vietnam', 'vietnam-cambodia-global'], name: t('HMV Agri Trade', 'HMV Agri Trade') },
  {
    id: 'trade-services',
    pillars: ['P02'],
    corridors: ['us-vietnam', 'vietnam-cambodia-global', 'vietnam-cambodia'],
    name: t('HMV Trade Services', 'HMV Trade Services'),
  },
  { id: 'supply-chain', pillars: ['P03', 'P04'], corridors: ['vietnam-cambodia-global', 'vietnam-cambodia'], name: t('HMV Supply Chain', 'HMV Supply Chain') },
];

const COMMERCE_CARGO = { id: 'commerce-cargo', line: 'supply-chain', pillars: ['P04'], name: t('Commerce Cargo', 'Commerce Cargo') };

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

export const LINE_IDS = LINES.map(line => line.id);
export const CORRIDOR_IDS = CORRIDORS.map(corridor => corridor.id);

/** The English key path of a business line or of the Commerce Cargo program. */
export const linePath = id => (id === COMMERCE_CARGO.id ? `/ecosystem/${COMMERCE_CARGO.line}/${id}` : `/ecosystem/${id}`);
export const corridorPath = id => `/corridors/${id}`;

/** The architecture in `lang`: the lines, Commerce Cargo and the corridors, each corridor with the lines that work on it. */
export const architecture = lang =>
  resolve(
    {
      lines: LINES,
      commerceCargo: COMMERCE_CARGO,
      corridors: CORRIDORS.map(corridor => ({ ...corridor, lines: LINES.filter(line => line.corridors.includes(corridor.id)).map(line => line.id) })),
    },
    lang,
  );
