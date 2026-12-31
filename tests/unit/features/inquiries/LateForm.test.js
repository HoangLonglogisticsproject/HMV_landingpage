// @vitest-environment jsdom
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { Suspense, act, createElement as h, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { FormNotOpened, FormOpening } from '@/features/inquiries/LateForm.jsx';
import { LANGUAGE_SWITCH } from '@/lib/useLanguageHandoff.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('a form without its code: the page stays, says so in its language, and hands the choices over before it loads again', async () => {
  // jsdom loads no page and says so on the console.
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let handed = 0;
  window.addEventListener(LANGUAGE_SWITCH, () => { handed += 1; });
  for (const [lang, opening, failed] of [['vi', 'Đang mở biểu mẫu…', /Chưa mở được biểu mẫu/], ['en', 'Opening the form…', /could not be opened/]]) {
    let drop;
    const Form = lazy(() => new Promise((_, fail) => { drop = fail; }).catch(() => ({ default: FormNotOpened })));
    const page = document.body.appendChild(document.createElement('main'));
    const root = createRoot(page);
    await act(async () => root.render([h('h1', { key: 1 }, 'Page'), h(Suspense, { key: 2, fallback: h(FormOpening, { lang }) }, h(Form, { lang }))]));
    assert.equal(page.textContent, `Page${opening}`);
    await act(async () => drop(new TypeError('Failed to load chunk')));
    assert.equal(page.querySelector('h1').textContent, 'Page');
    assert.match(page.querySelector('[role=alert]').textContent, failed);
    await act(async () => page.querySelector('[role=alert] button').click());
    await act(async () => root.unmount());
  }
  assert.equal(handed, 2);
});
