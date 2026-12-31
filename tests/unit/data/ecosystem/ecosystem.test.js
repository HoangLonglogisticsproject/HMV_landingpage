import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CORRIDOR_IDS, ECOSYSTEM_BRAND_IDS, architecture, brandPath, corridorPath } from '@/data/ecosystem/architecture.js';
import { brandMedia } from '@/data/ecosystem/brandMedia.js';
import { ecosystem } from '@/data/ecosystem/ecosystem.js';
import { findArticle } from '@/data/articles/articles.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { recognizeProduct } from '@/features/trade-desk/rules.js';
import { FREIGHT_MARKETS, MARKETS, NEEDS, quotePath } from '@/data/logistics/freight.js';
import { CARGO_FIELDS } from '@/features/route-assessment/validation.js';
import { CATALOGUE_PATH, INDEX_ALIASES, PAGES, PRODUCT_PATHS, SCOPED_CONTENT_PAGES } from '@/i18n/routes.js';

const LANGS = ['en', 'vi'];
const BRAND_IDS = ['agri-trade', 'border-trade', 'sourcing', 'commerce-network'];

/** Every string of a tree, with its path. */
const strings = (node, at = '') =>
  typeof node === 'string' ? [[at, node]] : Object.entries(node ?? {}).flatMap(([k, v]) => (typeof v === 'object' || typeof v === 'string' ? strings(v, `${at}.${k}`) : []));
const brandOf = (lang, id) => ecosystem(lang).brands.find(brand => brand.id === id);
const byDelivery = items => Object.fromEntries(Object.entries(Object.groupBy(items, s => s.delivery)).map(([delivery, list]) => [delivery, list.map(s => s.title)]));

test('one parent brand, four brands in the approved names, positioning and order, each on one URL', () => {
  const a = architecture('en');
  assert.deepEqual(a.brands.map(b => [b.id, b.name, b.positioning, b.path]), [
    ['agri-trade', 'HMV Global AgriTrade', 'Agricultural Products & Raw Materials', '/ecosystem/agri-trade'],
    ['border-trade', 'HMV Global Logistics', 'International Freight, Customs, Transit, Consolidation & Gifts Abroad', '/logistics'],
    ['sourcing', 'HMV Global Sourcing', 'Sourcing & B2B Trade beyond the Catalogue', '/trade-solutions'],
    ['commerce-network', 'HMV Global Commerce Network', 'B2B Cargo & Fulfillment Network for Partner Companies', '/ecosystem/commerce-network'],
  ]);
  // One tagline is confirmed, for the customs speciality of HMV Global Logistics, and it is never translated; the other lines of the
  // design's draft are proposals and stay out until the owner confirms them.
  for (const lang of LANGS) {
    const taglines = ecosystem(lang).brands.flatMap(b => [b.tagline, b.corridor?.tagline]).filter(Boolean);
    assert.deepEqual(taglines, ['Complex Customs. Connected Trade.'], lang);
  }
  // Two brands have their page under /ecosystem; the two others keep the service page they were indexed under.
  assert.deepEqual([ECOSYSTEM_BRAND_IDS, CORRIDOR_IDS], [['agri-trade', 'commerce-network'], a.corridors.map(c => c.id)]);
  assert.deepEqual(a.corridors.map(c => [c.code, c.id]), [['C1', 'us-vietnam'], ['C2', 'vietnam-cambodia-global'], ['C3', 'vietnam-cambodia']]);
});

test('no fifth brand: Logistics & Supply Chain Coordination is the capability the four share', () => {
  for (const lang of LANGS) {
    const { brands, supplyChain } = ecosystem(lang);
    assert.equal(brands.length, 4, lang);
    assert.deepEqual([supplyChain.id, supplyChain.path], ['supply-chain', '/supply-chain']);
    assert.doesNotMatch(supplyChain.name, /HMV/, lang);
    // Its opening is for a customer who wants a quotation (the owner, 2026-12-31): what to send, and no word about how HMV is organised.
    assert.doesNotMatch(supplyChain.title + supplyChain.lead, /HMV Global|brand|thương hiệu/i, lang);
    assert.match(supplyChain.lead, lang === 'en' ? /pickup and delivery points.*weight and volume/ : /điểm nhận, điểm giao.*trọng lượng, thể tích/);
    // Every brand is served by at least one of its steps, and each step names only real brands.
    const served = new Set(supplyChain.steps.flatMap(step => step.brands));
    assert.deepEqual([...served].sort(), [...BRAND_IDS].sort(), lang);
  }
});

test('no other brand name appears, in either language', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings({ ...architecture(lang), copy: ecosystem(lang) })) {
      assert.doesNotMatch(text, /HMV Agri Trade|HMV Trade Services|HMV Supply Chain|HMV Logistics|Commerce Cargo|AgriChain|HMV International Trade|Mekong Gateway|CargoBridge/, `${lang}${at}`);
    }
  }
});

test('the internal pillars map onto the four brands; Strategic Ventures (P05) is in none', () => {
  const a = architecture('en');
  assert.deepEqual(Object.fromEntries(a.brands.map(b => [b.id, b.pillar])), { 'agri-trade': 'P01', 'border-trade': 'P03', sourcing: 'P02', 'commerce-network': 'P04' });
  assert.ok(!JSON.stringify(a).includes('P05'));
});

test('which brand works on which corridor, and each corridor lists exactly the brands that name it', () => {
  const a = architecture('en');
  assert.deepEqual(Object.fromEntries(a.corridors.map(c => [c.id, c.brands])), {
    'us-vietnam': ['agri-trade', 'sourcing'],
    'vietnam-cambodia-global': ['agri-trade', 'sourcing'],
    'vietnam-cambodia': ['border-trade', 'sourcing'],
  });
});

test('every page of the architecture is in the route contract (sitemap, hreflang), each concept on one URL only', () => {
  const paths = ['/ecosystem', ...BRAND_IDS.map(brandPath), brandPath('supply-chain'), '/about/strategic-projects', '/corridors', ...CORRIDOR_IDS.map(corridorPath)];
  for (const path of paths) assert.ok(PAGES.includes(path), path);
  assert.equal(new Set(paths).size, paths.length);
  assert.deepEqual(PAGES.filter(p => /^\/ecosystem(\/|$)/.test(p)), ['/ecosystem', '/ecosystem/agri-trade', '/ecosystem/commerce-network', '/ecosystem/agri-trade/imports/us', CATALOGUE_PATH]);
  // The cargo program's former URL is the brand's, in one redirect; it is no page of its own any more.
  assert.ok(!PAGES.includes('/logistics/commerce-cargo'));
  assert.equal(INDEX_ALIASES['/logistics/commerce-cargo'], brandPath('commerce-network'));
});

test('the copy is complete in English and Vietnamese, and the two languages differ where they should', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) assert.ok(text.trim(), `${lang}${at}`);
  }
  const [en, vi] = LANGS.map(lang => ecosystem(lang));
  assert.equal(strings(en).length, strings(vi).length);
  // Vietnamese is written, not left in English: only names, taglines, codes and terms used as such are the same.
  const SAME = /^(HMV[\w\s–]*|CFS–CFS|Complex Customs\. Connected Trade\.)$/;
  const viStrings = strings(vi);
  strings(en).forEach(([at, text], i) => {
    if (/\.(id|code|brand|delivery|status|to|path|source|mode|pillar|need|brands\.\d|corridors\.\d)$/.test(at) || SAME.test(text)) return;
    assert.notEqual(viStrings[i][1], text, at);
  });
});

test('each brand answers the questions of a landing page: value, customers, problems, services, process, reasons, request', () => {
  for (const lang of LANGS) {
    for (const brand of ecosystem(lang).brands) {
      for (const text of [brand.statement, brand.lead, brand.closing?.text ?? brand.form.lead, brand.cta.label]) assert.ok(text, `${lang} ${brand.id}`);
      for (const part of [brand.audience, brand.problems, brand.scope, brand.why]) assert.ok(part.title && part.items.length >= 3, `${lang} ${brand.id}`);
      assert.ok(brand.process.title, `${lang} ${brand.id}`);
      assert.ok(brandMedia[brand.id].alt(lang), `${lang} ${brand.id}: hero photograph`);
    }
    // The four pages do not repeat each other: no sentence of one brand is another's (names of customer groups, which are
    // labels, and the shared scope items apart).
    const seen = new Map();
    for (const { id, audience, problems, process, why, statement, lead } of ecosystem(lang).brands) {
      for (const text of new Set([statement, lead, ...strings({ problems, process, audience }).map(([, x]) => x), ...why.items.flatMap(x => [x.title, x.text])])) {
        if (text.split(' ').length < 8) continue;
        assert.ok(!seen.has(text), `${lang}: "${text}" on ${seen.get(text)} and ${id}`);
        seen.set(text, id);
      }
    }
  }
});

// How companies are owned or related: not approved for publication.
const OWNERSHIP = /same owner|common owner|sister compan|affiliate|group compan|chủ sở hữu|công ty anh em|công ty liên kết|cùng tập đoàn/i;

test('the pages state no figure, no unsupported claim, no partner or customer name and no tariff rate', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) {
      if (/\.(id|code|brand|delivery|status|to|path|source|mode|pillar|need|brands\.\d|corridors\.\d)$/.test(at)) continue;
      assert.deepEqual(claimsIn(text), [], `${lang}${at}`);
      // A figure is a claim of the claim registry (50+ countries, 1,000+ companies, 24/7, 30 years, 0%): only B2B and 3PL carry digits.
      assert.doesNotMatch(text.replaceAll(/\b(B2B|3PLs?)\b/g, ''), /\d/, `${lang}${at}`);
      // No company is named, and no ownership structure is published: not approved for the site.
      assert.doesNotMatch(text, /hoàng ?long|hoang ?long|thg|cargill|\badm\b|bunge/i, `${lang}${at}`);
      assert.doesNotMatch(text, OWNERSHIP, `${lang}${at}`);
      assert.doesNotMatch(text, /trade house|nhà thương mại/i, `${lang}${at}`);
      // No ownership of a facility or vehicle is asserted, by HMV or by the ecosystem.
      assert.doesNotMatch(text, /\b(our|own|owned|HMV['’]s) (warehouses?|fleet|trucks?|vehicles?)/i, `${lang}${at}`);
      assert.doesNotMatch(text, /\b(our|own|owned|HMV['’]s) (CFS|depots?|facilit|farms?|factor)/i, `${lang}${at}`);
      assert.doesNotMatch(text, /sở hữu (kho|xe|đội xe|cơ sở|nông trại|nhà máy)|(kho|đội xe|xe tải|nông trại|nhà máy) (riêng )?của HMV/i, `${lang}${at}`);
      // No licence, customs-agency status or guaranteed result is claimed.
      assert.doesNotMatch(text, /licensed customs|customs (broker|agent)|\bguarantee|đại lý hải quan|cam kết thông quan|bảo đảm thông quan/i, `${lang}${at}`);
      // The former wording, which presented the ecosystem's own logistics as an outside network.
      assert.doesNotMatch(text, /partner network|mạng lưới đối tác/i, `${lang}${at}`);
    }
  }
});

// Who performs each step: HMV itself, the HMV ecosystem (HMV's integrated logistics operation, which can involve more than one
// legal entity) or an independent partner. A regression lock: a change of classification is a reviewed change of this table.
const CLASSIFICATION = {
  'agri-trade': {
    hmv: ['Raw-material sourcing', 'Quality and specification', 'Trade and export documents', 'U.S. agricultural sourcing for Vietnam'],
    ecosystem: ['Logistics coordination'],
    partner: ['Processing and export packing'],
  },
  'border-trade': {
    hmv: ['Trade documents', 'HS code & import requirements', 'Trade coordination between the two markets'],
    ecosystem: ['Customs formalities', 'Vietnam–Cambodia consolidation', 'Transit through the border gates', 'Warehousing & road transport'],
    partner: ['Ocean and air freight', 'Destination agents'],
  },
  sourcing: {
    hmv: ['Supplier search on request', 'Negotiation & contract coordination', 'HS code & import requirements', 'Trade documentation'],
    ecosystem: ['Customs formalities'],
    partner: ['Suppliers & inspection'],
  },
  'commerce-network': {
    hmv: ['Supplier connections', 'Partnership coordination'],
    ecosystem: ['Multi-SKU consolidation', 'Export customs & documents'],
    partner: ['Warehousing, inventory, pick & pack', 'International LCL legs'],
  },
  'supply-chain': {
    hmv: ['Shipment coordination', 'Trade cost planning'],
    ecosystem: ['Customs formalities', 'Port & inland handovers', 'Warehousing & road transport'],
    partner: ['Sea & air freight', 'Destination agents'],
  },
};

test('each step is classified by who performs it: HMV, the HMV ecosystem or an independent partner', () => {
  const pages = lang => [...ecosystem(lang).brands, ecosystem(lang).supplyChain];
  const [en, vi] = LANGS.map(pages);
  en.forEach((page, i) => {
    assert.deepEqual(byDelivery(page.scope.items), CLASSIFICATION[page.id], page.id);
    assert.deepEqual(vi[i].scope.items.map(s => s.delivery), page.scope.items.map(s => s.delivery), page.id);
  });
  const all = en.flatMap(p => p.scope.items);
  // HMV itself manages trade and coordination; the physical operations are the ecosystem's or a partner's, never HMV's alone.
  for (const s of all.filter(x => x.delivery === 'hmv')) assert.doesNotMatch(s.title, /warehous|truck|transport|consolidat|freight|clearance|LCL|schedule|processing|packing/i);
  // An independent partner is a third party outside the ecosystem: a carrier, an agent, a processor, a laboratory, a warehouse.
  for (const s of all.filter(x => x.delivery === 'partner')) assert.match(s.text, /independent|shipping lines|airlines|local agent/, s.title);
  assert.deepEqual(ecosystem('en').supplyChain.steps.map(step => [step.title, step.delivery]), [
    ['Sourcing & suppliers', 'hmv'], ['Quality & specification', 'hmv'], ['Documents & compliance', 'hmv'], ['Transport & handovers', 'ecosystem'], ['One commercial point of contact', 'hmv'],
  ]);
});

test('the ecosystem note: more than one legal entity, three roles told apart, no ownership and no process claimed', () => {
  const [en, vi] = LANGS.map(lang => ecosystem(lang).labels);
  assert.match(en.ecosystemNote, /can involve more than one legal entity/);
  assert.match(en.ecosystemNote, /The contracting party, the invoicing party and the operating service provider of a service may differ/);
  assert.match(vi.ecosystemNote, /có thể có nhiều pháp nhân tham gia/);
  assert.match(vi.ecosystemNote, /Bên ký hợp đồng, bên xuất hóa đơn và đơn vị vận hành dịch vụ có thể khác nhau/);
  for (const note of [en.ecosystemNote, vi.ecosystemNote]) {
    assert.doesNotMatch(note, OWNERSHIP);
    // The three roles are never merged into one, nor stated as an established procedure.
    assert.doesNotMatch(note, /entity that contracts, invoices and performs|is named in the quotation|ký hợp đồng, xuất hóa đơn và thực hiện|được nêu trong báo giá/i);
  }
  // The ecosystem column claims no operation: services arranged through it (claim register P10).
  assert.deepEqual([en.hmv, en.ecosystem, en.partner], ['By HMV', 'Through the HMV ecosystem', 'With independent partners']);
  assert.deepEqual([vi.hmv, vi.ecosystem, vi.partner], ['HMV trực tiếp thực hiện', 'Qua hệ sinh thái HMV', 'Cùng đối tác độc lập']);
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) assert.doesNotMatch(text, /operated within the HMV ecosystem|do hệ sinh thái HMV tổ chức và vận hành/i, `${lang}${at}`);
  }
});

test('CFS–CFS, port-to-port, warehouse-to-warehouse and door-to-door: four scopes, each defined, never merged', () => {
  const [en, vi] = LANGS.map(lang => ecosystem(lang).supplyChain.modes);
  for (const modes of [en, vi]) {
    assert.equal(modes.items.length, 4);
    assert.equal(new Set(modes.items.map(m => m.text)).size, 4);
    assert.equal(modes.items[0].term, 'CFS–CFS');
  }
  assert.deepEqual(en.items.map(m => m.term), ['CFS–CFS', 'Port-to-port', 'Warehouse-to-warehouse', 'Door-to-door']);
  assert.equal(en.items[0].text, 'LCL cargo is consolidated at origin and deconsolidated at destination. Under a CFS–CFS service, cargo is delivered to the origin CFS and collected from the destination CFS.');
  assert.equal(vi.items[0].text,
    'Hàng LCL được gom tại đầu xuất và tách lô tại đầu nhập. Với dịch vụ CFS–CFS, hàng được giao tại kho CFS đầu xuất và nhận tại kho CFS đầu nhập.');
  assert.match(en.items[1].text, /port of loading to the port of discharge/);
  assert.match(en.items[2].text, /shipper’s warehouse to the consignee’s warehouse/);
  assert.match(en.items[3].text, /shipper’s premises to the consignee’s premises/);
  // LTL is not a CFS–CFS service; CFS–CFS offered only where both ends of the route are confirmed.
  assert.match(en.note, /LTL \(less than truckload\) is road consolidation, as between Vietnam and Cambodia, and is not a CFS–CFS service/);
  assert.match(en.note, /CFS–CFS is offered only where CFS operation at both ends of the route is confirmed/);
  assert.match(vi.note, /LTL .* không phải dịch vụ CFS–CFS\. CFS–CFS chỉ được cung cấp khi khả năng khai thác CFS tại hai đầu tuyến được xác nhận/);
});

test('customs: HMV organises and prepares; who lodges a declaration is never claimed, in either language', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) {
      // Declarations or clearance "carried out" or "performed" by HMV or its ecosystem is not established.
      assert.doesNotMatch(text, /(declarations?|clearance)[^.]*(carried out|performed|lodged) (by|within) (HMV|the HMV ecosystem)/i, `${lang}${at}`);
      assert.doesNotMatch(text, /(khai báo|thông quan)[^.]*do (hệ sinh thái )?HMV[^.]*(thực hiện)/i, `${lang}${at}`);
    }
    // Wherever customs is a step of a scope, the licensed party lodges the declarations.
    for (const page of [...ecosystem(lang).brands, ecosystem(lang).supplyChain]) {
      for (const step of page.scope.items.filter(s => /^(Customs|Thủ tục hải quan|Export customs|Hải quan)/.test(s.title))) {
        assert.match(step.text, lang === 'en' ? /the declarations are lodged by the party licensed to do so/ : /việc khai báo do đơn vị có chức năng thực hiện/, `${lang} ${page.id}`);
      }
    }
  }
});

test('LTL road consolidation is never presented as CFS–CFS: Vietnam–Cambodia is road LTL, its Cambodian side confirmed per shipment', () => {
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const c3 = c.corridors.find(x => x.id === 'vietnam-cambodia');
    // The Vietnam–Cambodia item, by its place in the scope (the same in both languages; its title is checked in English above).
    const consolidation = brandOf(lang, 'border-trade').scope.items[5];
    for (const text of [c3.summary, consolidation.text]) {
      assert.match(text, /LTL|ghép hàng lẻ bằng đường bộ/, lang);
      assert.doesNotMatch(text, /CFS/, lang);
    }
    // The approved wording: road-based LTL for shipments without a dedicated truck; the Cambodian end confirmed per shipment.
    assert.equal(consolidation.text, lang === 'en'
      ? 'HMV arranges road-based LTL consolidation between Vietnam and Cambodia for shipments that do not require a dedicated truck. Pickup, border formalities and delivery arrangements in Cambodia are confirmed for each shipment.'
      : 'HMV tổ chức ghép hàng lẻ bằng đường bộ giữa Việt Nam và Campuchia, phù hợp với những lô hàng chưa đủ một xe riêng. Phương án nhận hàng, cửa khẩu, thủ tục hải quan và giao hàng tại Campuchia được xác nhận theo từng lô.');
    // Outside the four modes and their note, no copy names CFS; no string uses CFS and road LTL as one.
    for (const [at, text] of strings(c)) {
      if (!/\.modes\./.test(at)) assert.doesNotMatch(text, /\bCFS\b/, `${lang}${at}`);
      if (/\bLTL\b|truckload|đường bộ/i.test(text) && /\bCFS\b/.test(text)) assert.match(at, /\.modes\.note$/, `${lang}${at}`);
    }
    // Moc Bai – Bavet is the only crossing named.
    for (const [at, text] of strings(c)) assert.doesNotMatch(text, /Bình Hiệp|Tân Nam|Xa Mát|Tịnh Biên|Lộc Ninh|Hoa Lư|Binh Hiep|Xa Mat|Tinh Bien/, `${lang}${at}`);
  }
});

test('what is in development is shown as such, never as established: the U.S. corridor, its sourcing, HMV Global Commerce Network', () => {
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const scope = [...c.brands, c.supplyChain].flatMap(p => p.scope.items);
    const proposed = [...c.corridors, ...c.brands].filter(x => x.status).map(x => x.id).concat(scope.filter(s => s.status).map(s => s.title));
    assert.deepEqual(proposed, ['us-vietnam', 'commerce-network', lang === 'en' ? 'U.S. agricultural sourcing for Vietnam' : 'Nguồn nông sản Hoa Kỳ cho Việt Nam'], lang);
    assert.ok([c.corridors[0], brandOf(lang, 'commerce-network'), ...scope.filter(s => s.status)].every(x => x.status === 'proposed'));
  }
  const c = ecosystem('en');
  assert.match(c.corridors[0].note, /^No U\.S\. supply source is established yet\./);
  assert.match(c.brands[0].scope.items.find(s => s.status).text, /No U\.S\. supply source is established/);
  assert.match(brandOf('en', 'commerce-network').note, /not yet in commercial operation/);
  assert.match(brandOf('vi', 'commerce-network').note, /chưa đi vào khai thác thương mại/);
  // The long-term direction (data, technology, partners) is stated as a direction, not a service.
  assert.match(c.ecosystemPage.who.direction.text, /not a service on offer today/);
  assert.match(ecosystem('vi').ecosystemPage.who.direction.text, /không phải dịch vụ đang cung cấp/);
});

test('HMV Global Commerce Network serves service companies only: no seller lead, partner-level data, its own aggregate form and no Trade Desk', () => {
  for (const lang of LANGS) {
    const network = brandOf(lang, 'commerce-network');
    // The general logistics form takes free text, where seller details could be kept: the call to action leads to the brand's
    // own form, which labels the contract's fields and the partner's contact, nothing else.
    assert.equal(network.cta.to, '/ecosystem/commerce-network#request');
    assert.deepEqual(Object.keys(network.form.labels), [...CARGO_FIELDS, 'company', 'name', 'email', 'phone']);
    assert.deepEqual(Object.keys(network.form.errors).filter(k => !k.includes('.')), CARGO_FIELDS);
  }
  const network = brandOf('en', 'commerce-network');
  assert.deepEqual(network.audience.items.map(x => x.title), ['Fulfillment companies', 'Dropshipping service providers', 'E-commerce operations companies', 'Logistics and warehouse partners']);
  assert.match(network.audience.note, /^HMV does not sell to, quote or contact individual sellers\./);
  assert.match(network.roles.text, /Warehouses, staff and systems stay with the companies that run them; seller data stays with you\./);
  assert.match(network.why.items[0].text, /HMV keeps no list of your sellers and no personal data of theirs/);
  assert.match(brandOf('vi', 'commerce-network').audience.note, /^HMV không bán, không báo giá và không liên hệ seller cá nhân\./);
});

test('HMV Global Sourcing is not limited to agriculture and hands its agricultural buyers to the HMV Global AgriTrade catalogue', () => {
  const { categories } = brandOf('en', 'sourcing');
  assert.match(categories.text, /^Sourcing is not limited to agriculture\./);
  assert.equal(categories.link.to, CATALOGUE_PATH);
  assert.match(brandOf('vi', 'sourcing').categories.text, /không giới hạn|không chỉ/i);
});

test('freight: only what the owner confirmed: seven markets with the U.S. first, two handover places, transit; no plan, figure or clearance promised', () => {
  assert.deepEqual(FREIGHT_MARKETS, ['us', 'indonesia', 'singapore', 'malaysia', 'taiwan', 'korea', 'canada']);
  assert.ok(FREIGHT_MARKETS.every(id => MARKETS[id]));
  assert.equal(quotePath({ need: 'transit' }), '/contact?service=logistics&need=transit');
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const { freight, modes } = c.supplyChain;
    assert.deepEqual(freight.hubs.map(hub => hub.need), ['sea', 'air', 'transit'], lang);
    assert.ok(freight.hubs.every(hub => NEEDS[hub.need] && hub.caption), lang);
    assert.match(freight.hubs[2].text, /HMV Global Logistics/);
    // Each kind of request that is taken for another has its own way in.
    assert.deepEqual(modes.alike.items.map(item => item.link.to), [quotePath({ need: 'transit', from: 'supply_chain' }), '/logistics/vietnam-cambodia-consolidation#route-assessment', quotePath({ need: 'sea', from: 'supply_chain' })], lang);
    // Long Thanh is a plan; no port, terminal, depot or yard is HMV's own.
    assert.doesNotMatch(JSON.stringify([c, NEEDS, MARKETS]), /Long Th[aà]nh|our (port|depot|terminal|yard|warehouse)|HMV[’']s (port|depot|terminal|yard|warehouse)/i, lang);
    assert.doesNotMatch(JSON.stringify(freight), /\d|guarantee|cleared|đảm bảo|thông quan/i, lang);
  }
});

test('each call to action goes to the intake that takes it: catalogue, sourcing request, logistics inquiry, route assessment', () => {
  const c = ecosystem('en');
  const intake = cta => (cta.desk ? `desk:${cta.mode ?? 'catalog'}` : cta.to);
  assert.deepEqual(Object.fromEntries(c.brands.map(b => [b.id, intake(b.cta)])), {
    'agri-trade': 'desk:catalog',
    'border-trade': '/contact?service=logistics&from=logistics',
    sourcing: 'desk:sourcing',
    'commerce-network': '/ecosystem/commerce-network#request',
  });
  assert.equal(brandOf('en', 'border-trade').secondaryCta.to, '/contact?service=logistics&need=customs&from=logistics');
  assert.equal(c.supplyChain.cta.to, '/contact?service=logistics&from=supply_chain');
  assert.deepEqual(c.corridors.filter(x => x.cta).map(x => [x.id, intake(x.cta)]), [
    ['vietnam-cambodia-global', 'desk:catalog'], ['vietnam-cambodia', '/logistics/vietnam-cambodia-consolidation#route-assessment'],
  ]);
  // The overview pages offer one action per brand, in the brands' order.
  assert.deepEqual(c.intents.map(intake), c.brands.map(b => intake(b.cta)));
  for (const lang of LANGS) {
    const e = ecosystem(lang);
    // The corridor that carries U.S. sourcing in development beside it names the supply its button is for.
    const label = e.corridors.find(x => x.id === 'vietnam-cambodia-global').cta.label;
    assert.equal(label, lang === 'en' ? 'Request Vietnam & Cambodia agricultural supply' : 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia');
    // No button that invites a sourcing request opens the catalogue-only path.
    for (const cta of [...e.brands, ...e.corridors].map(p => p.cta).concat(e.intents).filter(Boolean)) {
      if (/sourcing request|tìm nguồn/i.test(cta.label)) assert.equal(cta.mode, 'sourcing', `${lang}: ${cta.label}`);
    }
  }
});

// The two sentences of C1's notice: what stands for U.S. sourcing, wherever it is mentioned.
const US_NOT_TAKEN = {
  en: 'HMV does not yet take U.S. sourcing requests through this website',
  vi: 'HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này',
};
const US_VERIFY = {
  en: 'Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed',
  vi: 'Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch',
};

test('U.S. sourcing is in development everywhere: never taken, reviewed or quoted, and said the same way as on C1', () => {
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const us = brandOf(lang, 'agri-trade').scope.items.find(s => s.status === 'proposed');
    const c1 = c.corridors.find(x => x.id === 'us-vietnam');
    for (const text of [c1.notice, us.text]) {
      assert.ok(text.includes(US_NOT_TAKEN[lang]), `${lang}: ${text}`);
      assert.ok(text.includes(US_VERIFY[lang]), `${lang}: ${text}`);
    }
    // The target goods are product groups under study, not an established supply.
    assert.match(us.text, lang === 'en' ? /^Product groups under study:/ : /^Nhóm hàng đang nghiên cứu:/);
    assert.match(c1.summary, lang === 'en' ? /^Product groups under study/ : /^Nhóm hàng đang nghiên cứu/);
    assert.equal(c1.goodsTitle, lang === 'en' ? 'Product groups under study' : 'Nhóm hàng đang nghiên cứu');
    // No sentence about the U.S. says a request is taken, reviewed, assessed or quoted. Freight is another matter: the U.S. is the lane HMV
    // quotes first (the owner, 2026-12-30), and those parts speak of a shipment, never of goods HMV sources.
    assert.doesNotMatch(JSON.stringify([c.supplyChain.freight, c.supplyChain.lead, brandOf(lang, 'border-trade').lead]), /sourc|supplier|nguồn hàng|nhà cung cấp/i, lang);
    for (const [at, text] of strings(c).filter(([at]) => !/^\.(supplyChain\.(freight\.|lead$)|brands\.1\.)/.test(at))) {
      for (const sentence of text.split(/(?<=[.:;])\s+/).filter(x => /U\.S\.|Hoa Kỳ|Non-GMO/.test(x))) {
        assert.doesNotMatch(sentence, /request by request|case by case|reviewed|assessed|quot(e|ed|ation)|xem xét|đánh giá|báo giá|theo từng yêu cầu/i, `${lang}${at}: ${sentence}`);
      }
    }
  }
});

test('C1, in development, has no call to action: HMV does not yet take U.S. sourcing requests through the site', () => {
  for (const lang of LANGS) {
    const c1 = ecosystem(lang).corridors.find(x => x.id === 'us-vietnam');
    assert.equal(c1.status, 'proposed');
    assert.equal(c1.cta, undefined, lang);
    // Its notice says what stands, and promises no tool of the roadmap.
    assert.match(c1.notice, lang === 'en'
      ? /^This corridor is in development: HMV does not yet take U\.S\. sourcing requests through this website\. Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed\.$/
      : /^Hành lang này đang trong giai đoạn phát triển: HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này\. Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch\.$/);
    assert.doesNotMatch(c1.notice, /import readiness|trade-desk|trade desk|readiness check/i);
  }
  // Any corridor without an intake that can take its goods is in development, and every action-less corridor says why.
  for (const corridor of ecosystem('en').corridors) assert.ok(corridor.cta || (corridor.status === 'proposed' && corridor.notice), corridor.id);
  // The catalog stays the Product Master's: no U.S. commodity was added to make the desk accept it.
  for (const name of ['soybeans', 'corn', 'đậu nành', 'ngô']) assert.equal(recognizeProduct(name), null, name);
});

test('every link of the copy is a page or an article of the site, in both languages', () => {
  const known = new Set([...PAGES, ...PRODUCT_PATHS, ...SCOPED_CONTENT_PAGES.map(p => p.path)]);
  for (const lang of LANGS) {
    const targets = strings(ecosystem(lang)).filter(([at]) => /\.(to|path)$/.test(at)).map(([, to]) => to.split(/[?#]/)[0]);
    assert.ok(targets.length > 20);
    for (const to of targets) assert.ok(known.has(to) || findArticle(to.replace('/blog/', '')), `${lang}: ${to}`);
  }
});
