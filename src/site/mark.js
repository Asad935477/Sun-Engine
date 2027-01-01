// The Sun engine mark: the plant seen from straight above. A walled ring, cut open by one line of light, with the hot core in the middle.
const A = Math.tan(Math.PI / 8);
export function halves({ R = 44, r = 27, gap = 7, slide = 0 } = {}) {
  // two C shapes, half a turn apart, as lists of points
  const e = gap / 2 / Math.SQRT2,
    corner = (q) => (q * (1 + A)) / 2,
    m = corner(R),
    n = corner(r),
    s = slide / Math.SQRT2;
  const one = [
    [m - e, -m - e],
    [R * A, -R],
    [-R * A, -R],
    [-R, -R * A],
    [-R, R * A],
    [-m - e, m - e],
    [-n - e, n - e],
    [-r, r * A],
    [-r, -r * A],
    [-r * A, -r],
    [r * A, -r],
    [n - e, -n - e],
  ].map(([x, y]) => [x + s, y - s]);
  return [one, one.map(([x, y]) => [-x, -y])];
}
export const octagon = (q) => [
  [q * A, -q],
  [q, -q * A],
  [q, q * A],
  [q * A, q],
  [-q * A, q],
  [-q, q * A],
  [-q, -q * A],
  [-q * A, -q],
];
export const path = (pts) => 'M' + pts.map((p) => p.map((v) => +v.toFixed(2)).join(' ')).join('L') + 'Z';

/** Draws the mark into an svg. Change now, then call set(): gap opens the cut, slide moves the halves along it.
 *  Before the cut it is one single ring. Two halves that only touch would already show a thin line between them. */
export function drawMark(svg) {
  const now = { gap: 0, slide: 0 };
  const ring = path(octagon(44)) + path(octagon(27));
  svg.innerHTML = `
    <path class="h0" fill-rule="evenodd" d="${ring}"/>
    <path class="h1"/>
    <path class="ray" d="M-300 300L300 -300"/>
    <path class="core" d="${path(octagon(9.5))}"/>`;
  const parts = [0, 1].map((i) => svg.querySelector('.h' + i));
  const set = () => {
    const d = now.gap ? halves({ ...now, r: 27 - (2 * now.slide) / 9 }).map(path) : [ring, ''];
    parts.forEach((el, i) => el.setAttribute('d', d[i]));
  };
  return { now, set };
}

/** The mark the way it is used as a logo. */
export const logo = () =>
  halves({ gap: 7, slide: 9, r: 25 })
    .map((h) => `<path d="${path(h)}"/>`)
    .join('') + `<path class="core" d="${path(octagon(9.5))}"/>`;
