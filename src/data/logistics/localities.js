import { findable, namesIn, plain, searchNames } from '../../lib/nameSearch.js';
import { own } from '../../lib/own.js';

// Where a parcel leaves from or arrives, at both ends: the 63 areas of Vietnam people know, each with the province or city it is part of today,
// and the states, provinces or regions of the nine countries HMV puts first. Names only: no row says that HMV collects or delivers there.
//
// Vietnam has 34 provinces and cities since 1 July 2025. The 63 older names stay in use, and the area of a pickup or a delivery is theirs: Ho Chi
// Minh City now reaches from Bình Dương to Côn Đảo. So both are kept: the area that was chosen, and the name its address takes today. Which of
// the 34 are centrally-run cities still changes (three became one in 2026), so it is not written here.
// `name|part of, when that is another name|what else people type`: the towns people name instead of their province. In the order of the list.
const VIETNAM = `
TP. Hồ Chí Minh||Hồ Chí Minh, Ho Chi Minh City, TPHCM, HCM, HCMC, Sài Gòn, Sai Gon, Saigon, Thủ Đức
Hà Nội||Hanoi, Hà Tây
Đà Nẵng||Danang
Hải Phòng||Haiphong
Cần Thơ
Huế||Thừa Thiên Huế
An Giang||Long Xuyên, Châu Đốc
Bà Rịa - Vũng Tàu|TP. Hồ Chí Minh|Bà Rịa, Vũng Tàu, Côn Đảo, Phú Mỹ, BRVT
Bạc Liêu|Cà Mau
Bắc Giang|Bắc Ninh
Bắc Kạn|Thái Nguyên
Bắc Ninh||Từ Sơn
Bến Tre|Vĩnh Long
Bình Dương|TP. Hồ Chí Minh|Thủ Dầu Một, Dĩ An, Thuận An, Tân Uyên, Bến Cát
Bình Định|Gia Lai|Quy Nhơn
Bình Phước|Đồng Nai|Đồng Xoài
Bình Thuận|Lâm Đồng|Phan Thiết, Mũi Né
Cà Mau
Cao Bằng
Đắk Lắk||Buôn Ma Thuột, Đăk Lăk
Đắk Nông|Lâm Đồng|Gia Nghĩa, Đăk Nông
Điện Biên
Đồng Nai||Biên Hòa, Long Khánh
Đồng Tháp||Cao Lãnh, Sa Đéc
Gia Lai||Pleiku
Hà Giang|Tuyên Quang
Hà Nam|Ninh Bình|Phủ Lý
Hà Tĩnh
Hải Dương|Hải Phòng|Chí Linh
Hậu Giang|Cần Thơ|Vị Thanh
Hòa Bình|Phú Thọ
Hưng Yên
Khánh Hòa||Nha Trang, Cam Ranh
Kiên Giang|An Giang|Rạch Giá, Phú Quốc, Hà Tiên
Kon Tum|Quảng Ngãi
Lai Châu
Lạng Sơn
Lào Cai||Sa Pa
Lâm Đồng||Đà Lạt, Bảo Lộc
Long An|Tây Ninh|Tân An
Nam Định|Ninh Bình
Nghệ An||Vinh, Cửa Lò
Ninh Bình||Tam Điệp
Ninh Thuận|Khánh Hòa|Phan Rang
Phú Thọ||Việt Trì
Phú Yên|Đắk Lắk|Tuy Hòa
Quảng Bình|Quảng Trị|Đồng Hới
Quảng Nam|Đà Nẵng|Hội An, Tam Kỳ
Quảng Ngãi||Lý Sơn
Quảng Ninh||Hạ Long, Cẩm Phả, Móng Cái, Uông Bí
Quảng Trị||Đông Hà
Sóc Trăng|Cần Thơ
Sơn La||Mộc Châu
Tây Ninh
Thái Bình|Hưng Yên
Thái Nguyên
Thanh Hóa||Sầm Sơn
Tiền Giang|Đồng Tháp|Mỹ Tho, Gò Công
Trà Vinh|Vĩnh Long
Tuyên Quang
Vĩnh Long
Vĩnh Phúc|Phú Thọ|Vĩnh Yên
Yên Bái|Lào Cai
`;
// The districts of the five largest cities and the smaller towns, looked at only when nothing above answers: "Thanh" stays Thanh Hóa, and "Thanh Xuân"
// is still found. Districts are gone since July 2025, and people go on writing them.
const WITHIN = `
TP. Hồ Chí Minh|Quận 1, Quận 2, Quận 3, Quận 4, Quận 5, Quận 6, Quận 7, Quận 8, Quận 9, Quận 10, Quận 11, Quận 12, Gò Vấp, Tân Bình, Tân Phú, Bình Tân, Bình Thạnh, Phú Nhuận, Phú Mỹ Hưng, Chợ Lớn, Củ Chi, Hóc Môn, Bình Chánh, Nhà Bè, Cần Giờ
Hà Nội|Ba Đình, Hoàn Kiếm, Tây Hồ, Long Biên, Cầu Giấy, Đống Đa, Hai Bà Trưng, Hoàng Mai, Thanh Xuân, Hà Đông, Nam Từ Liêm, Bắc Từ Liêm, Từ Liêm, Sơn Tây, Đông Anh, Gia Lâm, Sóc Sơn, Thanh Trì, Hoài Đức, Ba Vì
Đà Nẵng|Hải Châu, Thanh Khê, Sơn Trà, Ngũ Hành Sơn, Liên Chiểu, Cẩm Lệ, Hòa Vang
Hải Phòng|Hồng Bàng, Lê Chân, Ngô Quyền, Hải An, Kiến An, Đồ Sơn, Dương Kinh, Thủy Nguyên, Cát Bà
Cần Thơ|Ninh Kiều, Bình Thủy, Cái Răng, Ô Môn, Thốt Nốt
Huế|Hương Thủy, Hương Trà, Phú Vang
An Giang|Tân Châu, Tịnh Biên
Bạc Liêu|Giá Rai
Bắc Giang|Việt Yên
Bắc Ninh|Thuận Thành, Quế Võ
Bình Định|An Nhơn, Hoài Nhơn
Bình Phước|Bình Long, Phước Long, Chơn Thành
Bình Thuận|La Gi
Đắk Lắk|Buôn Hồ
Đồng Nai|Long Thành, Nhơn Trạch, Trảng Bom
Đồng Tháp|Hồng Ngự
Gia Lai|An Khê, Ayun Pa
Hà Nam|Duy Tiên
Hà Tĩnh|Hồng Lĩnh, Kỳ Anh
Hải Dương|Kinh Môn
Hậu Giang|Ngã Bảy, Long Mỹ
Hưng Yên|Mỹ Hào
Khánh Hòa|Ninh Hòa, Diên Khánh
Long An|Kiến Tường, Bến Lức, Đức Hòa
Phú Yên|Sông Cầu
Quảng Bình|Ba Đồn
Quảng Nam|Điện Bàn
Quảng Ngãi|Đức Phổ
Quảng Ninh|Đông Triều, Quảng Yên
Sóc Trăng|Vĩnh Châu, Ngã Năm
Tây Ninh|Trảng Bàng, Hòa Thành
Thái Nguyên|Phổ Yên, Sông Công
Thanh Hóa|Bỉm Sơn, Nghi Sơn
Tiền Giang|Cai Lậy
Trà Vinh|Duyên Hải
Vĩnh Phúc|Phúc Yên
Yên Bái|Nghĩa Lộ
`;
/** The two whose English name is a word of its own; every other one is the Vietnamese name without its accents. */
const ENGLISH = { 'TP. Hồ Chí Minh': 'Ho Chi Minh City', 'Hà Nội': 'Hanoi' };

// The regions of the nine, as addresses there write them, in both languages of the site. `code|name|cities people name instead`: the code is the
// one on the address label (US, CA, AU), else the name without accents.
const REGIONS = {
  US: `
CA|California|Cali, Los Angeles, San Jose, San Francisco, San Diego, Sacramento, Westminster, Garden Grove, Santa Ana, Orange County, Little Saigon, Oakland, Fresno
TX|Texas|Houston, Dallas, Austin, San Antonio, Fort Worth, Arlington, Garland
WA|Washington|Seattle, Tacoma, Renton, Bellevue, Spokane, Vancouver WA
FL|Florida|Orlando, Tampa, Miami, Jacksonville, St Petersburg
GA|Georgia|Atlanta, Norcross, Duluth GA
VA|Virginia|Falls Church, Fairfax, Richmond, Annandale
MA|Massachusetts|Boston, Dorchester, Worcester, Quincy
PA|Pennsylvania|Philadelphia, Pittsburgh
NY|New York|New York City, NYC, Brooklyn, Queens
LA|Louisiana|New Orleans, Baton Rouge
AL|Alabama|Mobile, Birmingham AL
AK|Alaska|Anchorage
AZ|Arizona|Phoenix, Mesa, Tucson, Chandler
AR|Arkansas|Little Rock, Fort Smith
CO|Colorado|Denver, Aurora
CT|Connecticut|Hartford
DE|Delaware|Wilmington DE
DC|Washington D.C.|District of Columbia
HI|Hawaii|Honolulu
ID|Idaho|Boise
IL|Illinois|Chicago
IN|Indiana|Indianapolis
IA|Iowa|Des Moines
KS|Kansas|Wichita
KY|Kentucky|Louisville
ME|Maine|Portland ME
MD|Maryland|Baltimore, Silver Spring, Rockville
MI|Michigan|Detroit, Grand Rapids
MN|Minnesota|Minneapolis, Saint Paul
MS|Mississippi|Biloxi
MO|Missouri|Saint Louis, Kansas City
MT|Montana
NE|Nebraska|Lincoln, Omaha
NV|Nevada|Las Vegas, Reno
NH|New Hampshire|Manchester NH
NJ|New Jersey|Jersey City, Newark, Camden
NM|New Mexico|Albuquerque
NC|North Carolina|Charlotte, Raleigh, Greensboro
ND|North Dakota|Fargo
OH|Ohio|Columbus, Cleveland, Cincinnati
OK|Oklahoma|Oklahoma City, Tulsa
OR|Oregon|Portland, Beaverton
RI|Rhode Island|Providence
SC|South Carolina|Charleston, Greenville
SD|South Dakota|Sioux Falls
TN|Tennessee|Nashville, Memphis, Knoxville
UT|Utah|Salt Lake City
VT|Vermont|Burlington
WV|West Virginia
WI|Wisconsin|Milwaukee, Madison
WY|Wyoming
PR|Puerto Rico|San Juan
GU|Guam
VI|U.S. Virgin Islands
AS|American Samoa
AA|Military mail, Americas|APO AA, FPO AA
AE|Military mail, Europe|APO AE, FPO AE
AP|Military mail, Pacific|APO AP, FPO AP
`,
  CA: `
ON|Ontario|Toronto, Mississauga, Ottawa, Hamilton, London ON, Scarborough, Brampton, Markham
BC|British Columbia|Vancouver, Surrey, Burnaby, Richmond, Victoria
QC|Québec|Quebec, Montréal, Montreal, Laval
AB|Alberta|Calgary, Edmonton
MB|Manitoba|Winnipeg
SK|Saskatchewan|Regina, Saskatoon
NS|Nova Scotia|Halifax
NB|New Brunswick|Moncton, Fredericton
NL|Newfoundland and Labrador|St. John's
PE|Prince Edward Island|Charlottetown
YT|Yukon|Whitehorse
NT|Northwest Territories|Yellowknife
NU|Nunavut|Iqaluit
`,
  AU: `
NSW|New South Wales|Sydney, Cabramatta, Bankstown, Newcastle, Wollongong
VIC|Victoria|Melbourne, Footscray, Springvale, Sunshine, Geelong
QLD|Queensland|Brisbane, Gold Coast, Inala, Cairns
WA|Western Australia|Perth
SA|South Australia|Adelaide
ACT|Australian Capital Territory|Canberra
TAS|Tasmania|Hobart
NT|Northern Territory|Darwin
`,
  GB: `
|England|London, Birmingham, Manchester, Leeds, Liverpool, Bristol, Sheffield, Nottingham, Leicester, Newcastle, Oxford, Cambridge
|Scotland|Edinburgh, Glasgow, Aberdeen, Dundee
|Wales|Cardiff, Swansea
|Northern Ireland|Belfast, Derry
`,
  KR: `
|Seoul
|Gyeonggi|Suwon, Ansan, Hwaseong, Siheung, Pyeongtaek, Seongnam, Gimpo, Bucheon, Uijeongbu, Goyang
|Incheon
|Busan|Pusan
|Daegu
|Daejeon
|Gwangju
|Ulsan
|Sejong
|Gangwon|Chuncheon, Wonju, Gangneung
|Chungcheongbuk|Chungbuk, North Chungcheong, Cheongju, Eumseong, Chungju
|Chungcheongnam|Chungnam, South Chungcheong, Cheonan, Asan
|Jeonbuk|Jeollabuk, North Jeolla, Jeonju, Gunsan, Iksan
|Jeollanam|Jeonnam, South Jeolla, Mokpo, Yeosu, Suncheon
|Gyeongsangbuk|Gyeongbuk, North Gyeongsang, Gumi, Pohang, Gyeongju, Gyeongsan
|Gyeongsangnam|Gyeongnam, South Gyeongsang, Changwon, Gimhae, Jinju, Geoje
|Jeju
`,
  JP: `
|Tokyo|Shinjuku
|Osaka|Sakai
|Aichi|Nagoya, Toyota, Toyohashi
|Saitama|Kawaguchi
|Chiba|Funabashi
|Kanagawa|Yokohama, Kawasaki
|Fukuoka|Kitakyushu, Hakata
|Hyogo|Kobe, Himeji
|Hokkaido|Sapporo
|Aomori
|Iwate|Morioka
|Miyagi|Sendai
|Akita
|Yamagata
|Fukushima
|Ibaraki|Tsukuba, Mito
|Tochigi|Utsunomiya
|Gunma|Maebashi, Ota, Isesaki
|Niigata
|Toyama
|Ishikawa|Kanazawa
|Fukui
|Yamanashi|Kofu
|Nagano
|Gifu
|Shizuoka|Hamamatsu
|Mie|Tsu, Yokkaichi, Suzuka
|Shiga|Otsu
|Kyoto
|Nara
|Wakayama
|Tottori
|Shimane|Matsue
|Okayama|Kurashiki
|Hiroshima|Fukuyama
|Yamaguchi|Shimonoseki
|Tokushima
|Kagawa|Takamatsu
|Ehime|Matsuyama
|Kochi
|Saga
|Nagasaki|Sasebo
|Kumamoto
|Oita|Beppu
|Miyazaki
|Kagoshima
|Okinawa|Naha
`,
  DE: `
|Berlin|Lichtenberg, Marzahn
|Bayern|Bavaria, München, Munich, Nürnberg, Nuremberg, Augsburg
|Baden-Württemberg|Stuttgart, Karlsruhe, Mannheim, Freiburg, Heidelberg
|Nordrhein-Westfalen|NRW, North Rhine-Westphalia, Köln, Cologne, Düsseldorf, Dortmund, Essen, Bonn, Duisburg
|Hessen|Hesse, Frankfurt, Wiesbaden, Kassel, Darmstadt
|Sachsen|Saxony, Leipzig, Dresden, Chemnitz
|Hamburg
|Niedersachsen|Lower Saxony, Hannover, Hanover, Braunschweig, Oldenburg, Göttingen
|Brandenburg|Potsdam, Cottbus
|Bremen
|Mecklenburg-Vorpommern|Rostock, Schwerin
|Rheinland-Pfalz|Rhineland-Palatinate, Mainz, Koblenz, Ludwigshafen
|Saarland|Saarbrücken
|Sachsen-Anhalt|Saxony-Anhalt, Magdeburg, Halle
|Schleswig-Holstein|Kiel, Lübeck
|Thüringen|Thuringia, Erfurt, Jena
`,
  FR: `
|Île-de-France|Paris, Versailles, Créteil, Saint-Denis
|Auvergne-Rhône-Alpes|Lyon, Grenoble, Saint-Étienne, Clermont-Ferrand
|Provence-Alpes-Côte d'Azur|PACA, Marseille, Nice, Toulon, Avignon
|Occitanie|Toulouse, Montpellier, Nîmes, Perpignan
|Nouvelle-Aquitaine|Bordeaux, Limoges, Poitiers, Pau
|Hauts-de-France|Lille, Amiens, Calais
|Grand Est|Strasbourg, Reims, Metz, Nancy, Mulhouse
|Pays de la Loire|Nantes, Angers, Le Mans
|Bretagne|Brittany, Rennes, Brest
|Normandie|Normandy, Rouen, Caen, Le Havre
|Centre-Val de Loire|Tours, Orléans
|Bourgogne-Franche-Comté|Dijon, Besançon
|Corse|Corsica, Ajaccio, Bastia
`,
};

const VIETNAMESE = 'VN';
const rowsOf = table => table.trim().split('\n').map(line => line.split('|'));
const slug = name => plain(name).replaceAll(' ', '-');
const listOf = typed => (typed ? typed.split(', ') : []);
const englishOf = name => ENGLISH[name] ?? name.normalize('NFD').replaceAll(/\p{M}/gu, '').replaceAll('đ', 'd').replaceAll('Đ', 'D');

/** Every place of a country, by its id. Made when it is first asked for: a page needs two countries of the ten. */
const made = new Map();
function placesOf(country) {
  const table = country === VIETNAMESE ? VIETNAM : own(REGIONS, country);
  if (!table) return new Map();
  if (!made.has(country)) {
    const places = country === VIETNAMESE
      ? rowsOf(table).map(([name, unit = '', also]) => ({ id: slug(name), vi: name, en: englishOf(name), unit, ...findable([name, ...listOf(also)]) }))
      : rowsOf(table).map(([code, name, also]) => ({ id: code || slug(name), vi: name, en: name, unit: '', ...findable([name, ...listOf(also)]) }));
    made.set(country, new Map(places.map(place => [place.id, place])));
  }
  return made.get(country);
}
const nameIn = (place, lang) => place[lang === 'vi' ? 'vi' : 'en'];

/** Whether the country's places are chosen from a list (`VN` and the nine but Singapore, which is one city); elsewhere they are written. */
export const hasLocalities = country => country === VIETNAMESE || Object.hasOwn(REGIONS, country);
export const isLocality = (country, id) => placesOf(country).has(id);
const DISTRICTS = rowsOf(WITHIN).map(([area, names]) => ({ id: slug(area), ...findable(listOf(names)) }));
/** What people write before a name in Vietnam: "tỉnh Long An", "TP.HCM"; and a district by its number, "Q.7". */
const TITLE = /^\s*(?:(?:thành phố|thanh pho|tỉnh|tinh)(?:\s+|$)|tp(?:\.\s*|\s+|$))/i;
const NUMBERED = /^\s*q\.?\s*(?=\d)/i;
/**
 * The ids that answer what was typed, with or without accents: a place by its name or a town in it, then the areas of Vietnam that are part of
 * it today; for a district or a smaller town, the area it is in; for more than a name, such as a whole address, the places it names. The whole
 * list for nothing.
 */
export function searchLocalities(country, query) {
  const isVietnam = country === VIETNAMESE;
  const places = [...placesOf(country).values()];
  const name = isVietnam ? query.replace(TITLE, '').replace(NUMBERED, 'quận ') : query;
  const found = new Set(searchNames(places, name));
  if (found.size) return [...found, ...places.filter(({ id, unit }) => unit && !found.has(id) && found.has(slug(unit))).map(({ id }) => id)];
  const districts = isVietnam ? DISTRICTS : [];
  return [...new Set([searchNames(districts, name), namesIn([...places, ...districts], query)].find(ids => ids.length))];
}
export const localityName = (country, id, lang) => {
  const place = placesOf(country).get(id);
  return place ? nameIn(place, lang) : '';
};
/** The province or city of Vietnam an area is part of since July 2025, or '' when it kept its name. */
export const unitName = (id, lang) => {
  const unit = placesOf(VIETNAMESE).get(id)?.unit;
  return unit ? localityName(VIETNAMESE, slug(unit), lang) : '';
};
/** A place as an address takes it today: "TP. Hồ Chí Minh (Bình Dương cũ)", "Ho Chi Minh City (formerly Binh Duong)", "Texas". */
export function localityLine(country, id, lang) {
  const name = localityName(country, id, lang);
  const unit = country === VIETNAMESE ? unitName(id, lang) : '';
  if (!unit) return name;
  return lang === 'vi' ? `${unit} (${name} cũ)` : `${unit} (formerly ${name})`;
}
