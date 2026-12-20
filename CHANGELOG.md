# Changelog

Each version here becomes a GitHub release automatically when `package.json` is bumped.
Home Assistant shows the notes in **Settings → Updates** (via HACS).

From 2.0.0 the cards and themes install and update together, so there's nothing to copy by hand.

## 2.0.0

**One Marketplace entry for everything.** DS-HS Theme is now a Home Assistant integration:

- The cards load on every dashboard by themselves. No dashboard resource is needed.
- The DS Strand, DS Strand · Plain and DS Strand · Amber themes are installed and kept up to date automatically, in `config/themes/ds_hs_theme/`. They also work without a themes folder in `configuration.yaml`. This clears Spook's "uses themes that are gone" repairs.
- Updates need a Home Assistant restart, like any integration.

**Moving from 1.x (installed as "Dashboard"), once:** remove DS-HS Theme in HACS (and its *Dashboard* custom-repository entry), add `https://github.com/Voxvalve/DS-HS-Theme` again as type **Integration**, download, restart, then add **DS-HS Theme** under Settings → Devices & services. Your dashboards don't need any changes.

## 1.1.5

- Pollen tiles fit longer names (like *Alternaria*) when there are three or more per row on a phone.

## 1.1.4

- `ds-header` can show the indoor temperature and humidity next to the weather (`temperature:` and `humidity:`). Tap it for the sensor's history. It's hidden on narrow phone layouts.

## 1.1.3

- The camera card now shows what it is really playing in the feed chip: **WebRTC** or **HLS** (smooth), **MJPEG** (snapshot-based, can be choppy) or **No stream** (the camera entity offers snapshots only). The panel heading warns in red for the last two, and the browser console logs the same.
- Choppy video with UniFi Protect almost always means RTSPS is off for that camera channel. See *Camera feed is choppy* in the README.

## 1.1.2

- **Smooth camera video.** `ds-camera` live mode now uses Home Assistant's own player (WebRTC via go2rtc, otherwise HLS) instead of the MJPEG proxy, which Home Assistant builds from snapshots at about 2 frames per second for cameras like UniFi Protect.
- `mode: stream` now means the smooth player. The old feed is still available as `mode: mjpeg`.
- If the player can't load, the card falls back to snapshots.

## 1.1.1

- Atmosphere shows "No forecast" instead of an empty row when the weather service has no upcoming hours.

## 1.1.0

- **Menus:** themed control sheets with your own buttons. Each button can run any Home Assistant action, light up while an entity is in a given state, require hold-to-confirm or a confirm dialog, and use the code keypad.
- New **`ds-tiles`** card: status tiles that open menus or run actions.
- `ds-button` can open a menu; light buttons and room buttons accept tap/hold actions.
- `ds-security`: your own buttons on the entrance and alarm sheets, extra tiles, and the option to hide the built-in buttons.
- Menus from **any card** via `fire-dom-event` + `ds_menu`.
- **Dashboard generator:** `strategy: type: custom:ds-strand` builds a full DS dashboard from your areas.
- Editors for tiles, rooms and Odradek tiles now use expandable panels, so nested button edits are saved.
- Fixes: confirm dialogs show above menus, weather cards pick a forecast type the entity supports, dimmers show friendly names.

## 1.0.0

- First release: 13 DS cards with visual editors, `ds-panel` for wall tablets, and the DS Strand / Plain / Amber themes (**Themes changed**).
