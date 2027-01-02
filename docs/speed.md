# Keeping it smooth

These things made it stutter once. Please keep them in mind when you change something:

- **Building the plant needs the whole computer.** So the loading screen only uses turns and sizes, which the browser can move by itself. The logo comes after that, and the plant is not drawn until the cut opens.
- **A camera that looks almost straight up or down spins easily.** If its direction passes the vertical, the picture turns around itself in an instant. In `src/data/film.js` keep it looking a little to the same side in every row.
- **GSAP rounds pixel values to whole numbers.** A line that is 1 long then jumps from nothing to finished. Use `autoRound: false`, a longer line, or `element.animate()` like `src/site/opening.js`.
- **Changing the picture quality takes about a tenth of a second.** `src/site/quality.js` does it before the site opens or while nothing moves.
- **Late pictures do not mean a slow device.** The browser also slows down a window in the background. So the quality only changes after a real measurement, or when the graphics chip itself reports that it is late.
- **Never change a CSS variable on the whole page in every picture.** The browser then works out every element again and stops for a moment every few seconds. Change `transform` or `opacity` on the one element.
- **No `filter: blur` or `drop-shadow` on something that moves.** Two wide, faint lines behind the bright one look the same.

## How the quality is chosen

There are six levels, in `LEVELS` in `src/world/engine.js`. They differ in the number of pixels, the soft focus, the smooth edges, the size of the shadows and the amount of steam.

1. **Before the site opens**, it draws a few pictures and measures how long they take. If that is too slow, it goes to a lighter level.
2. **On a fast screen** with 120 or 144 pictures a second, it draws every second one if all of them would be too much. Fewer pictures that are all on time look smoother.
3. **While the site runs**, a better level is only tried once, and only while nothing moves.
4. **If the graphics chip falls behind**, the level goes down at once, and at most two pictures may wait.

## If it freezes

Open the site with `?record`. The window says how long the picture stood still, and if the page, the graphics chip or the whole browser was late.

Check the free memory of the computer too. When there is almost none left, for example with many open tabs, Windows moves things to the disk, and then any 3D page can stand still for seconds.
