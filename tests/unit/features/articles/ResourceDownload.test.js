import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ResourceDownload } from '@/features/articles/ResourceDownload.jsx';

const render = lang => renderToStaticMarkup(h(ResourceDownload, { lang }));
// What a reader sees, in order: the text of the card without its decorative graphic.
const words = html => html.replace(/<svg[\s\S]*?<\/svg>/g, '').split(/<[^>]+>/).map(s => s.trim()).filter(Boolean);
const attributes = tag => Object.fromEntries([...tag.matchAll(/ ([a-z-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));

const COPY = {
  en: [
    'HMV INSIGHTS / BUYER RESOURCES',
    'Agricultural Supplier Quotation Checklist',
    'Compare supplier quotations beyond price. Review specifications, commercial terms, quality requirements and supply reliability.',
    'Download free checklist',
    'Free resource · No registration required',
  ],
  vi: [
    'HMV INSIGHTS / TÀI NGUYÊN CHO NGƯỜI MUA',
    'Checklist so sánh báo giá nhà cung cấp nông sản',
    'Đánh giá báo giá không chỉ dựa trên đơn giá, mà còn dựa trên quy cách, chất lượng, điều khoản thương mại và khả năng cung ứng.',
    'Tải checklist miễn phí',
    'Tài nguyên miễn phí · Không cần đăng ký',
  ],
};

test('the card says what the owner approved, word for word, in each language', () => {
  for (const lang of ['en', 'vi']) assert.deepEqual(words(render(lang)), COPY[lang], lang);
});

test('any other language falls back to English', () => {
  for (const lang of [undefined, 'fr', '', 'constructor']) assert.deepEqual(words(render(lang)), COPY.en, String(lang));
});

test('the download is the workbook itself: one same-origin link with the file name and type, no form, script or new tab', () => {
  for (const lang of ['en', 'vi']) {
    const html = render(lang);
    const links = html.match(/<a\b[^>]*>/g);
    assert.equal(links.length, 1, lang);
    const { href, download, type, target, rel, ...rest } = attributes(links[0]);
    assert.deepEqual({ href, download, type }, {
      href: '/resources/hmv-supplier-quotation-checklist.xlsx',
      download: 'hmv-supplier-quotation-checklist.xlsx',
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }, lang);
    assert.equal(`${target}${rel}`, 'undefinedundefined', `${lang}: no new tab, no rel`);
    // Only presentation and the button component's own data attributes remain: no handler, tracking id or other behaviour.
    assert.deepEqual(Object.keys(rest).filter(name => name !== 'class' && !name.startsWith('data-slot') && !['data-variant', 'data-size'].includes(name)), [], lang);
    assert.doesNotMatch(html, /<(form|input|button|script|iframe|select|textarea)\b/i, lang);
    assert.doesNotMatch(html, /\son[a-z]+=/i, `${lang}: no event handler`);
    // Every address the card holds is a path on this site.
    assert.deepEqual([...html.matchAll(/\s(?:href|src|action|data)="([^"]*)"/g)].map(m => m[1]).filter(url => !url.startsWith('/')), [], `${lang}: no external address`);
  }
});

test('the card is a named region with a level-three heading, and its graphic is hidden from assistive technology', () => {
  for (const lang of ['en', 'vi']) {
    const html = render(lang);
    const aside = attributes(html.match(/<aside\b[^>]*>/)[0]);
    const heading = html.match(/<h3\b[^>]*>([^<]*)<\/h3>/);
    assert.equal(attributes(heading[0].match(/<h3\b[^>]*>/)[0]).id, aside['aria-labelledby'], lang);
    assert.equal(heading[1], COPY[lang][1], lang);
    assert.equal(html.match(/<h[1-6]\b/g).length, 1, lang);
    const svg = attributes(html.match(/<svg\b[^>]*>/)[0]);
    assert.deepEqual([svg['aria-hidden'], svg.focusable], ['true', 'false'], lang);
    // The only text in the graphic is none: nothing a reader would miss.
    assert.doesNotMatch(html.match(/<svg[\s\S]*?<\/svg>/)[0], /<text\b|<title\b/, lang);
  }
});
