'use client';
import { ExternalLink, Info, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { filmPlayerSrc } from '@/data/cassava/cassavaFilm';
import Image from '@/lib/image';
import { cn } from '@/lib/utils';
import styles from './SupplyEvidenceFilm.module.css';

// The HMV Supply Evidence film (data/cassava/cassavaFilm.js) above the cassava photographs: a click-to-play facade. The page loads
// the local poster and nothing from YouTube (no iframe, no thumbnail, no script, no preconnect) until the buyer asks for the
// film; then one privacy-enhanced iframe (youtube-nocookie.com) replaces the poster in the same 16:9 frame, so nothing shifts,
// and plays with its own controls, sound and fullscreen. A chapter reloads that one player at its `start` second: no IFrame
// API, no dependency. The film is optional, the link to YouTube is always there, and everything else on the page works
// without it (it may not load at all where YouTube is not reachable).
// The frame is 16:9 but never under 200 px tall, the least YouTube's player parameters document for an embedded viewport
// (200 x 200): on a phone narrower than 356 px the frame is 200 px high and the player, like the poster (`object-contain`),
// letterboxes the unchanged 16:9 picture on black, so nothing is cropped or stretched and the swap changes nothing. (`w-full
// min-w-0`: an aspect-ratio box would otherwise turn that minimum height into a minimum width of 356 px and overflow the card.)

const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
// Allowed by the page for the embed: what YouTube's own embed code asks for, without sensors.
const ALLOW = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
const ACTION = 'inline-flex h-auto min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-center text-sm leading-snug font-semibold whitespace-normal';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/** `film`: the film in the page's language (data/cassava/cassavaFilm.js `filmFor`). */
export function SupplyEvidenceFilm({ film: c }) {
  // `null` while the poster shows; once asked for: the second to start at, and a counter so a chapter chosen twice restarts.
  const [playing, setPlaying] = useState(null);
  const [chapter, setChapter] = useState(null);
  const player = useRef(null);
  const focusPlayer = useRef(false);
  // From the poster or the button the keyboard continues in the player, whose controls take over; from a chapter it stays on the chapter.
  useEffect(() => {
    if (playing && focusPlayer.current) player.current?.focus();
    focusPlayer.current = false;
  }, [playing]);

  const play = (start, id) => {
    focusPlayer.current = id === undefined;
    setChapter(id ?? null);
    setPlaying(previous => ({ start, run: (previous?.run ?? 0) + 1 }));
  };

  return (
    <div className="@container flex flex-col gap-3">
      <div className="grid overflow-hidden rounded-2xl bg-navy text-white shadow-[0_24px_48px_-28px_rgb(0_29_89/0.75)] @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="relative aspect-video min-h-[200px] w-full min-w-0 bg-black @3xl:self-center">
          {playing ? (
            <iframe
              key={playing.run}
              ref={player}
              src={filmPlayerSrc(c, playing.start)}
              title={c.playerTitle}
              allow={ALLOW}
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 size-full border-0"
            />
          ) : (
            <button type="button" onClick={() => play(0)} aria-label={`${c.play}: ${c.title}`} className={cn('group absolute inset-0 block size-full cursor-pointer', FOCUS)}>
              <Image
                src={c.poster.src}
                width={c.poster.width}
                height={c.poster.height}
                sizes="(max-width: 1023px) calc(100vw - 32px), 560px"
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 size-full object-contain"
              />
              <span className="absolute top-1/2 left-1/2 grid size-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-navy/85 text-white ring-2 ring-white/85 transition-transform group-hover:scale-105 group-focus-visible:scale-105">
                <Play size={28} className="ml-1 fill-current" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
        <div className="flex flex-col justify-center gap-3 p-5 @3xl:p-6">
          <p className={cn(styles.eyebrow, 'flex items-center gap-2.5 text-[11px] leading-snug font-bold text-emerald-300')}>
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-emerald-300" />
            {c.eyebrow}
          </p>
          <h3 className={cn(styles.heading, 'text-xl leading-tight font-bold text-balance text-white @3xl:text-[22px]')}>{c.title}</h3>
          <p className="text-sm leading-relaxed text-white/80">{c.text}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => play(0)} className={cn(ACTION, 'bg-(--farm-green) text-navy hover:bg-emerald-300', FOCUS)}>
              <Play size={16} className="fill-current" aria-hidden="true" />
              {c.watch}
            </Button>
            <a href={c.watchUrl} target="_blank" rel="noopener" className={cn(ACTION, 'border border-white/35 text-white hover:bg-white/10', FOCUS)}>
              {c.youtube}
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
          <p className="flex items-center gap-2 border-t border-white/15 pt-3 text-xs leading-snug text-white/75">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-emerald-300" />
            {c.meta}
          </p>
        </div>
      </div>
      <nav aria-label={c.chaptersLabel}>
        <ul className="grid grid-cols-2 gap-2 @2xl:grid-cols-4">
          {c.chapters.map((ch, i) => (
            <li key={ch.id}>
              <button
                type="button"
                onClick={() => play(ch.start, ch.id)}
                aria-current={chapter === ch.id ? 'true' : undefined}
                className={cn(
                  'flex min-h-14 w-full cursor-pointer items-start gap-2.5 rounded-xl border border-border/70 bg-white p-2.5 text-left transition-colors hover:border-brand/45 aria-[current=true]:border-navy aria-[current=true]:bg-brand-soft',
                  FOCUS,
                )}
              >
                <span aria-hidden="true" className="grid h-6 min-w-6 shrink-0 place-items-center rounded-md bg-navy px-1 text-[11px] leading-none font-bold text-white tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[13px] leading-snug font-semibold text-navy">{ch.title}</span>
                  <span className="text-xs leading-none text-ink-muted tabular-nums">{clock(ch.start)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
        <Info size={15} className="mt-px shrink-0 text-emerald-700" aria-hidden="true" />
        <span>
          {c.qualification}
          {c.lang === 'zh' ? '' : ' '}
          {c.scope}
        </span>
      </p>
      {c.network && <p className="text-xs leading-relaxed text-ink-muted">{c.network}</p>}
    </div>
  );
}
