import { LaneFlag } from './LaneFlag';
import { offerOf, vietnamTime } from './season';

/** What operations say of one destination now (`state`: season.js). `opens`: the site takes requests, so an open lane may say so. */
export function LaneState({ c, lang, id, state, opens }) {
  const lane = state.lanes[id];
  const { cutoff, regular, waitlist } = state.terms[id];
  const advice = offerOf(lane, state.terms[id]) === 'advice';
  // What the lane takes beside or after its Tết offer; outside the season its state says it.
  const also = opens && lane !== 'regular' && lane !== 'closed' && ((regular && c.lanes.regular) || (waitlist && lane !== 'season' && lane !== 'pending' && c.lanes.waitlist) || (advice && c.lanes.advice));
  return (
    <>
      <span className="text-[13px] leading-snug font-medium text-ink">{(!opens && c.lanes.ready[lane]) || c.lanes.states[lane]}</span>
      {cutoff && <span className="text-[13px] leading-snug font-normal text-ink-muted">{c.lanes.cutoff(vietnamTime(cutoff, lang))}</span>}
      {also && <span className="text-[13px] leading-snug font-normal text-ink-muted">{also}</span>}
    </>
  );
}

/** The same beside the destination's name and flag. */
export const LaneStatus = props => (
  <p className="flex items-start gap-3.5">
    <LaneFlag id={props.id} className="mt-1 w-8" />
    <span className="flex flex-col gap-0.5">
      <span className="font-display text-[16px] font-bold text-navy">{props.c.lanes.names[props.id]}</span>
      <LaneState {...props} />
    </span>
  </p>
);
