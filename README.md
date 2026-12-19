# DS-HS Theme

A dark, tactical theme system for Home Assistant dashboards, inspired by the mood of *Death Stranding*: contour-line backgrounds, ice-blue lines, amber highlights, and wording like **Timefall**, **Odradek** and **Sealed** (with a one-click switch to plain words).

It's not just colours. You get a set of **element cards** you pick from the normal card picker and set up in the visual editor, plus **Home Assistant themes** that style the rest of the UI to match.

![Sections dashboard](docs/img/sections.png)

| Wall tablet (`ds-panel`, fit-to-screen) | Phone | Themed control sheet | Plain wording |
|---|---|---|---|
| ![](docs/img/panel-tablet.png) | ![](docs/img/phone.png) | ![](docs/img/phone-alarm-sheet.png) | ![](docs/img/phone-plain-knots.png) |

## What's inside

| Card | Use it for |
|---|---|
| `ds-header` | Big title (“Safehouse // Knot 01”), network status, clock, weather + Timefall warning |
| `ds-timefall` | Rain/snow warning banner for the next hours; hides itself when it's dry |
| `ds-security` | Entrance (lock), Alarm and Lockdown tiles with themed control sheets, keypad and hold-to-confirm |
| `ds-camera` | Camera feed with scan-frame overlay; snapshot or live stream |
| `ds-climate` | Thermostat gauge with target ± (single or heat/cool range) and window sensors |
| `ds-lights` | Drag-to-dim bars and toggle buttons, optional “All off” |
| `ds-curtains` | Window/door curtain visualisation you can drag, with ▲ ■ ▼ and preset buttons |
| `ds-atmosphere` | Weather now + hourly forecast tiles + indoor air sensors |
| `ds-pollen` | Pollen levels with low/high thresholds |
| `ds-orders` | Calendar agenda across several calendars |
| `ds-knots` | Rooms on a strand: temperature, inline heating control, buttons, curtain presets (great on phones) |
| `ds-button` | A single themed button for any entity, script or scene |
| `ds-panel` | Full-screen layout for wall tablets: scales a 1280×800 design to fill the screen exactly |

All options are listed in **[docs/cards.md](docs/cards.md)**.

Themes (in `themes/ds-strand.yaml`):

- **DS Strand**: ice blue and amber, Death Stranding wording
- **DS Strand · Plain**: same look, ordinary words (Locked, Armed, Rain…), handy for guests
- **DS Strand · Amber**: warm amber lines instead of ice blue

## Install

### 1. The cards (HACS)

1. HACS → ⋮ → **Custom repositories** → add `https://github.com/Voxvalve/DS-HS-Theme`, type **Dashboard**.
2. Find **DS-HS Theme** in HACS and download it. HACS adds the resource for you.
3. Reload the browser (on tablets: clear the Fully Kiosk cache or restart the app).

<details><summary>Manual install</summary>

1. Copy `dist/ds-hs-theme.js` to `config/www/ds-hs-theme.js`.
2. Settings → Dashboards → ⋮ → **Resources** → add `/local/ds-hs-theme.js?v=1` as a **JavaScript module**.
3. When you update the file, bump `?v=1` to `?v=2` so browsers fetch the new version.
</details>

### 2. The themes

1. Copy `themes/ds-strand.yaml` to `config/themes/`.
2. Make sure `configuration.yaml` loads themes:
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
3. Run **Developer tools → Actions → `frontend.reload_themes`**.
4. Pick the theme per dashboard view (Edit view → *Theme*) or for your whole profile.

The fonts are bundled inside the card file, so it works offline and on old tablets.

## Build a dashboard in the UI

1. Create a dashboard (or a new view) and set the view theme to **DS Strand**.
2. **+ Add card** → search **DS** → pick an element.
3. Fill in the visual editor: entities, names, lists (curtains, buttons, calendars…) with drag-to-reorder.
4. Drag and resize cards in the sections grid like any other card.

That's it. Each card has sensible defaults and looks right on phones and tablets.

### Wall tablets

For a kiosk tablet use a **panel** view with one `ds-panel` card. It lays out columns of DS cards and scales the whole thing to fit the screen with no scrolling. See [`examples/tablet-kiosk.yaml`](examples/tablet-kiosk.yaml).

The bundle is built for Chrome 95, so it runs on old Android 5 tablets with Fully Kiosk.

### Examples

- [`examples/tablet-kiosk.yaml`](examples/tablet-kiosk.yaml): 1280×800 wall tablet
- [`examples/sections.yaml`](examples/sections.yaml): office dashboard in the sections view
- [`examples/phone.yaml`](examples/phone.yaml): phone dashboard

Paste one into *Edit dashboard → ⋮ → Raw configuration editor* and swap in your own entity IDs.

## Wording

Each card follows the theme's `ds-lingo` value (`ds` or `plain`). You can override it per card with `lingo: plain`.

| Plain | DS |
|---|---|
| Rain / Snow | Timefall |
| Security | Odradek |
| Locked / Unlocked | Sealed / Unsealed |
| Armed / Disarmed | Scanning / Dormant |
| Alarm triggered | BT detected |
| Rooms | Knots |
| Calendar | Orders |
| Pollen | Airborne |

## Customising colours

Every colour is a theme variable, so you can make your own variant by copying a theme block and changing:

`ds-ice`, `ds-gold`, `ds-ok`, `ds-alert` (main colours), `ds-bg`, `ds-panel`, `ds-sheet` (backgrounds), `ds-text`, `ds-muted`, `ds-line`, `ds-line-strong`, and `ds-lingo`.

## Development

```bash
npm install
npm run build      # → dist/ds-hs-theme.js
npm run watch      # rebuild on change
```

Cards are plain web components (no framework) in `src/cards/`; shared code is in `src/core/`. Commit the rebuilt `dist/ds-hs-theme.js` with your changes; CI checks that it's up to date.

## Disclaimer

This is an unofficial, fan-made theme. It's not affiliated with or endorsed by Kojima Productions or Sony Interactive Entertainment. It contains no game assets; all graphics are original, and the fonts are open-source (Barlow, Barlow Condensed, IBM Plex Mono, SIL OFL).

MIT licensed.
