/** Days, hours, minutes and seconds from `now` to `ends` (milliseconds), as the clock shows them: two digits, except the days. A second that has begun counts, so zero is the moment itself. */
export function leftUntil(ends, now) {
  const seconds = Math.max(0, Math.ceil((ends - now) / 1000));
  const two = number => String(number).padStart(2, '0');
  return [String(Math.floor(seconds / 86_400)), two(Math.floor(seconds / 3600) % 24), two(Math.floor(seconds / 60) % 60), two(seconds % 60)];
}

/**
 * Sets the event right before it is first painted, by the visitor's clock: the homepage is a page made earlier, up to hours ago, so it has
 * no figures and the event may be over. The browser runs this as it reads the page (HomeEvent.jsx writes it there as text), so it can use
 * nothing from outside itself but `left`, which is `leftUntil`.
 */
export function beforePaint(left, ends, until) {
  const event = document.currentScript.closest('[data-home-event]');
  const now = Date.now();
  event.hidden = now >= until;
  const figures = left(ends, now);
  for (const [i, figure] of event.querySelectorAll('[data-figure]').entries()) figure.textContent = figures[i];
}
