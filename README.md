# DS-HS Theme

A dark, tactical theme system for Home Assistant dashboards, inspired by the mood of *Death Stranding*: contour-line backgrounds, ice-blue lines, amber highlights, and wording like **Timefall**, **Odradek** and **Sealed** (with a one-click switch to plain words).

It's not just colours. You get:

- **14 element cards** you pick from the normal card picker and set up in the visual editor
- **Menus**: themed control sheets like the alarm one, where *you* choose the buttons and what each does. They work from DS cards and from any other card.
- **A dashboard generator** that builds a complete DS dashboard from your areas in one step
- **Home Assistant themes** that style the rest of the UI to match

![Sections dashboard](docs/img/sections.png)

| Wall tablet (`ds-panel`, fit-to-screen) | Phone | Themed control sheet | Plain wording |
|---|---|---|---|
| ![](docs/img/panel-tablet.png) | ![](docs/img/phone.png) | ![](docs/img/phone-alarm-sheet.png) | ![](docs/img/phone-plain-knots.png) |

## What's inside

| Card | Use it for |
|---|---|
| `ds-header` | Big title (“Safehouse // Knot 01”), network status, clock, weather + Timefall warning |
| `ds-timefall` | Rain/snow warning banner for the next hours; hides itself when it's dry |
| `ds-security` | Entrance (lock), Alarm and Lockdown tiles with themed control sheets, keypad and hold-to-confirm, plus your own extra buttons and tiles |
| `ds-camera` | Camera feed with scan-frame overlay; snapshot or live stream |
| `ds-climate` | Thermostat gauge with target ± (single or heat/cool range) and window sensors |
| `ds-lights` | Drag-to-dim bars and toggle buttons, optional “All off” |
| `ds-curtains` | Window/door curtain visualisation you can drag, with ▲ ■ ▼ and preset buttons |
| `ds-atmosphere` | Weather now + hourly forecast tiles + indoor air sensors |
| `ds-pollen` | Pollen levels with low/high thresholds |
| `ds-orders` | Calendar agenda across several calendars |
| `ds-knots` | Rooms on a strand: temperature, inline heating control, buttons, curtain presets (great on phones) |
| `ds-tiles` | Status tiles that open **your own menus** (garage, scenes, media…) or run any action |
| `ds-button` | A single themed button; toggles, runs any action, or opens your own menu |
| `ds-panel` | Full-screen layout for wall tablets: scales a 1280×800 design to fill the screen exactly |

All options are listed in **[docs/cards.md](docs/cards.md)**. Menus have their own guide: **[docs/menus.md](docs/menus.md)**.

Themes (installed automatically):

- **DS Strand**: ice blue and amber, Death Stranding wording
- **DS Strand · Plain**: same look, ordinary words (Locked, Armed, Rain…), handy for guests
- **DS Strand · Amber**: warm amber lines instead of ice blue

## Install

One Marketplace (HACS) entry installs everything: the cards **and** the themes.

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Voxvalve&repository=DS-HS-Theme&category=integration)

1. Click the button above, or go to HACS → ⋮ → **Custom repositories** → add `https://github.com/Voxvalve/DS-HS-Theme` with type **Integration**.
2. Open **DS-HS Theme** → **Download**, then **restart Home Assistant**.
3. **Settings → Devices & services → + Add integration → DS-HS Theme** → Submit.
4. Reload the browser on each device (on Fully Kiosk: clear the cache).

That's all:

- The cards load on every dashboard. There's no resource to add.
- **DS Strand**, **DS Strand · Plain** and **DS Strand · Amber** appear in the theme lists (your profile, and Edit view → Theme). They're written to `config/themes/ds_hs_theme/` and work even if your `configuration.yaml` has no themes folder.

> **Moving from the old "Dashboard" version (1.x)?** Do this once:
> 1. HACS → **DS-HS Theme** → ⋮ → **Remove**. This removes the old card file and its dashboard resource. If you added `/local/ds-hs-theme.js` by hand, delete that resource and file too, and any `ds-strand.yaml` you copied into `config/themes/`.
> 2. HACS → ⋮ → **Custom repositories**: if DS-HS Theme is still listed as *Dashboard*, delete that entry.
> 3. Follow the four steps above (type **Integration**).
>
> Your dashboards don't need any changes.

<details><summary>Manual install (no automatic updates)</summary>

1. Copy `custom_components/ds_hs_theme/` from the [latest release](https://github.com/Voxvalve/DS-HS-Theme/releases/latest) into `config/custom_components/`.
2. Restart Home Assistant, then add the integration as in step 3 above.
</details>

## Updates

New versions show up like any other update:

1. **Settings** gets an update badge, and **Settings → Updates** lists **DS-HS Theme** with the version and what's new.
2. Press **Install**, then **restart Home Assistant** when it asks (as for any integration).
3. Reload the browser on each device (Fully Kiosk: clear cache or restart the app).

Cards and themes update together. HACS checks GitHub for new versions on its own schedule. To check right away: HACS → ⋮ → **Update information**.

To get a phone notification as well, add an automation on the update entity HACS created (`update.ds_hs_theme_update`), triggered when its state changes to `on`.

The full history is in [CHANGELOG.md](CHANGELOG.md).

## Make a new dashboard

### Option A: generate it (1 minute)

1. **Settings → Dashboards → + Add dashboard → New dashboard from scratch**, name it and open it.
2. **⋮ → Edit dashboard → ⋮ → Raw configuration editor**, replace everything with:
   ```yaml
   strategy:
     type: custom:ds-strand
   ```
3. Save. You get a home view (header, Timefall, Odradek, camera, all rooms as Knots, atmosphere, calendar) and one view per area (climate, lights, curtains, cameras, tiles for locks/fans/media/garage doors).

![Generated dashboard](docs/img/auto-dashboard.png)

Options:

```yaml
strategy:
  type: custom:ds-strand
  title: Safehouse             # default: your home's name
  theme: DS Strand             # or "DS Strand · Plain" / "DS Strand · Amber"
  areas: [kitchen, office]     # only these areas, in this order
  exclude_areas: [garage]
  area_views: true             # one view per area
```

It only uses devices that are assigned to areas. To tweak the result, choose **⋮ → Take control**: the dashboard becomes a normal one you can edit card by card.

### Option B: build it in the UI

1. Create a dashboard (or a new view) and set the view theme to **DS Strand**.
2. **+ Add card** → search **DS** → pick an element.
3. Fill in the visual editor: entities, names, lists (curtains, buttons, calendars…) with drag-to-reorder.
4. Drag and resize cards in the sections grid like any other card.

Each card has sensible defaults and looks right on phones and tablets.

### Option C: start from an example

Paste a file from [`examples/`](examples) into the raw configuration editor and swap in your entity IDs.

## Menus

Tap a tile and a DS control sheet slides up with exactly the buttons you chose, just like the alarm menu.

| Your own menu | From a normal HA tile | Extra button on the alarm sheet |
|---|---|---|
| ![](docs/img/menu-garage.png) | ![](docs/img/menu-from-ha-tile.png) | ![](docs/img/menu-alarm-custom.png) |

Each button can run **any Home Assistant action** (actions, scripts, scenes, toggle, navigate, URL, details, Assist), light up while an entity is in a given state, require **hold to confirm** or a **confirm dialog**, and use the **code keypad**. Set it all up in the visual editor:

![Tile & menu editor](docs/img/editor-tiles.png)

Menus work on `ds-tiles`, `ds-button`, the Odradek card (extra buttons on the entrance/alarm sheets, extra tiles) and from **any card** via `fire-dom-event`. See **[docs/menus.md](docs/menus.md)**.

## Wall tablets

For a kiosk tablet use a **panel** view with one `ds-panel` card. It lays out columns of DS cards and scales the whole thing to fit the screen with no scrolling. See [`examples/tablet-kiosk.yaml`](examples/tablet-kiosk.yaml).

The bundle is built for Chrome 95, so it runs on old Android 5 tablets with Fully Kiosk.

## Examples

- [`examples/tablet-kiosk.yaml`](examples/tablet-kiosk.yaml): 1280×800 wall tablet
- [`examples/sections.yaml`](examples/sections.yaml): office dashboard in the sections view
- [`examples/phone.yaml`](examples/phone.yaml): phone dashboard
- [`examples/menus.yaml`](examples/menus.yaml): tiles with menus, a menu button, custom alarm buttons, and a menu on a standard HA tile
- [`examples/generated.yaml`](examples/generated.yaml): the dashboard generator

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

## Camera feed is choppy?

Look at the chip in the top-left of the camera feed. It says what is playing:

| Chip | Meaning |
|---|---|
| `· WebRTC` / `· HLS` | Real video from Home Assistant's player. Smooth (HLS runs a few seconds behind). |
| `· MJPEG` | Home Assistant has no video stream for this camera, so it sends a stream built from snapshots. Usually choppy. |
| `· No stream` | The camera entity offers snapshots only. |

For the last two, the fix is on the camera side:

- **UniFi Protect:** enable **RTSPS** for the channel your card uses (Protect → camera → Settings → Advanced → RTSP → tick *Medium* or *High*). Then reload the UniFi Protect integration (Settings → Devices & services → UniFi Protect → ⋮ → Reload). Home Assistant also lists cameras without RTSPS under Settings → Repairs. Alternatively point the card at the channel that already has RTSPS on (often `…_high_resolution_channel`).
- **Other cameras:** the integration needs to provide a stream URL (RTSP). Check its docs.

You can also check it under Developer tools → States: a camera with `supported_features` 2 or 3 supports streaming.

## Customising colours

Every colour is a theme variable, so you can make your own variant by copying a theme block and changing:

`ds-ice`, `ds-gold`, `ds-ok`, `ds-alert` (main colours), `ds-bg`, `ds-panel`, `ds-sheet` (backgrounds), `ds-text`, `ds-muted`, `ds-line`, `ds-line-strong`, and `ds-lingo`.

## Development

```bash
npm install
npm run build      # → dist/ds-hs-theme.js
npm run watch      # rebuild on change
```

Cards are plain web components (no framework) in `src/cards/`; shared code (menus, actions, tiles, editors) is in `src/core/`, and the dashboard generator is `src/strategy.js`. Commit the rebuilt `dist/ds-hs-theme.js` with your changes; CI checks that it's up to date. After changing a card's options, run `python3 scripts/gen-cards-md.py` to refresh `docs/cards.md`.

`npm run build` also copies the bundle and `themes/ds-strand.yaml` into `custom_components/ds_hs_theme/` and sets the integration's version, so everything ships together.

To release: bump `version` in `package.json`, add a `## x.y.z` section to `CHANGELOG.md`, rebuild, and push to `main`. The Release workflow tags `vx.y.z` and publishes the GitHub release that HACS turns into an update in Home Assistant.

## Disclaimer

This is an unofficial, fan-made theme. It's not affiliated with or endorsed by Kojima Productions or Sony Interactive Entertainment. It contains no game assets; all graphics are original, and the fonts are open-source (Barlow, Barlow Condensed, IBM Plex Mono, SIL OFL).

MIT licensed.
