// Postal codes as each country writes them, and the state a code belongs to where its first characters say so. Formats only: nothing here says
// that HMV delivers somewhere, or at what price.
const FORMATS = {
  US: /^\d{5}(-\d{4})?$/,
  CA: /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ] ?\d[ABCEGHJ-NPRSTVWXYZ]\d$/,
  AU: /^\d{4}$/,
  GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/,
  JP: /^\d{3}-?\d{4}$/,
  KR: /^\d{5}$/,
  SG: /^\d{6}$/,
  DE: /^\d{5}$/,
  FR: /^\d{5}$/,
};
/** Where the written form has a space or a hyphen that people leave out: how many characters come after it, and which. */
const PARTS = { CA: [3, ' '], GB: [3, ' '], JP: [4, '-'] };
/** A code of the country, as an example for the field. */
export const POSTAL_EXAMPLES = { US: '92683', CA: 'M5V 2T6', AU: '2166', GB: 'SE8 4PA', JP: '160-0022', KR: '04524', SG: '079903', DE: '10365', FR: '75013' };
/** The countries whose code is asked for and checked; elsewhere it is whatever the customer writes. */
export const hasPostalFormat = country => Object.hasOwn(FORMATS, country);

/** A postal code as the country writes it, or '' when it is not one. A string always: Boston is 02108, Darwin 0800. */
export function postalCode(country, value) {
  if (!hasPostalFormat(country) || typeof value !== 'string') return '';
  const code = value.trim().toUpperCase();
  if (!FORMATS[country].test(code) || /^0+(-0+)?$/.test(code)) return '';
  const part = PARTS[country];
  if (!part) return code;
  const letters = code.replaceAll(/[ -]/g, '');
  return `${letters.slice(0, -part[0])}${part[1]}${letters.slice(-part[0])}`;
}

/** First three digits of a ZIP code: `state from-to,from-to` (USPS Labeling List L002). Prefixes that are nobody's are not here. */
const ZIP3 = `
AA 340
AE 090-098
AK 995-999
AL 350-352,354-369
AP 962-966
AR 716-729
AZ 850-853,855-857,859-860,863-865
CA 900-908,910-928,930-961
CO 800-816
CT 060-069
DC 200,202-205,569
DE 197-199
FL 320-339,341-342,344,346-347,349
GA 300-319,398-399
GU 969
HI 967-968
IA 500-516,520-528
ID 832-838
IL 600-620,622-629
IN 460-479
KS 660-662,664-679
KY 400-418,420-427
LA 700-701,703-708,710-714
MA 010-027,055
MD 206-212,214-219
ME 039-049
MI 480-499
MN 550-551,553-567
MO 630-631,633-641,644-658
MS 386-397
MT 590-599
NC 270-289
ND 580-588
NE 680-681,683-693
NH 030-038
NJ 070-089
NM 870-871,873-875,877-884
NV 889-891,893-895,897-898
NY 005,100-149
OH 430-459
OK 730-731,734-741,743-749
OR 970-979
PA 150-196
PR 006-007,009
RI 028-029
SC 290-299
SD 570-577
TN 370-385
TX 733,750-770,772-799,885
UT 840-847
VA 201,220-246
VI 008
VT 050-054,056-059
WA 980-986,988-994
WI 530-532,534-535,537-549
WV 247-268
WY 820-831
`;
const STATE_OF_ZIP = new Map(ZIP3.trim().split('\n').flatMap(line => {
  const [state, ranges] = line.split(' ');
  return ranges.split(',').flatMap(range => {
    const [from, to = from] = range.split('-').map(Number);
    return Array.from({ length: to - from + 1 }, (_, i) => [String(from + i).padStart(3, '0'), state]);
  });
}));
/** The first letter of a Canadian code; X is two territories', so it names none. */
const PROVINCES = { A: 'NL', B: 'NS', C: 'PE', E: 'NB', G: 'QC', H: 'QC', J: 'QC', K: 'ON', L: 'ON', M: 'ON', N: 'ON', P: 'ON', R: 'MB', S: 'SK', T: 'AB', V: 'BC', Y: 'YT' };
/** The postcode ranges of Australia's states, PO box ranges included; 26xx and 29xx are shared by NSW and the ACT where they meet. */
const AUSTRALIA = [
  [200, 299, 'ACT'], [800, 999, 'NT'], [1000, 2599, 'NSW'], [2600, 2618, 'ACT'], [2619, 2899, 'NSW'], [2900, 2920, 'ACT'], [2921, 2999, 'NSW'],
  [3000, 3999, 'VIC'], [4000, 4999, 'QLD'], [5000, 5999, 'SA'], [6000, 6999, 'WA'], [7000, 7999, 'TAS'], [8000, 8999, 'VIC'], [9000, 9999, 'QLD'],
];
/** Codes used on both sides of a state line: no answer rather than a wrong one. */
const SHARED_AU = new Set(['0872', '2540', '2611', '2618', '2620', '3500', '3585', '3586', '3644', '3691', '3707', '4375', '4377', '4383', '4385']);

/** The state or province a valid postal code is in (data/logistics/localities.js ids), or '' where its first characters do not say. */
export function regionOfPostal(country, code) {
  if (country === 'US') return code.startsWith('96799') ? 'AS' : STATE_OF_ZIP.get(code.slice(0, 3)) ?? '';
  if (country === 'CA') return PROVINCES[code[0]] ?? '';
  if (country === 'AU' && !SHARED_AU.has(code)) return AUSTRALIA.find(([from, to]) => Number(code) >= from && Number(code) <= to)?.[2] ?? '';
  return '';
}
