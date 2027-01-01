import { Plane } from 'lucide-react';
import { FEATURED, destinationName } from '@/data/logistics/destinations';
import { own } from '@/lib/own';
import { cn } from '@/lib/utils';

// Where the two ends of the way are on the world's map (components/common/worldLand.js, drawn once by the view as #world-land): Ho Chi Minh City
// and a large city of each country HMV puts first. A picture of the direction, never a flight or a route HMV flies.
const HUB = [374, 222];
const ENDS = { US: [748, 150], GB: [78, 95], AU: [498, 350], CA: [857, 122], KR: [431, 143], JP: [466, 149], SG: [366, 248], DE: [115, 91], FR: [84, 104] };

/** The server's trigonometry and the browser's differ in the last digit, which the page would not match: two decimals are plenty. */
const round = number => Math.round(number * 100) / 100;

/** The arc between two points, bent towards the top of the map: the point it leans to, its highest point and the heading there. */
function arcOf([x1, y1], [x2, y2]) {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const up = Math.sign(dx) || 1;
  const bend = [(x1 + x2) / 2 + up * dy * 0.3, (y1 + y2) / 2 - up * dx * 0.3];
  const middle = [(x1 + 2 * bend[0] + x2) / 4, (y1 + 2 * bend[1] + y2) / 4];
  return { d: `M${x1} ${y1}Q${bend.join(' ')} ${x2} ${y2}`, bend, middle, heading: round((Math.atan2(dy, dx) * 180) / Math.PI) };
}
/** The part of the map that holds these points with room around them: a neighbour is brought near. */
function viewOf(points) {
  const [xs, ys] = [0, 1].map(axis => points.map(point => point[axis]));
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const room = Math.max(44, 130 - width / 2);
  return [left - room, top - 46, width + 2 * room, height + 92];
}

/** The way from `way` and `country`: the nine ways at first, then the one that was chosen, drawn from where the parcel leaves. Decorative. */
export function RouteMap({ lang, way, country, vietnam, className }) {
  const end = own(ENDS, country);
  const ways = end ? [country] : FEATURED;
  const arcs = ways.map(id => ({ id, ...(way === 'in' ? arcOf(ENDS[id], HUB) : arcOf(HUB, ENDS[id])) }));
  const view = viewOf([HUB, ...ways.map(id => ENDS[id]), ...arcs.map(({ middle }) => middle)]);
  // About a pixel in the space the map has on a desktop, whether its width or its height limits it: names and points keep their size on every way.
  const unit = round(Math.max(view[2] / 806, view[3] / 258));
  // Each name is on the side of its point that the arc does not come from.
  const name = (point, text) => (
    <text x={point[0]} y={point[1] + (arcs[0].bend[1] < point[1] ? 27 : -15) * unit} textAnchor="middle" fontSize={14.5 * unit} strokeWidth={4 * unit} className="fill-navy stroke-white/85 font-semibold [paint-order:stroke]">{text}</text>
  );
  const layer = { viewBox: view.join(' '), fill: 'none' };
  return (
    <div aria-hidden="true" className={cn('text-brand', className)}>
      {/* The land fades out behind the page's title; the way itself never does. */}
      <svg {...layer} className="absolute inset-0 size-full [mask-image:linear-gradient(to_right,transparent,#000_26%)]"><use href="#world-land" className="fill-[#bcdaf6]" /></svg>
      <svg {...layer} className="absolute inset-0 size-full">
        {arcs.map(({ id, d, middle, heading }) => (
          <g key={`${way}-${id}`}>
            <path d={d} pathLength="1" stroke="currentColor" strokeWidth={(end ? 3 : 1.6) * unit} strokeLinecap="round" className={cn('transition-[stroke-dashoffset] duration-700 ease-out [stroke-dasharray:1] [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1]', !end && 'opacity-45')} />
            <circle cx={ENDS[id][0]} cy={ENDS[id][1]} r={(end ? 6.5 : 4) * unit} fill="#fff" stroke="currentColor" strokeWidth={2.5 * unit} />
            {end && (
              <g transform={`translate(${middle.join(' ')}) rotate(${heading + 45}) scale(${unit})`}>
                <circle r="19" fill="#fff" />
                <Plane x="-11" y="-11" width="22" height="22" strokeWidth="1.8" />
              </g>
            )}
          </g>
        ))}
        <circle cx={HUB[0]} cy={HUB[1]} r={16 * unit} fill="currentColor" opacity="0.16" />
        <circle cx={HUB[0]} cy={HUB[1]} r={7 * unit} fill="currentColor" stroke="#fff" strokeWidth={2.5 * unit} />
        {end && name(end, destinationName(country, lang))}
        {name(HUB, vietnam)}
      </svg>
    </div>
  );
}
