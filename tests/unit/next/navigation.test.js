import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useRouter } from 'next/navigation';
import { useLanguageSwitch, useRefresh } from '@/next/navigation.jsx';

let pathname;
vi.mock('next/navigation', () => ({ usePathname: () => pathname, useRouter: vi.fn(), useSearchParams: vi.fn() }));
function Probe({ report }) {
  report(useLanguageSwitch());
  return null;
}
function switchAt(path) {
  let result;
  pathname = path;
  renderToStaticMarkup(h(Probe, { report: value => (result = value) }));
  return result;
}

// Simplified Chinese and Korean are page-scoped locales (i18n/routes.js PAGE_LOCALES): only the cassava pages offer them.
test('useLanguageSwitch: the EN and VI cassava pages offer their Chinese and Korean versions; other pages only EN and VI', () => {
  for (const path of ['/products/dried-cassava-chips', '/vi/san-pham/san-lat-kho']) {
    const { scoped, hrefFor } = switchAt(path);
    assert.deepEqual(scoped, ['zh-CN', 'ko'], path);
    assert.equal(hrefFor('zh-CN'), '/zh-cn/cassava-chips');
    assert.equal(hrefFor('ko'), '/ko/tapioca-chips');
  }
  for (const path of ['/', '/products/passion-fruit', '/vi/about']) assert.deepEqual(switchAt(path).scoped, [], path);
});

// Next.js answers a refresh with a whole new document when the site was updated since the page was opened.
test('useRefresh: the forms hand over what was typed before the page is asked for again', () => {
  const calls = [];
  vi.stubGlobal('window', { dispatchEvent: event => calls.push(event.type) });
  vi.mocked(useRouter).mockReturnValue({ refresh: () => calls.push('refresh') });
  let refresh;
  renderToStaticMarkup(h(() => {
    refresh = useRefresh();
    return null;
  }));
  refresh();
  assert.deepEqual(calls, ['hmv:language-switch', 'refresh']);
  vi.unstubAllGlobals();
});
