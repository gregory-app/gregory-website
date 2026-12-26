# gregory.work

The public site of Gregory: one static page, no build step. It is for the owners of small product brands and
shops. The page is a run of full screens: the first words over a city, a big brand's floor of people folding into one
mark, a film, three owners, the jobs Gregory does one by one (boxes, shop, ads, weather, news), the model, the agents,
the app, and a way to join the beta.

Everything here is public, the history included. Never a real customer's name, figures or files.

| | |
|---|---|
| `index.html` | the page, finished and readable by itself |
| `site.css`, `site.js` | its look and its screens; the bar, the cities behind the first words, the form |
| `live.js`, `live.css` | what moves under the scroll, and the live cards and charts |
| `scenes.js`, `scenes.css` | the team's screens: the drawn ones (people, shelves, rain) and the cards on them |
| `film.css`, `film.js` | the film on its screen |
| `lens.js` | the glass that bends what is behind its rim (Chromium only; elsewhere a blur) |
| `media/film/` | the film and the quiet cities behind the first screen, each in a wide and a tall cut |
| `media/app/` | pictures of the app, taken by one command (below), and where each mark stands in them (`overview.json`) |
| `media/people/`, `media/cities/` | stills from the film, two evening city photographs, and a street out of focus |
| `media/logos/` | the services' own logo files, as they came. Square and the warehouse are plain drawings |
| `cfos/`, `startups/` | old addresses, still working: they forward to "Your current models" and to the form |

Preview with a server at the root (paths are absolute): `python3 -m http.server`. That server cannot send part of a
file, so jumping inside the film works only on the real site or on a server that can.

## The screens and the scroll

- Inside a `.group` the next screen slides over the one before. A `.long` one holds still while it plays out: the
  crowd folds into the mark, the three owners go past sideways, and the app grows until it fills the window, draws itself
  and scrolls.
- `live.js` puts `.pins` on the page when it may do this. For less motion, in a window lower than 560 px (a phone on its
  side) and without script, the same screens simply follow one another and every chart stands finished.
- A screen is as tall as a phone's window ever gets, and its content as short (`--tail`), so a browser's bars hide nothing.
- What nobody can see does not move, and the button on the first screen holds everything still.
- The links go to `.at` marks, which stand in the flow where a screen that sticks cannot.

## The live cards

The cards and charts on the page are the app's own, drawn again in `live.js` and `live.css` so they can move and be
touched: drag the coats, press a shelf, pick a day, move the forecast, say yes to an agent. Their figures are the example books in
`scripts/pictures/seed.py`; change both together. When the app's cards change, retake the pictures and set
`scripts/pictures/app-cards/` beside the page.

The app's Overview is not drawn again. It is two pictures of the real page, with and without its marks, and
`overview.json` says where each mark stands, so the real pixels draw themselves.

The model's twelve months are the app's own forecast of those books (Analytics, Download), and its three sliders use the
shares of sales in that file's Settings. The ads, weather and news figures are examples, drawn by hand in `scenes.js`.

**What is live and what is not is on each screen** (`.now`): "Working today" only for what the released app does, "Next to
join" for the rest. When a job is released, change its line.

## The film

89 seconds, 60 frames a second, H.264, on a screen of its own: `film-wide.mp4` (1920x1080, 40 MB) and, on a phone,
`film-tall.mp4` (780x1690, 26 MB). GitHub refuses a file over 100 MB, and every version ever committed stays in the
history, so replace these rarely.

- **It plays by itself, without sound,** once half of it is on the screen, and waits when it is scrolled past, covered
  or in a hidden tab. The bar steps back while it plays. A button pauses it, and a pause somebody pressed is kept. At the end it offers the way in and "Play again".
- **The page comes first.** Nothing of the film loads until somebody reaches it. For less motion or less data, and in a
  browser that will not start it, there is a Play button instead. If it does not load, it says so and the page stays whole.
- **Everything over the film is HTML,** drawn from the film's clock in `film.js` (`SAY` for the lines, `T` for the
  moments) and sized by its screen, so a word can change without a new film.
- **The sound is in the files and off.** `SOUND` in `film.js` brings it back, with its button and the `m` key.
- **Behind the first words** a short loop of cities (5 to 7 MB) moves slowly, once the page has loaded. It is skipped for
  less motion and less data, and has a button that holds it still.

Sam, Jim and Lauren, their shops and every figure are examples: never present them as customers, reviews or results. The
people are actors from stock clips (Mixkit, Pixabay). The city photographs are from Unsplash.

## The pictures of the app

```bash
scripts/pictures/retake.sh ~/gregory
```

It copies the app's released code (`origin/main` as last fetched) to a temporary folder, builds it, fills a throwaway
database with three made-up companies (`seed.py`), and takes every picture (`shoot.py`), dark and at dusk, with the app's own cards beside them in
`scripts/pictures/app-cards/`, which git leaves out. About three
minutes. One picture alone: `scripts/pictures/retake.sh ~/gregory origin/main overview`.

Every figure in them was worked out by the app from the made-up books, shop and warehouse lists. No AI model is called:
the answer on the Ask screen is word for word the one the app gives from the books alone. If a screen's words change, `shoot.py` stops
and names the card it could not find. When a picture changes shape, change its `width` and `height` in `index.html`.

`media/share.jpg` is what a link to the site shows: `python scripts/pictures/share.py`, with the site being served.

## The form

`#contact-form` posts to a Google form, "Gregory beta", which adds a row to a sheet and sends an email. Each field's
`name` is the number Google gave that question, so a new form or a new question needs its own numbers here. Without
script the browser posts it by itself and shows Google's thank-you page. Google does not let the page read its answer: a
wrong number fails without a word, so after any change send one and look in the sheet.

## The look

Dark, always. Few words, pictures first. One accent, emerald `#34c08b`; the system's own font; every button a pill.
Words read at 4.5:1 or better over any picture. Glass is for what floats: the bar and the see-through buttons. In
Chromium `lens.js` gives each one SVG filter drawn to its size, alone in `backdrop-filter` (Chrome drops a `url()` chained
with `blur()`). Tests: `node --test tests/*.test.js`.

## Putting it live

GitHub Pages serves this repository at https://gregory.work (`CNAME`). A push to `main` publishes it
(`.github/workflows/pages.yml`). When GitHub's own runners take no jobs, start that workflow by hand and name another
runner. `docs/`, `tests/` and `scripts/` are published with the rest; `robots.txt` keeps search engines out of them.
