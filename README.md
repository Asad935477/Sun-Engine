# Sun engine

![The plant at sunrise, with the words Sun engine behind the tower](docs/images/start.jpg)

A solar power plant that runs all night on this morning's sun. Scroll and follow one line of light through it, or step inside eight machines and run them yourself.

Made by Asad Khan, 2026.

## What is inside

- **The film.** One day in the plant, from sunrise to the lights of the town at night. You move through it by scrolling, or let it play.
- **Eight machines.** Mirrors, tower, salt tanks, steam maker, turbine, cooling tower, stepped well and sun clock. You run each one by hand, and some can be taken apart.
- **The plan.** The whole plant from straight above.
- **Right now.** The plant at the time of your own clock.
- **Facts.** The real numbers behind it, with their sources.
- **Sound.** The browser makes the sounds of the plant while you listen, and the music follows the film. Both can be turned off.

| | |
| --- | --- |
| ![A ray of light over the mirrors](docs/images/mirrors.jpg) | ![Glowing salt in an open tank](docs/images/salt.jpg) |
| ![The town at night, drawn in lines](docs/images/night.jpg) | ![The turbine with its steam valve](docs/images/turbine.jpg) |

There are no 3D models: every machine is drawn by code, with [three.js](https://threejs.org) and [GSAP](https://gsap.com).

## Run it

There is nothing to install or build. The site only has to come from a web server, because browsers do not load modules from a double-clicked file.

```
python -m http.server 5178
```

Then open http://localhost:5178

You need to be online, because the two libraries and the fonts come from the internet.

## Put it online

Upload this folder as it is. On Vercel choose "Other" as the framework and leave the build command empty. `404.html` is picked up by itself.

Then open `index.html` and change `assets/share.jpg` in the `og:image` line to the full address, for example `https://your-address/assets/share.jpg`. Some apps show no picture in a shared link without it.

## Browsers

It needs WebGL 2, which all current browsers have. It was tested in Firefox and Edge on Windows. Safari and real phones are not tested yet.

The site measures the device before it opens and chooses a picture quality that suits it. Visitors who asked their device for less motion get no opening.

## More

| | |
| --- | --- |
| [docs/how-it-works.md](docs/how-it-works.md) | where everything is, and how to change it |
| [docs/speed.md](docs/speed.md) | what keeps it smooth |
| [CHANGELOG.md](CHANGELOG.md) | what is new |
| [CONTRIBUTING.md](CONTRIBUTING.md) | reporting problems and working on it |
| [CREDITS.md](CREDITS.md) | libraries, fonts, music |
| [LICENSE.md](LICENSE.md) | what you may do with it |
