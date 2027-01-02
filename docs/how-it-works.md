# How it works

**How it works in one sentence:** in every picture the page you are on makes a state (`world/state.js`), `site/flight.js` blends it with the last one if you are on the way, and `world/engine.js` draws it.

## Where things are

```
index.html        all texts, the order the pages stand in, and the loading screen
style.css         how the texts, buttons and pages look
assets/           icons, the share picture, the music
logo/             the logo in all versions, and the script that draws it
src/
  main.js         starts everything and runs every picture. Read this first
  app.js          short helpers and what every file has to know
  math.js         clamp, mix, follow, spring

  data/           change the site here, no other code needed
    film.js       the film as a table: camera, time of day, chapters
    machines.js   the eight machines: texts, sliders, numbers, tasks
    names.js      the names in English and Japanese
    marks.js      the small signs of the machines

  world/          the 3D plant. Knows nothing about pages
    state.js      what one picture is made of: a "state"
    engine.js     draws a state
    film.js       turns the table of the film into states
    plant.js      builds the machines, the wall, the land and the town
    parts.js      the parts they are made of: solids together with their lines
    materials.js  the shaders: day and night, lines, sky, melting
    mirrors.js, sphere.js     mirrors, and the ball of light around the head of the tower
    beam.js, drift.js, strings.js    the line of light, steam and dust, the strings of the cooling tower
    lens.js       soft focus, glow, grain

  pages/          one file for every place you can go
    film.js  machine.js  plan.js  now.js  facts.js  tour.js

  site/           everything around the pages
    places.js     the list of places and how to get from one to the next
    flight.js     the camera flights between them
    opening.js, ending.js, wipe.js, mark.js      the logo and its scenes
    scroll.js, turn.js                           soft scrolling, looking around
    sound.js, music.js, soundbutton.js           the plant's sounds, the music, and the two buttons
    quality.js    finds the picture quality that suits a device
    recorder.js   ?record: finds out why the site freezes
```

## Common changes

| I want to                            | Do this                                                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| move the camera in the film          | change a row in `SHOTS` in `src/data/film.js`, then open `?p=0.35` with the moment you changed                          |
| make a chapter come earlier or later | `from` and `to` in `CHAPTERS`, same file                                                                                |
| change a text of a machine           | `lead`, `tags` or `say` in `src/data/machines.js`                                                                       |
| add a machine                        | build it in `plant.js`, add its name and height to `PARTS` in `state.js`, then its entry in `machines.js` |
| add a page                           | a new file in `src/pages/` with `run(dt, time)`, one line in `PLACES` in `src/site/places.js`, its part in `index.html` |
| make flights faster or slower        | `time` in `src/site/flight.js`                                                                                          |
| change a colour                      | the first lines of `style.css` and of `src/world/materials.js`                                                          |

When you add a file, add it to the `modulepreload` lines in `index.html` too. The site works without that, but loads faster with it. The code is formatted with [Prettier](https://prettier.io), its settings are in `.prettierrc.json`.

The scroll does not follow the times in `SHOTS` evenly. It gives a moment more room when the camera has much to do in it, so the film never stops and never rushes. `makePace` in `src/world/film.js` works that out by itself, so you never have to.

## Test addresses

- `?p=0.35` opens the film at one moment, from 0 to 1
- `?quick` skips the opening, for example `?quick#turbine`
- `?quick&test` also measures the device like the opening does. `site.costs` and `site.e.level` in the console show the result
- `?debug` keeps the opening and puts `window.site` in the console
- `?record` shows a small window that writes down every freeze and what caused it
