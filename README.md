# melvin-st44

The DampSauna **Melvin** sauna portal at `https://melvin.st44.no/` (ST-3341, plan on ST-3316).
Guests scan the QR code or tap the NFC tag on the sign in the sauna and get one page with four
buttons: Google review, book the next sauna, Instagram, Facebook.

Built from Ida's prototype v1 and design guide (ST-3318), design A (dark), approved by Stig on
ST-3323. Do not redesign here; change the design on a task first.

## What is deployed

`site/` **is** the built folder. There is no build step: nginx serves the files as they are.

| File | What it is |
|---|---|
| `site/index.html` | The page. Norwegian text is in the HTML, so it works without JS. |
| `site/style.css` | All styles. Public Sans is self-hosted in `site/fonts/` (OFL, `OFL.txt`). |
| `site/app.js` | Language (NO default, `?lang=en` / `?lang=no`, EN/NO switch, choice kept in `localStorage` `damp-lang`) and the booking link with today's Oslo date. |
| `site/img/` | Melvin photo (hero) and the white DAMP logo. |
| `site/healthz` | Returns `ok`. |

No tracking, no cookies, no third-party requests: the browser test fails if the page loads anything
from another origin.

## Check

```
npm ci
npm run lint    # html-validate
npm test        # unit tests: language choice, booking date (Europe/Oslo)
npm run e2e     # Chromium at 320 and 390 px, NO and EN: copy, four links, switch + memory,
                # no-JS fallback, no horizontal scroll, 44 px targets, axe WCAG 2.2 AA, healthz
SHOTS=shots npm run e2e   # also saves 390 px screenshots
npm run serve   # http://127.0.0.1:8080/
```

CI (`.github/workflows/check.yml`) runs all of it and uploads `site/` and the screenshots.

## Deploy (Bob, on spzmf)

Fetch `site/` from a given commit into the web root (the repo is public, no token needed):

```
mkdir -p /srv/melvin-st44 && curl -fsSL https://codeload.github.com/tidemann/melvin-st44/tar.gz/<commit> | tar -xz -C /srv/melvin-st44 --strip-components=2 melvin-st44-<commit>/site
```

The nginx server block for `melvin.st44.no` needs only `root` on that folder and
`index index.html;`. Suggested cache rule: `Cache-Control: no-cache` for `index.html` and `app.js`
(so the date and text are fresh), long cache for `fonts/` and `img/`.

Undo: run the same command with the previous commit.

## Open points

- The hero photo is the low-resolution crop from the booking page that the prototype used. Swap
  `site/img/melvin.jpg` for DampSauna's original (at least 1200 px wide, under 200 KB) when it comes.
- The logo is a PNG; ask DampSauna for an SVG.
- The Google listing shows the address Fløtninga 5, Skien; DampSauna should confirm it.
