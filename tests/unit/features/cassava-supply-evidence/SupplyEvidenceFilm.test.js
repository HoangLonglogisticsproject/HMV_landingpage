// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { cassavaFilm as film, filmFor, filmPlayerSrc } from '@/data/cassavaFilm.js';
import { SupplyEvidenceFilm } from '@/features/cassava-supply-evidence/SupplyEvidenceFilm.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root, container;
const render = lang => act(() => root.render(h(SupplyEvidenceFilm, { film: filmFor(film, lang) })));
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

const LANGS = ['en', 'vi', 'zh', 'ko'];
const iframes = () => [...container.querySelectorAll('iframe')];
const poster = () => container.querySelector('button[aria-label]:not(nav button)');
const chapters = () => [...container.querySelectorAll('nav button')];

test('before any click there is no player: the local poster, the film\'s words, the four chapters and the link to YouTube', async () => {
  for (const lang of LANGS) {
    await render(lang);
    const c = film.copy[lang];
    assert.equal(iframes().length, 0, lang);
    // The poster is the only image, local, lazy and decorative (the button around it has the name).
    const images = [...container.querySelectorAll('img')];
    assert.deepEqual(images.map(img => [img.getAttribute('src'), img.alt, img.getAttribute('loading')]), [[film.poster.src, '', 'lazy']], lang);
    assert.deepEqual([poster().type, poster().getAttribute('aria-label')], ['button', `${c.play}: ${c.title}`], lang);
    assert.deepEqual([container.querySelector('h3').textContent, container.querySelector('p').textContent], [c.title, c.eyebrow], lang);
    assert.ok(container.textContent.includes(c.text) && container.textContent.includes(c.meta), lang);
    assert.equal(container.querySelector('nav').getAttribute('aria-label'), c.chaptersLabel, lang);
    assert.deepEqual(chapters().map(b => b.textContent), film.chapters.map((ch, i) => `0${i + 1}${ch.title[lang]}${Math.floor(ch.start / 60)}:${String(ch.start % 60).padStart(2, '0')}`), lang);
    // The qualification and the scope of the footage, in the page's language.
    assert.ok(container.textContent.includes(c.qualification) && container.textContent.includes(c.scope), lang);
    // The persistent link: the public watch page in a new tab, with the Referer kept (no `noreferrer`).
    const link = [...container.querySelectorAll('a')];
    assert.equal(link.length, 1, lang);
    assert.deepEqual([link[0].getAttribute('href'), link[0].getAttribute('target'), link[0].getAttribute('rel'), link[0].textContent], [film.watchUrl, '_blank', 'noopener', c.youtube], lang);
  }
});

test('the server HTML holds the facade only: no iframe, script, preload or address of YouTube beyond the watch link', () => {
  for (const lang of LANGS) {
    const html = renderToStaticMarkup(h(SupplyEvidenceFilm, { film: filmFor(film, lang) }));
    assert.doesNotMatch(html, /<(iframe|script|link)\b/i, lang);
    assert.doesNotMatch(html, /ytimg|youtube-nocookie|googlevideo|\/embed\//i, lang);
    const addresses = [...html.matchAll(/\s(?:href|src|srcset)="([^"]*)"/g)].map(m => m[1]);
    assert.deepEqual(addresses.filter(url => /^https?:/.test(url)), [film.watchUrl], lang);
  }
});

test('the poster, the film button and a chapter each start the one player; the first two at the beginning and the keyboard moves into it', async () => {
  await render('en');
  await act(() => poster().click());
  assert.equal(iframes().length, 1);
  const [player] = iframes();
  assert.equal(player.getAttribute('src'), filmPlayerSrc(filmFor(film, 'en'), 0));
  assert.equal(poster(), null, 'the poster gives way to the player in the same frame');
  assert.equal(document.activeElement, player, 'focus continues in the player');
  // The embed asks for what it needs and nothing else: fullscreen, autoplay on request, the Referer sent to the embed.
  assert.deepEqual([player.title, player.hasAttribute('allowfullscreen'), player.getAttribute('referrerpolicy'), player.hasAttribute('sandbox')], [film.title, true, 'strict-origin-when-cross-origin', false]);
  assert.match(player.getAttribute('allow'), /\bfullscreen\b/);
  assert.match(player.getAttribute('allow'), /\bautoplay\b/);
  assert.doesNotMatch(player.getAttribute('allow'), /camera|microphone|geolocation|accelerometer|gyroscope/);
});

test('a chapter reloads the same single player at its second and stays the one the keyboard is on; choosing it again restarts it', async () => {
  await render('vi');
  const second = () => chapters()[1];
  second().focus();
  await act(() => second().click());
  assert.equal(iframes().length, 1);
  const first = iframes()[0];
  assert.equal(first.getAttribute('src'), filmPlayerSrc(filmFor(film, 'vi'), 14));
  assert.equal(document.activeElement, second(), 'the chapter keeps focus: the keyboard can go on to the next');
  assert.deepEqual(chapters().map(b => b.getAttribute('aria-current')), [null, 'true', null, null]);
  await act(() => chapters()[3].click());
  assert.equal(iframes().length, 1);
  assert.equal(iframes()[0].getAttribute('src'), filmPlayerSrc(filmFor(film, 'vi'), 29));
  assert.deepEqual(chapters().map(b => b.getAttribute('aria-current')), [null, null, null, 'true']);
  // The same chapter again is a new player at the same second.
  await act(() => chapters()[3].click());
  assert.equal(iframes().length, 1);
  assert.equal(iframes()[0].getAttribute('src'), filmPlayerSrc(filmFor(film, 'vi'), 29));
});

test('the film button starts it like the poster does, and plain "Watch the film" resets any chapter', async () => {
  await render('ko');
  const watch = [...container.querySelectorAll('button')].find(b => b.textContent === film.copy.ko.watch);
  await act(() => chapters()[2].click());
  assert.equal(iframes()[0].getAttribute('src'), filmPlayerSrc(filmFor(film, 'ko'), 18));
  await act(() => watch.click());
  assert.equal(iframes()[0].getAttribute('src'), filmPlayerSrc(filmFor(film, 'ko'), 0));
  assert.deepEqual(chapters().map(b => b.getAttribute('aria-current')), [null, null, null, null]);
  assert.equal(iframes().length, 1);
});

test('the player speaks the page\'s language, and only the Chinese page adds the note about the network', async () => {
  for (const lang of LANGS) {
    await render(lang);
    await act(() => chapters()[0].click());
    assert.equal(new URL(iframes()[0].getAttribute('src')).searchParams.get('hl'), film.copy[lang].hl, lang);
    assert.equal(container.textContent.includes(film.copy.zh.network), lang === 'zh', lang);
  }
});

// YouTube documents 200 x 200 px as the least an embedded player's viewport may be (developers.google.com/youtube/player_parameters).
// jsdom lays nothing out: the classes are what is checked here; the sizes themselves are measured in a browser (tests/next/supply-evidence-film.spec.js).
test('the frame is 16:9 but never under 200 px tall, and the poster and the player are letterboxed in it, never cropped or stretched', async () => {
  await render('en');
  const frame = poster().parentElement;
  for (const name of ['aspect-video', 'min-h-[200px]', 'w-full', 'min-w-0', 'bg-black']) assert.ok(frame.classList.contains(name), name);
  assert.ok(poster().querySelector('img').classList.contains('object-contain'), 'the poster keeps its whole picture');
  await act(() => poster().click());
  const [player] = iframes();
  assert.equal(player.parentElement, frame, 'the player takes the place of the poster, in the same frame');
  assert.ok(player.classList.contains('size-full') && player.classList.contains('absolute'), 'it fills the frame');
  assert.ok(!player.hasAttribute('width') && !player.hasAttribute('height'), 'no fixed size of its own');
});

test('every control is a native button or link a keyboard reaches, at least as tall as a finger', async () => {
  await render('en');
  const controls = [...container.querySelectorAll('button, a')];
  assert.equal(controls.length, 1 + 1 + 1 + 4, 'the poster, the film button, the YouTube link and four chapters');
  for (const control of controls) assert.ok(control.tabIndex >= 0, control.textContent);
  // 44 px targets are the classes' (jsdom lays nothing out): min-h-11 on the actions, min-h-14 on the chapters.
  for (const control of controls.filter(c => c !== poster())) assert.match(control.className, /\bmin-h-(11|14)\b/, control.textContent);
});
