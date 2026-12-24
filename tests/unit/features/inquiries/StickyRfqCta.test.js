// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { FOCUS_QUICK_RFQ } from '@/features/inquiries/focus';
import { RfqButton } from '@/features/inquiries/RfqButton.jsx';
import { StickyRfqCta } from '@/features/inquiries/StickyRfqCta.jsx';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open';

// The ways back to the page's Quick RFQ: the button of a hero or a closing call to action, and the phone's sticky one. The
// form itself is tested with QuickRfq; the pages that mount them, with their views and in the browser.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root, container, focusEvents, deskEvents;
const onFocus = () => focusEvents.push(true);
const onDesk = event => deskEvents.push(event.detail);
const LABEL = 'Request a quotation';
const render = element => act(async () => root.render(element));
const renderSticky = (lang = 'en') => render(h(StickyRfqCta, { lang }, LABEL));
const button = () => container.querySelector('button');
const click = el => act(async () => el.click());
const events = () => window.dataLayer ?? [];

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  focusEvents = [];
  deskEvents = [];
  window.addEventListener(FOCUS_QUICK_RFQ, onFocus);
  window.addEventListener(OPEN_TRADE_DESK, onDesk);
  delete window.dataLayer;
});
afterEach(async () => {
  window.removeEventListener(FOCUS_QUICK_RFQ, onFocus);
  window.removeEventListener(OPEN_TRADE_DESK, onDesk);
  await act(async () => root.unmount());
  container.remove();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

test('the button takes the buyer to the Quick RFQ, opens no desk, and is counted with its place and language only', async () => {
  for (const [lang, source] of [['en', 'hero'], ['vi', 'final']]) {
    await render(h(RfqButton, { lang, source }, LABEL));
    await click(button());
  }
  assert.equal(focusEvents.length, 2);
  assert.deepEqual(deskEvents, []);
  assert.deepEqual(events(), [
    { event: 'home_supply_plan_click', source: 'hero', locale: 'en' }, { event: 'home_supply_plan_click', source: 'final', locale: 'vi' },
  ]);
});

// The page the sticky button reads: the Quick RFQ (#initiate-trade) and the closing call to action, whose positions a test
// sets by hand (jsdom has no layout), and the scroll that tells the button to look.
const VIEWPORT = 800;
function pageWithForm() {
  const form = Object.assign(document.createElement('section'), { id: 'initiate-trade' });
  const end = document.createElement('section');
  end.setAttribute('data-final-cta', '');
  document.body.append(form, end);
  const place = (el, top, height) => { el.getBoundingClientRect = () => ({ top, bottom: top + height, height }); };
  const scrollTo = async ({ form: formTop, end: endTop }) => {
    place(form, formTop, 700);
    place(end, endTop, 400);
    await act(async () => window.dispatchEvent(new Event('scroll')));
  };
  return { form, end, scrollTo };
}
const stubFrames = () => {
  // A frame comes after the current task, as in a browser (a callback run inside requestAnimationFrame() would see its
  // own frame id unset).
  vi.stubGlobal('requestAnimationFrame', callback => { queueMicrotask(callback); return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('innerHeight', VIEWPORT);
};
const bar = () => container.querySelector('[data-sticky-supply-cta]');

test('sticky: hidden until the buyer has scrolled past the form; gone while the form is in view and at the end', async () => {
  stubFrames();
  const { scrollTo } = pageWithForm();
  await renderSticky();
  // At the top of the page the form is in view or below: nothing shows (and it is not in the HTML flow: `hidden`).
  assert.equal(bar().hidden, true);
  for (const [form, end, hidden] of [
    [560, 9000, true], [900, 9000, true],
    // Scrolled past it: the form is above the viewport.
    [-900, 7000, false],
    // A sliver at the top edge is not "meaningfully visible" (15 % of 700 px is 105 px).
    [-640, 7000, false],
    // Scrolling back up: 200 px of the form is in view and the bar goes.
    [-500, 7000, true], [-1200, 6000, false],
    // The closing call to action says the same: once it enters the viewport, no bar, and none below it either.
    [-5000, 600, true], [-6000, -300, true],
    // Back above the closing call to action: it shows again.
    [-2000, 4000, false],
  ]) {
    await scrollTo({ form, end });
    assert.equal(bar().hidden, hidden, `form at ${form}, end at ${end}`);
  }
});

test('sticky: a jump past the form that never intersects it (a landscape phone, End, an anchor) still shows it', async () => {
  stubFrames();
  const { scrollTo } = pageWithForm();
  await renderSticky();
  // The form starts below the fold and the next sample has it above the viewport: no frame ever has it in view.
  await scrollTo({ form: 1200, end: 9000 });
  assert.equal(bar().hidden, true);
  await scrollTo({ form: -3000, end: 6000 });
  assert.equal(bar().hidden, false);
});

test('sticky: one look per frame while scrolling, passive listeners that go with the button', async () => {
  const frames = [];
  vi.stubGlobal('requestAnimationFrame', callback => { frames.push(callback); return frames.length; });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('innerHeight', VIEWPORT);
  const { form } = pageWithForm();
  const spy = vi.spyOn(form, 'getBoundingClientRect');
  const add = vi.spyOn(window, 'addEventListener');
  const remove = vi.spyOn(window, 'removeEventListener');
  await renderSticky();
  const watched = calls => calls.filter(([type]) => type === 'scroll' || type === 'resize');
  assert.deepEqual(watched(add.mock.calls).map(([type, , options]) => [type, options]), [['scroll', { passive: true }], ['resize', undefined]]);
  // The first look is a frame of its own; a burst of scroll events within one frame asks for no more than that.
  assert.equal(frames.length, 1);
  for (let i = 0; i < 20; i++) window.dispatchEvent(new Event('scroll'));
  assert.equal(frames.length, 1);
  await act(async () => frames.shift()());
  assert.equal(spy.mock.calls.length, 1);
  window.dispatchEvent(new Event('scroll'));
  assert.equal(frames.length, 1);

  await render(h('div'));
  assert.deepEqual(watched(remove.mock.calls).map(([type]) => type), ['scroll', 'resize']);
  add.mockRestore();
  remove.mockRestore();
});

test('sticky: on a phone only, safe-area aware, no motion for reduced-motion users; it returns the buyer to the form', async () => {
  stubFrames();
  const { scrollTo } = pageWithForm();
  await renderSticky();
  // On a phone only: from 601 px (a tablet) the bar is gone.
  assert.match(bar().className, /min-\[601px\]:hidden/);
  assert.match(bar().className, /pb-\[calc\(12px\+env\(safe-area-inset-bottom/);
  assert.match(bar().className, /pointer-events-none/);
  // The animation is for those who have not asked for less motion.
  const motion = bar().className.split(' ').filter(c => /animate|slide-in|fade-in/.test(c));
  assert.ok(motion.length > 0 && motion.every(c => c.startsWith('motion-safe:')), motion.join(' '));

  await scrollTo({ form: -900, end: 7000 });
  await click(button());
  assert.equal(focusEvents.length, 1);
  assert.deepEqual(events(), [{ event: 'home_supply_plan_click', source: 'sticky', locale: 'en' }]);
  // Nothing is mounted or reset by it: the bar only asks the form to take the buyer back.
  assert.equal(deskEvents.length, 0);
});

test('sticky: without the form or the closing call to action on the page it never shows and listens to nothing', async () => {
  const add = vi.spyOn(window, 'addEventListener');
  await renderSticky('vi');
  assert.equal(add.mock.calls.filter(([type]) => type === 'scroll').length, 0);
  add.mockRestore();
  assert.equal(bar().hidden, true);
});
