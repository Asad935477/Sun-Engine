// Right now: the plant at the time it is where you are.
import { $, app, put } from '../app.js';
import { clock, hourNow, liveWords } from '../data/machines.js';
import { liveState, stored } from '../world/state.js';
import { flight } from '../site/flight.js';
import { turn } from '../site/turn.js';

let forced = null; // another hour, for testing
/** The hour that everything about right now uses. */
export const hour = () => forced ?? hourNow();
/** Writes the time, what happens in the plant, and how full the tank is. */
export function tell(time, words, full) {
  const h = hour();
  put(time, clock(Math.floor(h * 60) / 60));
  put(words, liveWords(h));
  put(full, Math.round(stored(h) * 100) + ' %');
}

export const nowPage = {
  drift: 0.012,
  force(h) {
    forced = h;
  },
  run(dt, time) {
    const S = flight.draw(liveState(hour(), turn, app.engine), time, dt);
    tell($('#nowclock'), $('#nowsay'), $('#nowfull'));
    return { S, nightMenu: S.front > -30 };
  },
};
