// Whether a text from a link's address holds somebody's email address, phone number or request: such a value is a mistake of whoever made
// the link (a mailing tool), never a campaign. Shared by the record of an inquiry (features/trade-desk/validation.js: emails) and by what
// Google and Meta may read (lib/measurementRules.js: everything here). Pure. A bare name cannot be told from a campaign's words.

/**
 * Whether an email address is anywhere in a tag: among other words or punctuation (`(a@b.com)`, `a@b.com,c@d.com|spring`), with its
 * `@` or dot still percent-encoded, in full-width characters, or split by spaces or invisible characters. `@handle` and `tea@2.50` are none.
 */
export function holdsEmail(tag) {
  const plain = tag.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]+/gu, '').replace(/%(?:25)*40/gi, '@').replace(/%(?:25)*2e/gi, '.').replace(/\s+/g, ' ').replace(/ ?@ ?/g, '@');
  return /[^\s@]@[^\s@]*[^\s@.]\.\p{L}{2}/u.test(plain);
}

const unescaped = run => {
  try {
    return decodeURIComponent(run);
  } catch {
    return run;
  }
};
/** The text behind its percent-encoding, however many times it was encoded (a link inside a link); what is no encoding (`50%_off`) stays. */
function decoded(text) {
  let now = text;
  for (let before = ''; now !== before;) {
    before = now;
    now = now.replace(/(?:%[\da-f]{2})+/gi, unescaped);
  }
  return now;
}

const DATE = /(^|\D)(?:20\d\d[-./]\d\d?[-./]\d\d?|\d\d?[-./]\d\d?[-./]20\d\d)(?!\d)/g;
/**
 * Nine to fourteen digits, together or with a mark or a space between them, in any script's digits: a phone number with or without its
 * country, or a parcel's code. A year, a date and the longer number of a Meta advert (fifteen digits and more) are none; a Google
 * campaign's number may look like one and is then left out too, its click (`gclid`) is not.
 */
function holdsLongNumber(plain) {
  const runs = plain.replace(DATE, '$1x').match(/\d+(?:[^\p{L}\p{N}]{1,3}\d+)*/gu) ?? [];
  return runs.some(run => {
    const parts = run.match(/\d+/g) ?? [];
    return parts.some(part => part.length > 8 && part.length < 15) || (parts.length > 1 && parts.filter(part => part.length < 15).join('').length > 8);
  });
}

/** Any script's digits as 0–9: each block of ten begins where `\p{Nd}` does. */
const digits = text => text.replace(/\p{Nd}/gu, digit => {
  let zero = digit.codePointAt(0) ?? 0;
  const value = zero;
  while (value - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero -= 1;
  return String(value - zero);
});

/** An email address, a phone number, a parcel's code or the reference of a request, however it was written or encoded. */
export function holdsPersonalData(text) {
  const plain = digits(decoded(text).normalize('NFKC').replace(/[\p{Cc}\p{Cf}]+/gu, ''));
  return holdsEmail(plain) || holdsLongNumber(plain) || /HMV-\d{4}-[A-Z\d]{6}/i.test(plain);
}
