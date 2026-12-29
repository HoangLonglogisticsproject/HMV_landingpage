import { LaneFlag } from './LaneFlag';
import { TET_OVER, vietnamTime } from './season';

/** One destination and what operations say of it now (`state`: season.js). `opens`: the site takes requests, so an open lane may say so. */
export function LaneStatus({ c, lang, id, state, opens }) {
  const lane = state.lanes[id];
  const { cutoff, waitlist } = state.terms[id];
  return (
    <span className="flex items-start gap-3.5">
      <LaneFlag id={id} className="mt-1 w-8" />
      <span className="flex flex-col gap-0.5">
        <span className="font-display text-[16px] font-bold text-navy">{c.lanes.names[id]}</span>
        <span className="text-sm text-ink">{(!opens && c.lanes.ready[lane]) || c.lanes.states[lane]}</span>
        {cutoff && <span className="text-[13px] text-ink-muted">{c.lanes.cutoff(vietnamTime(cutoff, lang))}</span>}
        {opens && waitlist && TET_OVER.includes(lane) && <span className="text-[13px] text-ink-muted">{c.lanes.waitlist}</span>}
      </span>
    </span>
  );
}
