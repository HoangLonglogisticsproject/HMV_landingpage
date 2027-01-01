import { own } from '../../lib/own.js';

// Every country and territory a gift parcel from Vietnam can be asked about: who HMV looks into it for, never a list of lanes HMV runs. What
// operations say of a lane is giftSeason.js's and the lanes tab's; a place that neither names is one HMV checks before it answers.
// To add a name people use for a place, write it at the end of its line. U.S. territories are the United States' (their ZIP codes are).
// `code|English|Vietnamese, where it differs|other names`: ISO 3166-1 codes (XK: Kosovo).
const TABLE = `
AD|Andorra
AE|United Arab Emirates|UAE|Dubai, Abu Dhabi, Emirates, Các Tiểu Vương quốc Ả Rập Thống nhất
AF|Afghanistan
AG|Antigua and Barbuda|Antigua và Barbuda
AI|Anguilla
AL|Albania
AM|Armenia
AO|Angola
AR|Argentina
AT|Austria|Áo
AU|Australia|Úc|Aus, Australia, Ô-xtrây-li-a
AW|Aruba
AX|Åland Islands|Quần đảo Åland
AZ|Azerbaijan
BA|Bosnia and Herzegovina|Bosnia và Herzegovina
BB|Barbados
BD|Bangladesh
BE|Belgium|Bỉ
BF|Burkina Faso
BG|Bulgaria
BH|Bahrain
BI|Burundi
BJ|Benin
BL|St. Barthélemy
BM|Bermuda
BN|Brunei
BO|Bolivia
BQ|Caribbean Netherlands|Caribe thuộc Hà Lan
BR|Brazil||Bra-xin
BS|Bahamas
BT|Bhutan
BW|Botswana
BY|Belarus
BZ|Belize
CA|Canada
CC|Cocos (Keeling) Islands|Quần đảo Cocos (Keeling)
CD|Congo (Kinshasa)||DRC, DR Congo
CF|Central African Republic|Cộng hòa Trung Phi
CG|Congo (Brazzaville)
CH|Switzerland|Thụy Sĩ|Thụy Sỹ
CI|Côte d'Ivoire|Bờ Biển Ngà|Ivory Coast
CK|Cook Islands|Quần đảo Cook
CL|Chile
CM|Cameroon
CN|China|Trung Quốc|Trung Hoa
CO|Colombia
CR|Costa Rica
CU|Cuba
CV|Cape Verde||Cabo Verde
CW|Curaçao
CX|Christmas Island|Đảo Giáng Sinh
CY|Cyprus|Síp|Đảo Síp
CZ|Czechia|Séc|Czech Republic, Cộng hòa Séc, Tiệp, Tiệp Khắc
DE|Germany|Đức|Deutschland, Đức Quốc
DJ|Djibouti
DK|Denmark|Đan Mạch
DM|Dominica
DO|Dominican Republic|Cộng hòa Dominica
DZ|Algeria
EC|Ecuador
EE|Estonia
EG|Egypt|Ai Cập|Egypt
EH|Western Sahara|Tây Sahara
ER|Eritrea
ES|Spain|Tây Ban Nha
ET|Ethiopia
FI|Finland|Phần Lan
FJ|Fiji
FK|Falkland Islands|Quần đảo Falkland
FM|Micronesia
FO|Faroe Islands|Quần đảo Faroe
FR|France|Pháp
GA|Gabon
GB|United Kingdom|Anh|UK, Great Britain, Britain, England, Scotland, Wales, Northern Ireland, Vương quốc Anh, Anh Quốc, Bắc Ireland
GD|Grenada
GE|Georgia
GF|French Guiana|Guiana thuộc Pháp
GG|Guernsey
GH|Ghana
GI|Gibraltar
GL|Greenland
GM|Gambia
GN|Guinea
GP|Guadeloupe
GQ|Equatorial Guinea|Guinea Xích Đạo
GR|Greece|Hy Lạp
GT|Guatemala
GW|Guinea-Bissau
GY|Guyana
HK|Hong Kong|Hồng Kông|Hongkong
HN|Honduras
HR|Croatia
HT|Haiti
HU|Hungary||Hung-ga-ri
ID|Indonesia
IE|Ireland||Ai Len
IL|Israel
IM|Isle of Man|Đảo Man
IN|India|Ấn Độ|Ấn
IO|British Indian Ocean Territory|Lãnh thổ Ấn Độ Dương thuộc Anh
IQ|Iraq
IR|Iran
IS|Iceland||Băng Đảo
IT|Italy|Ý|Italia
JE|Jersey
JM|Jamaica
JO|Jordan
JP|Japan|Nhật Bản|Nhật
KE|Kenya
KG|Kyrgyzstan
KH|Cambodia|Campuchia|Cam-pu-chia, Kampuchea
KI|Kiribati
KM|Comoros
KN|St. Kitts and Nevis|St. Kitts và Nevis
KP|North Korea|Triều Tiên|DPRK, Bắc Triều Tiên
KR|South Korea|Hàn Quốc|Korea, Nam Hàn, Hàn
KW|Kuwait
KY|Cayman Islands|Quần đảo Cayman
KZ|Kazakhstan
LA|Laos|Lào|Ai Lao
LB|Lebanon|Li Băng
LC|St. Lucia
LI|Liechtenstein
LK|Sri Lanka
LR|Liberia
LS|Lesotho
LT|Lithuania|Litva
LU|Luxembourg
LV|Latvia
LY|Libya
MA|Morocco|Ma Rốc
MC|Monaco
MD|Moldova
ME|Montenegro
MF|St. Martin
MG|Madagascar
MH|Marshall Islands|Quần đảo Marshall
MK|North Macedonia|Bắc Macedonia
ML|Mali
MM|Myanmar||Burma, Miến Điện
MN|Mongolia|Mông Cổ
MO|Macao|Ma Cao|Macau
MQ|Martinique
MR|Mauritania
MS|Montserrat
MT|Malta
MU|Mauritius
MV|Maldives
MW|Malawi
MX|Mexico||Mê-hi-cô
MY|Malaysia||Mã Lai
MZ|Mozambique
NA|Namibia
NC|New Caledonia
NE|Niger
NF|Norfolk Island|Đảo Norfolk
NG|Nigeria
NI|Nicaragua
NL|Netherlands|Hà Lan|Holland, Hòa Lan
NO|Norway|Na Uy
NP|Nepal
NR|Nauru
NU|Niue
NZ|New Zealand||Niu Di-lân, Tân Tây Lan
OM|Oman
PA|Panama
PE|Peru
PF|French Polynesia|Polynesia thuộc Pháp
PG|Papua New Guinea
PH|Philippines||Phi-líp-pin
PK|Pakistan
PL|Poland|Ba Lan|Polska
PM|St. Pierre and Miquelon|Saint Pierre và Miquelon
PS|Palestine
PT|Portugal|Bồ Đào Nha
PW|Palau
PY|Paraguay
QA|Qatar
RE|Réunion
RO|Romania
RS|Serbia
RU|Russia|Nga|Russian Federation, Liên bang Nga
RW|Rwanda
SA|Saudi Arabia|Ả Rập Xê Út
SB|Solomon Islands|Quần đảo Solomon
SC|Seychelles
SD|Sudan
SE|Sweden|Thụy Điển
SG|Singapore||Sing, Xin-ga-po
SH|St. Helena
SI|Slovenia
SJ|Svalbard and Jan Mayen|Svalbard và Jan Mayen
SK|Slovakia||Slovak Republic
SL|Sierra Leone
SM|San Marino
SN|Senegal
SO|Somalia
SR|Suriname
SS|South Sudan|Nam Sudan
ST|São Tomé and Príncipe|São Tomé và Príncipe
SV|El Salvador
SX|Sint Maarten
SY|Syria
SZ|Eswatini||Swaziland
TC|Turks and Caicos Islands|Quần đảo Turks và Caicos
TD|Chad
TG|Togo
TH|Thailand|Thái Lan|Thái
TJ|Tajikistan
TK|Tokelau
TL|Timor-Leste||East Timor, Đông Timor
TM|Turkmenistan
TN|Tunisia
TO|Tonga
TR|Turkey|Thổ Nhĩ Kỳ|Türkiye
TT|Trinidad and Tobago|Trinidad và Tobago
TV|Tuvalu
TW|Taiwan|Đài Loan|Taiwan
TZ|Tanzania
UA|Ukraine|Ukraina|Ukraine
UG|Uganda
US|United States|Mỹ|USA, United States of America, America, Hoa Kỳ, Hợp chủng quốc Hoa Kỳ, Puerto Rico, Guam, American Samoa
UY|Uruguay
UZ|Uzbekistan
VA|Vatican City|Thành Vatican
VC|St. Vincent and Grenadines|St. Vincent và Grenadines
VE|Venezuela
VG|British Virgin Islands|Quần đảo Virgin thuộc Anh
VU|Vanuatu
WF|Wallis and Futuna|Wallis và Futuna
WS|Samoa
XK|Kosovo
YE|Yemen
YT|Mayotte
ZA|South Africa|Nam Phi
ZM|Zambia
ZW|Zimbabwe
`;

/** A place outside the list, which the customer names: never a country of the list (contract.js). */
export const OTHER = 'OTHER';

/**
 * The nine destinations HMV puts first for parcels, in the owner's order (2027-01-01): what the site shows and advertises. Never the markets
 * HMV carries commercial freight to (freight.js FREIGHT_MARKETS), and no word on a lane: what HMV takes there is giftSeason.js's.
 */
export const FEATURED = ['US', 'GB', 'AU', 'CA', 'KR', 'JP', 'SG', 'DE', 'FR'];
/** Next in the list: the other communities of Vietnamese people HMV wants to try. An order of a list, no proof of demand. */
const NEXT = ['TW', 'NZ', 'NL', 'PL', 'CZ', 'MY', 'ID', 'TH', 'KH', 'LA', 'CN', 'HK', 'NO', 'SE', 'DK', 'FI', 'BE', 'CH', 'AT', 'IT', 'ES', 'SK', 'HU', 'RU'];

/** Letters and digits without accents or case, words one space apart: "Hàn Quốc" is `han quoc`, "U.S." is `us`. */
const plain = text => String(text ?? '').normalize('NFD').replaceAll(/\p{M}/gu, '').replaceAll(/đ/gi, 'd').toLowerCase().replaceAll('.', '').replaceAll(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** The same with its accents: "Mỹ" is not "My", "Áo" is not "ao". */
const accented = text => String(text ?? '').normalize('NFC').toLowerCase().replaceAll('.', '').replaceAll(/[^\p{L}\p{N}]+/gu, ' ').trim();

const PLACES = TABLE.trim().split('\n').map(line => {
  const [id, en, vi = '', also = ''] = line.split('|');
  const names = [en, vi || en, ...also.split(', ')].filter(Boolean);
  return { id, en, vi: vi || en, names: names.map(accented), words: [...new Set(names.map(plain))] };
});
const BY_ID = new Map(PLACES.map(place => [place.id, place]));

export const isDestination = id => BY_ID.has(id);
export const DESTINATION_IDS = [...BY_ID.keys()];
/** A place's name in the language of the page. */
export const destinationName = (id, lang) => BY_ID.get(id)?.[lang === 'vi' ? 'vi' : 'en'] ?? '';

const rank = new Map([...FEATURED, ...NEXT].map((id, i) => [id, i]));
const placeOf = id => rank.get(id) ?? rank.size;
const LISTS = Object.fromEntries(['en', 'vi'].map(lang => {
  const byName = new Intl.Collator(lang).compare;
  return [lang, [...PLACES].sort((a, b) => placeOf(a.id) - placeOf(b.id) || byName(a[lang], b[lang])).map(({ id }) => id)];
}));

/** How well `place` answers `typed`, the lowest first; Infinity: not at all. */
function distance({ id, words, names }, typed, exact) {
  if (names.includes(exact)) return 0;
  if (words.includes(typed)) return 1;
  if (words.some(word => word.startsWith(typed))) return 2;
  if (id.toLowerCase() === typed) return 3;
  return words.some(word => word.includes(` ${typed}`)) ? 4 : Number.POSITIVE_INFINITY;
}

/** The codes that answer what was typed, in either language, by any name, with or without accents; the whole list for nothing. */
export function searchDestinations(query, lang) {
  const typed = plain(query);
  const list = LISTS[lang === 'vi' ? 'vi' : 'en'];
  if (!typed) return list;
  const exact = accented(query);
  return list.map(id => ({ id, far: distance(BY_ID.get(id), typed, exact) })).filter(({ far }) => far < Number.POSITIVE_INFINITY)
    .sort((a, b) => a.far - b.far).map(({ id }) => id);
}

/**
 * The places a whole text names: by its accents when it has the right ones ("Áo" is Austria), otherwise all it may mean ("MY" is the United
 * States without its accent, and Malaysia's code): whoever stops a lane by such a word stops both (the lanes tab reads a code in capitals first: laneBoard.js).
 */
export function destinationsNamed(text) {
  const exact = accented(text);
  const typed = plain(text);
  if (!typed) return [];
  const certain = exact === typed ? [] : PLACES.filter(({ names }) => names.includes(exact));
  return (certain.length ? certain : PLACES.filter(({ id, words }) => words.includes(typed) || id.toLowerCase() === typed)).map(({ id }) => id);
}

/** The places a sentence mentions as whole words ("Sydney, Úc", "California USA"); names of three letters or fewer count only as they are written. */
export function destinationsIn(text) {
  const [exact, typed] = [accented, plain].map(read => ` ${read(text)} `);
  return PLACES.filter(({ names, words }) => names.some(name => exact.includes(` ${name} `)) || words.some(word => word.length > 3 && typed.includes(` ${word} `))).map(({ id }) => id);
}

const THE = { US: 'the US', GB: 'the UK' };
/** A destination in a sentence: "the US", "Mỹ". */
export const placeIn = (id, lang) => (lang === 'en' && own(THE, id)) || destinationName(id, lang);
/** Several, with `rest` after them where the list goes on: "the US and Canada", "Mỹ, Canada và nhiều nước khác". */
export const placesIn = (ids, lang, rest) => new Intl.ListFormat(lang === 'vi' ? 'vi' : 'en-GB').format([...ids.map(id => placeIn(id, lang)), ...(rest ? [rest] : [])]);
