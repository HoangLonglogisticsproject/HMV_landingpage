import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CORRIDOR_IDS, LINE_IDS, architecture, corridorPath, linePath } from '@/data/ecosystem/architecture.js';
import { ecosystem } from '@/data/ecosystem/ecosystem.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { recognizeProduct } from '@/features/trade-desk/rules.js';
import { CARGO_FIELDS } from '@/features/route-assessment/validation.js';
import { PAGES, PRODUCT_PATHS } from '@/i18n/routes.js';

const LANGS = ['en', 'vi'];

/** Every string of a tree, with its path. */
const strings = (node, at = '') =>
  typeof node === 'string' ? [[at, node]] : Object.entries(node ?? {}).flatMap(([k, v]) => (typeof v === 'object' || typeof v === 'string' ? strings(v, `${at}.${k}`) : []));

test('three business lines, each on one URL; the cargo program under Logistics Services; the supply chain a capability', () => {
  const a = architecture('en');
  assert.deepEqual(a.lines.map(l => [l.id, l.name, l.path]), [
    ['agri-trade', 'Agricultural Trade', '/ecosystem/agri-trade'],
    ['sourcing-trade', 'Sourcing & International Trade', '/trade-solutions'],
    ['logistics', 'Logistics Services', '/logistics'],
  ]);
  assert.deepEqual(architecture('vi').lines.map(l => l.name), ['Thương mại nông sản', 'Tìm nguồn & Thương mại quốc tế', 'Dịch vụ logistics']);
  assert.deepEqual([a.commerceCargo.id, a.commerceCargo.line, a.commerceCargo.path], ['commerce-cargo', 'logistics', '/logistics/commerce-cargo']);
  // The integrated supply chain connects the lines: a capability on its own page, never a fourth line.
  assert.deepEqual([a.supplyChain.id, a.supplyChain.path], ['supply-chain', '/supply-chain']);
  assert.ok(!a.lines.some(l => l.id === 'supply-chain'));
  assert.deepEqual(a.corridors.map(c => [c.code, c.id]), [['C1', 'us-vietnam'], ['C2', 'vietnam-cambodia-global'], ['C3', 'vietnam-cambodia']]);
  // Only Agricultural Trade has its page under /ecosystem: the two other lines are their indexed service pages.
  assert.deepEqual([LINE_IDS, CORRIDOR_IDS], [['agri-trade'], a.corridors.map(c => c.id)]);
});

test('the line names are descriptive labels: no brand name the owner has not approved, in either language', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings({ ...architecture(lang), copy: ecosystem(lang) })) {
      assert.doesNotMatch(text, /HMV Agri Trade|HMV Trade Services|HMV Supply Chain|Commerce Cargo|AgriChain|HMV International Trade|HMV Global Logistics|Mekong Gateway|CargoBridge/, `${lang}${at}`);
    }
  }
});

test('the five internal pillars map onto the three lines and the program; Strategic Ventures (P05) is in none', () => {
  const a = architecture('en');
  assert.deepEqual(Object.fromEntries(a.lines.map(l => [l.id, l.pillars])), { 'agri-trade': ['P01'], 'sourcing-trade': ['P02'], logistics: ['P03'] });
  assert.deepEqual(a.commerceCargo.pillars, ['P04']);
  assert.ok(!JSON.stringify(a).includes('P05'));
});

test('which line works on which corridor, and each corridor lists exactly the lines that name it', () => {
  const a = architecture('en');
  assert.deepEqual(Object.fromEntries(a.corridors.map(c => [c.id, c.lines])), {
    'us-vietnam': ['agri-trade', 'sourcing-trade'],
    'vietnam-cambodia-global': ['agri-trade', 'sourcing-trade', 'logistics'],
    'vietnam-cambodia': ['sourcing-trade', 'logistics'],
  });
});

test('every page of the architecture is in the route contract (sitemap, hreflang), each concept on one URL only', () => {
  const a = architecture('en');
  const paths = ['/ecosystem', ...a.lines.map(l => l.path), a.commerceCargo.path, a.supplyChain.path, '/about/strategic-projects', '/corridors', ...CORRIDOR_IDS.map(corridorPath)];
  for (const path of paths) assert.ok(PAGES.includes(path), path);
  assert.equal(new Set(paths).size, paths.length);
  // No business line or program page left under /ecosystem besides Agricultural Trade (PR #59's line pages are gone).
  assert.deepEqual(PAGES.filter(p => /^\/ecosystem(\/|$)/.test(p)), ['/ecosystem', '/ecosystem/agri-trade']);
  for (const gone of ['/ecosystem/trade-services', '/ecosystem/supply-chain', '/ecosystem/supply-chain/commerce-cargo']) assert.ok(!PAGES.includes(gone), gone);
  assert.deepEqual(['agri-trade', 'sourcing-trade', 'logistics', 'commerce-cargo', 'supply-chain'].map(linePath),
    ['/ecosystem/agri-trade', '/trade-solutions', '/logistics', '/logistics/commerce-cargo', '/supply-chain']);
});

test('the copy is complete in English and Vietnamese, and the two languages differ where they should', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) assert.ok(text.trim(), `${lang}${at}`);
  }
  const [en, vi] = LANGS.map(lang => ecosystem(lang));
  assert.notEqual(en.lines[0].lead, vi.lines[0].lead);
  assert.equal(strings(en).length, strings(vi).length);
});

// How companies are owned or related: not approved for publication.
const OWNERSHIP = /same owner|common owner|sister compan|affiliate|group compan|chủ sở hữu|công ty anh em|công ty liên kết|cùng tập đoàn/i;

test('the pages state no figure, no unsupported claim, no partner or customer name and no tariff rate', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) {
      if (/\.(id|code|line|delivery|status|to|path|source|mode|pillars\.\d|lines\.\d|corridors\.\d)$/.test(at)) continue;
      assert.deepEqual(claimsIn(text), [], `${lang}${at}`);
      // A figure is a claim of the claim registry (50+ countries, 1,000+ companies, 24/7, 30 years, 0%): only B2B and 3PL carry digits.
      assert.doesNotMatch(text.replaceAll(/\b(B2B|3PLs?)\b/g, ''), /\d/, `${lang}${at}`);
      // No company is named, and no ownership structure is published: not approved for the site.
      assert.doesNotMatch(text, /hoàng ?long|hoang ?long|thg|cargill|\badm\b|bunge/i, `${lang}${at}`);
      assert.doesNotMatch(text, OWNERSHIP, `${lang}${at}`);
      // "Trade house" is no settled brand position: the brand architecture is under review.
      assert.doesNotMatch(text, /trade house|nhà thương mại/i, `${lang}${at}`);
      // No ownership of a facility or vehicle is asserted, by HMV or by the ecosystem.
      assert.doesNotMatch(text, /\b(our|own|owned|HMV['’]s) (warehouses?|fleet|trucks?|vehicles?|CFS|depots?|facilit)/i, `${lang}${at}`);
      assert.doesNotMatch(text, /sở hữu (kho|xe|đội xe|cơ sở)|(kho|đội xe|xe tải) (riêng )?của HMV/i, `${lang}${at}`);
      // The former wording, which presented the ecosystem's own logistics as an outside network.
      assert.doesNotMatch(text, /partner network|mạng lưới đối tác/i, `${lang}${at}`);
    }
  }
});

// Who performs each step: HMV itself, the HMV ecosystem (HMV's integrated logistics operation, which can involve more than one
// legal entity) or an independent partner. A regression lock: a change of classification is a reviewed change of this table.
const CLASSIFICATION = {
  'agri-trade': {
    hmv: ['Vietnam & Cambodia agricultural sourcing', 'Specifications agreed with the buyer', 'U.S. agricultural sourcing for Vietnam'],
    partner: ['Processing and export packing'],
  },
  'sourcing-trade': {
    hmv: ['Sourcing on request', 'Negotiation & contract coordination', 'HS code & import requirements', 'Trade documentation'],
    ecosystem: ['Customs clearance & cross-border handover'],
    partner: ['Suppliers & inspection'],
  },
  logistics: {
    hmv: ['Shipment coordination'],
    ecosystem: ['Customs & trade facilitation', 'Vietnam–Cambodia consolidation', 'Warehousing & road transport'],
    partner: ['Sea & air freight', 'Destination agents'],
  },
  'commerce-cargo': {
    ecosystem: ['Multi-SKU consolidation', 'Export customs & documents', 'A regular schedule'],
    partner: ['International LCL legs'],
  },
};

test('each step is classified by who performs it: HMV, the HMV ecosystem or an independent partner', () => {
  for (const lang of LANGS) {
    for (const page of [...ecosystem(lang).lines, ecosystem(lang).commerceCargo]) {
      assert.ok(page.scope.every(s => ['hmv', 'ecosystem', 'partner'].includes(s.delivery)), `${lang} ${page.id}`);
    }
  }
  const c = ecosystem('en');
  for (const page of [...c.lines, c.commerceCargo]) {
    const titles = Object.fromEntries(Object.entries(Object.groupBy(page.scope, s => s.delivery)).map(([delivery, items]) => [delivery, items.map(s => s.title)]));
    assert.deepEqual(titles, CLASSIFICATION[page.id], page.id);
  }
  const all = [...c.lines, c.commerceCargo].flatMap(p => p.scope);
  // HMV itself manages trade and coordination; the logistics operations are the ecosystem's or a partner's, never HMV's alone.
  for (const s of all.filter(x => x.delivery === 'hmv')) assert.doesNotMatch(s.title, /warehous|truck|transport|consolidat|freight|clearance|LCL|schedule|processing|packing/i);
  // An independent partner is a third party outside the ecosystem: a carrier, an agent, a processor, a laboratory.
  for (const s of all.filter(x => x.delivery === 'partner')) assert.match(s.text, /independent|shipping lines|airlines|local agent/, s.title);
  // The supply chain's steps, by who performs them; each names only real lines.
  assert.deepEqual(c.supplyChain.steps.map(step => [step.title, step.delivery]), [
    ['Sourcing & suppliers', 'hmv'], ['Quality & specification', 'hmv'], ['Documents & compliance', 'hmv'], ['Logistics coordination', 'ecosystem'], ['One commercial point of contact', 'hmv'],
  ]);
  for (const step of c.supplyChain.steps) for (const id of step.lines) assert.ok(c.lines.some(l => l.id === id), id);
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
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const supply = c.lines.find(l => l.id === 'logistics');
    assert.equal(supply.modes.items.length, 4);
    assert.equal(new Set(supply.modes.items.map(m => m.text)).size, 4, lang);
    assert.equal(supply.modes.items[0].term, 'CFS–CFS');
  }
  const supply = ecosystem('en').lines.find(l => l.id === 'logistics');
  const en = supply.modes.items;
  assert.deepEqual(en.map(m => m.term), ['CFS–CFS', 'Port-to-port', 'Warehouse-to-warehouse', 'Door-to-door']);
  assert.equal(en[0].text, 'LCL cargo is consolidated at origin and deconsolidated at destination. Under a CFS–CFS service, cargo is delivered to the origin CFS and collected from the destination CFS.');
  assert.equal(ecosystem('vi').lines.find(l => l.id === 'logistics').modes.items[0].text,
    'Hàng LCL được gom tại đầu xuất và tách lô tại đầu nhập. Với dịch vụ CFS–CFS, hàng được giao tại kho CFS đầu xuất và nhận tại kho CFS đầu nhập.');
  assert.match(en[1].text, /port of loading to the port of discharge/);
  assert.match(en[2].text, /shipper’s warehouse to the consignee’s warehouse/);
  assert.match(en[3].text, /shipper’s premises to the consignee’s premises/);
  // LTL is not a CFS–CFS service; CFS–CFS offered only where both ends of the route are confirmed.
  assert.match(supply.modes.note, /LTL \(less than truckload\) is road consolidation, as between Vietnam and Cambodia, and is not a CFS–CFS service/);
  assert.match(supply.modes.note, /CFS–CFS is offered only where CFS operation at both ends of the route is confirmed/);
  assert.match(ecosystem('vi').lines.find(l => l.id === 'logistics').modes.note, /LTL .* không phải dịch vụ CFS–CFS\. CFS–CFS chỉ được cung cấp khi khả năng khai thác CFS tại hai đầu tuyến được xác nhận/);
});

test('customs: HMV organises and prepares; who lodges a declaration is never claimed, in either language', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) {
      // Declarations or clearance "carried out" or "performed" by HMV or its ecosystem is not established.
      assert.doesNotMatch(text, /(declarations?|clearance)[^.]*(carried out|performed|lodged) (by|within) (HMV|the HMV ecosystem)/i, `${lang}${at}`);
      assert.doesNotMatch(text, /(khai báo|thông quan)[^.]*do (hệ sinh thái )?HMV[^.]*(thực hiện)/i, `${lang}${at}`);
    }
  }
  const lines = ecosystem('en').lines;
  assert.match(lines.find(l => l.id === 'sourcing-trade').scope.find(s => s.delivery === 'ecosystem').text, /the declarations are lodged by the party licensed to do so/);
  assert.match(lines.find(l => l.id === 'logistics').scope.find(s => s.title === 'Customs & trade facilitation').text, /the declarations are lodged by the party licensed to do so/);
});

test('LTL road consolidation is never presented as CFS–CFS: Vietnam–Cambodia is road LTL, its Cambodian side confirmed per shipment', () => {
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const c3 = c.corridors.find(x => x.id === 'vietnam-cambodia');
    // The Vietnam–Cambodia item, by its place in the scope (the same in both languages; its title is checked in English above).
    const consolidation = c.lines.find(l => l.id === 'logistics').scope[2];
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
      if (/\.modes\./.test(at)) continue;
      assert.doesNotMatch(text, /\bCFS\b/, `${lang}${at}`);
    }
    for (const [at, text] of strings(c)) {
      if (/\bLTL\b|truckload|đường bộ/i.test(text) && /\bCFS\b/.test(text)) assert.match(at, /\.modes\.note$/, `${lang}${at}`);
    }
  }
});

test('what is in development is shown as such, never as established: the U.S. corridor, its sourcing, Commerce Cargo', () => {
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const scope = [...c.lines, c.commerceCargo].flatMap(p => p.scope);
    const proposed = [...c.corridors.filter(x => x.status).map(x => x.id), ...(c.commerceCargo.status ? ['commerce-cargo'] : []), ...scope.filter(s => s.status).map(s => s.title)];
    assert.deepEqual(proposed, ['us-vietnam', 'commerce-cargo', lang === 'en' ? 'U.S. agricultural sourcing for Vietnam' : 'Nguồn nông sản Hoa Kỳ cho Việt Nam'], lang);
    assert.ok([c.corridors[0], c.commerceCargo, ...scope.filter(s => s.status)].every(x => x.status === 'proposed'));
  }
  const c = ecosystem('en');
  assert.match(c.corridors[0].note, /^No U\.S\. supply source is established yet\./);
  assert.match(c.lines[0].scope.find(s => s.status).text, /No U\.S\. supply source is established/);
  assert.match(c.commerceCargo.note, /not yet in commercial operation/);
  assert.match(ecosystem('vi').commerceCargo.note, /chưa đi vào khai thác thương mại/);
});

test('the cargo program serves fulfillment companies only: no seller lead, partner-level data, its own aggregate form and no Trade Desk', () => {
  for (const lang of LANGS) {
    const cargo = ecosystem(lang).commerceCargo;
    // The general logistics form takes free text, where seller details could be kept: no call to action leads there or to
    // the desk; the program's form labels the contract's fields and the partner's contact, nothing else.
    assert.equal(cargo.cta, undefined);
    assert.deepEqual(Object.keys(cargo.form.labels), [...CARGO_FIELDS, 'company', 'name', 'email', 'phone']);
    assert.deepEqual(Object.keys(cargo.form.errors).filter(k => !k.includes('.')), CARGO_FIELDS);
  }
  const cargo = ecosystem('en').commerceCargo;
  assert.match(cargo.audience.items.join(' '), /does not sell to, quote or contact your sellers/);
  assert.match(cargo.data.text, /never a list of your sellers or their personal data/);
});

test('each call to action goes to the intake that takes it: catalogue, sourcing request, logistics inquiry, route assessment', () => {
  const c = ecosystem('en');
  const desk = pages => pages.filter(p => p.cta?.desk).map(p => [p.id, p.cta.mode ?? 'catalog']);
  assert.deepEqual(desk(c.lines), [['agri-trade', 'catalog'], ['sourcing-trade', 'sourcing']]);
  // Agricultural Trade presents U.S. sourcing in development too: its button names the supply the desk's catalogue takes.
  for (const [lang, label] of [['en', 'Request Vietnam & Cambodia Agricultural Supply'], ['vi', 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia']]) {
    const e = ecosystem(lang);
    assert.equal(e.lines.find(l => l.id === 'agri-trade').cta.label, label);
    assert.doesNotMatch(label, /U\.S\.|Hoa Kỳ|Mỹ/);
    // C2's goods are the catalogue's: the same button.
    assert.equal(e.corridors.find(x => x.id === 'vietnam-cambodia-global').cta.label, label);
    assert.equal(e.lines.find(l => l.id === 'sourcing-trade').cta.label, lang === 'en' ? 'Send a sourcing request' : 'Gửi yêu cầu tìm nguồn hàng');
  }
  assert.deepEqual(desk(c.corridors), [['vietnam-cambodia-global', 'catalog']]);
  assert.equal(c.lines.find(l => l.id === 'logistics').cta.to, '/contact?service=logistics');
  assert.equal(c.corridors.find(l => l.id === 'vietnam-cambodia').cta.to, '/logistics/vietnam-cambodia-consolidation#route-assessment');
  // The intents of the overview pages: the catalogue, a sourcing request, a logistics inquiry.
  assert.deepEqual(c.intents.map(i => [i.source, i.desk ? i.mode ?? 'catalog' : i.to]), [['agri', 'catalog'], ['sourcing', 'sourcing'], ['logistics', '/contact?service=logistics']]);
  // No button that invites a sourcing request opens the catalogue-only path.
  for (const lang of LANGS) {
    const e = ecosystem(lang);
    for (const cta of [...e.lines, ...e.corridors, e.commerceCargo].map(p => p.cta).concat(e.intents).filter(Boolean)) {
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

test('U.S. sourcing is a line in development everywhere: never taken, reviewed or quoted, and said the same way as on C1', () => {
  for (const lang of LANGS) {
    const c = ecosystem(lang);
    const agri = c.lines.find(l => l.id === 'agri-trade');
    const us = agri.scope.find(s => s.status === 'proposed');
    const c1 = c.corridors.find(x => x.id === 'us-vietnam');
    // The same statements on HMV Agri Trade (its lead and its U.S. item) and on C1.
    for (const text of [c1.notice, us.text]) {
      assert.ok(text.includes(US_NOT_TAKEN[lang]), `${lang}: ${text}`);
      assert.ok(text.includes(US_VERIFY[lang]), `${lang}: ${text}`);
    }
    assert.ok(agri.lead.includes(US_NOT_TAKEN[lang]), lang);
    assert.match(agri.summary, lang === 'en' ? /U\.S\. agricultural sourcing for manufacturers in Vietnam is in development/ : /nguồn nông sản Hoa Kỳ cho nhà sản xuất tại Việt Nam đang trong giai đoạn phát triển/);
    // The target goods are product groups under study, not an established supply.
    assert.match(us.text, lang === 'en' ? /^Product groups under study:/ : /^Nhóm hàng đang nghiên cứu:/);
    assert.match(c1.summary, lang === 'en' ? /^Product groups under study/ : /^Nhóm hàng đang nghiên cứu/);
    assert.equal(c1.goodsTitle, lang === 'en' ? 'Product groups under study' : 'Nhóm hàng đang nghiên cứu');
    // No sentence about the U.S. says a request is taken, reviewed, assessed or quoted.
    for (const [at, text] of strings(c)) {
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

test('every related link is a page of the site', () => {
  const known = new Set([...PAGES, ...PRODUCT_PATHS]);
  const c = ecosystem('en');
  for (const { to } of [...c.lines, ...c.corridors].flatMap(p => p.related ?? [])) assert.ok(known.has(to.split('#')[0]), to);
});
