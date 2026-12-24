// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { cassavaEvidence } from '@/data/cassava/cassavaEvidence.js';
import { SupplyEvidenceGallery } from '@/features/cassava/SupplyEvidence.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root, container;
const render = lang => act(() => root.render(h(SupplyEvidenceGallery, { evidence: cassavaEvidence, lang })));
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

const triggers = () => [...container.querySelectorAll('.supply-evidence-frame')];
const preview = () => document.querySelector('[role="dialog"]');
/** The dialog gives focus back, and hears a press outside, in a later task. */
const settle = () => act(() => new Promise(resolve => setTimeout(resolve, 10)));
const escape = async () => {
  await act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  await settle();
};
const photo = i => cassavaEvidence.photos[i];
/** Focus is on `el` (a boolean: comparing DOM nodes prints both trees and exhausts the memory). */
const assertFocus = el => assert.ok(el && document.activeElement === el, `focus is on ${document.activeElement?.outerHTML.slice(0, 120)}`);

test('every photograph is a button that opens it in a modal dialog: the same file, its alt text and caption', async () => {
  for (const lang of ['en', 'vi', 'zh', 'ko']) {
    await render(lang);
    const buttons = triggers();
    assert.equal(buttons.length, cassavaEvidence.photos.length, lang);
    for (const [i, button] of buttons.entries()) {
      assert.deepEqual([button.tagName, button.type], ['BUTTON', 'button']);
      assert.equal(button.title, cassavaEvidence.copy[lang].zoom);
      assert.ok(!preview());
      await act(() => button.click());
      const dialog = preview();
      // Modal, named by the caption: the page behind is hidden from assistive technology.
      assert.equal(document.getElementById(dialog.getAttribute('aria-labelledby')).textContent, photo(i).caption[lang]);
      assert.equal(container.getAttribute('aria-hidden'), 'true');
      const img = dialog.querySelector('img');
      assert.deepEqual([img.getAttribute('src'), img.alt], [photo(i).src, photo(i).alt[lang]], `${lang} ${photo(i).id}`);
      assert.equal(dialog.querySelector('figcaption').textContent, photo(i).caption[lang]);
      // Focus opens on the close button, inside the dialog.
      assert.equal(document.activeElement.getAttribute('aria-label'), cassavaEvidence.copy[lang].close);
      assert.ok(dialog.contains(document.activeElement));
      await act(() => document.activeElement.click());
      await settle();
      assert.ok(!preview());
      assertFocus(button);
    }
  }
});

// Enter and Space are the native button's (a real browser: tests/next/supply-evidence.spec.js).
test('Escape closes and gives focus back to the photograph that opened it', async () => {
  await render('en');
  const [lead, loading] = triggers();
  await act(() => lead.click());
  assert.match(preview().querySelector('img').getAttribute('src'), /cassava-bulk-stock\.webp$/);
  await escape();
  assert.ok(!preview());
  assertFocus(lead);
  await act(() => loading.click());
  assert.match(preview().querySelector('img').getAttribute('src'), /cassava-container-loading\.webp$/);
  await escape();
  assertFocus(loading);
});

test('a click beside the photograph closes; on the photograph, its caption or nothing else it does not', async () => {
  await render('en');
  await act(() => triggers()[2].click());
  await settle();
  const press = async el => {
    await act(() => ['pointerdown', 'pointerup', 'click'].forEach(name => el.dispatchEvent(new MouseEvent(name, { bubbles: true }))));
    await settle();
  };
  for (const inside of ['img', 'figcaption', 'figure']) {
    await press(preview().querySelector(inside));
    assert.ok(preview(), inside);
  }
  await press(document.querySelector('[data-slot="dialog-overlay"]'));
  assert.ok(!preview());
});

// The production WebPs only: the container photograph's original shows the camera stamp, its number and the plate.
test('only the optimized files, never an original JPEG', () => {
  for (const p of cassavaEvidence.photos) assert.match(p.src, /\.webp$/, p.id);
});
