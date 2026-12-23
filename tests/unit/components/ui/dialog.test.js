// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

// Opened by one of several buttons that are not a DialogTrigger, as every dialog of the site is (the Trade Desk, the photographs).
function Page() {
  const [open, setOpen] = useState(false);
  return h('div', null,
    h('button', { id: 'first', onClick: () => setOpen(true) }, 'First'),
    h('button', { id: 'second', onClick: () => setOpen(true) }, 'Second'),
    h(Dialog, { open, onOpenChange: setOpen },
      h(DialogContent, { closeLabel: 'Đóng' }, h(DialogTitle, null, 'Title'), h(DialogDescription, null, 'Text'))));
}
const dialog = () => document.querySelector('[role="dialog"]');
/** The dialog gives focus back, and hears a press outside, in a later task. */
const settle = () => act(() => new Promise(resolve => setTimeout(resolve, 10)));

test('focus goes into the dialog and back to whatever opened it; the close button is named in the page’s language', async () => {
  await act(() => root.render(h(Page)));
  for (const id of ['second', 'first']) {
    const opener = document.getElementById(id);
    opener.focus();
    await act(() => opener.click());
    assert.ok(dialog().contains(document.activeElement), 'focus is in the dialog');
    const close = dialog().querySelector('button');
    assert.equal(close.getAttribute('aria-label'), 'Đóng');
    await act(() => close.click());
    await settle();
    assert.ok(!dialog());
    assert.ok(document.activeElement === opener, `focus returns to ${id}`);
  }
});
