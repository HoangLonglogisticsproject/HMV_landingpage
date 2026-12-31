// The server's clock, kept going by the device's own: one that is set wrong changes nothing, and the hours a computer slept are counted.
// The best of what the pages of this visit said: each arrives a little late, and one the router kept for the Back button much later.
let ahead = Number.NEGATIVE_INFINITY;

/** A page rendered at the server's `now` is here. */
export const heard = now => {
  ahead = Math.max(ahead, now - Date.now());
};

export const serverNow = () => Date.now() + ahead;
