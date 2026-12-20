# Card reference

Every card can be set up in the visual editor. This page lists the same options for YAML users. Menus (the button sheets) have their own guide: [menus.md](menus.md).

Options marked **required** must be set. List options take one entry per line (`- entity: …`).

## Shared “Look” options

Most cards also accept these:

| Option | What it does |
|---|---|
| `title` | Panel heading. Leave empty for the default (e.g. *Odradek*, *Lights*). Set to `""` to hide the heading. |
| `index` | Small number shown before the heading, e.g. `01`. |
| `hide_frame` | Drop the panel frame and background. |
| `fill` | Stretch to fill a fixed-size slot (set automatically inside `ds-panel`). |
| `lingo` | `ds` (Death Stranding words) or `plain`. Empty = follow the theme. |

## `ds-header` — Header

Title, knot number, network status, clock and weather with Timefall warning.

| Option | Type | Description |
|---|---|---|
| `title` | text | Big name on the left, e.g. *Safehouse*. |
| `subtitle` | text | Subtitle (e.g. Knot 01) |
| `weather` | entity (weather) | Weather |
| `temperature` | entity (sensor) | Inside temperature (optional) |
| `humidity` | entity (sensor) | Inside humidity (optional) |
| `show_clock` | boolean | Show clock Default: `true`. |
| `show_seconds` | boolean | Show seconds Default: `false`. |
| `show_date` | boolean | Show date Default: `true`. |
| `status_text` | text | Fixed status text (optional) |
| `lock` | entity (lock) | Watch lock for status |
| `alarm` | entity (alarm_control_panel) | Watch alarm for status |
| `lockdown` | entity (input_boolean) | Watch lockdown for status |
| `timefall_hours` | number | Warn about Timefall within (hours) Default: `6`. |

```yaml
type: custom:ds-header
title: Safehouse
subtitle: Knot 01
weather: weather.home
lock: lock.front_door
alarm: alarm_control_panel.home
lockdown: input_boolean.lockdown
```

## `ds-timefall` — Timefall

Warning banner when rain, snow or storms are forecast in the next hours.

| Option | Type | Description |
|---|---|---|
| `weather` | entity (weather) | Weather **(required)** |
| `hours` | number | Look ahead (hours) Default: `6`. |
| `hint` | text | Hint text (optional) |
| `show_dry` | boolean | Show a line when no Timefall is expected Default: `false`. |

```yaml
type: custom:ds-timefall
weather: weather.home
hours: 6
```

## `ds-security` — Odradek (security)

Lock, alarm and lockdown tiles with themed control sheets and an optional guest-charger banner.

| Option | Type | Description |
|---|---|---|
| `lock` | entity (lock) | Door lock |
| `lock_name` | text | Lock name |
| `alarm` | entity (alarm_control_panel) | Alarm panel |
| `alarm_name` | text | Alarm name |
| `lockdown` | entity (input_boolean/switch) | Lockdown switch |
| `lockdown_name` | text | Lockdown name |
| `alarm_modes` | select: home / away / night / vacation / custom | Alarm modes to offer (none ticked = Home, Away, Night, Vacation) Default: `["home", "away", "night", "vacation"]`. |
| `lock_buttons` | list | Extra buttons in the entrance menu See [menus.md](menus.md). |
| `alarm_buttons` | list | Extra buttons in the alarm menu (get the typed code) See [menus.md](menus.md). |
| `tiles` | list | Extra tiles next to Entrance / Alarm / Lockdown See [menus.md](menus.md). |
| `hide_standard` | select: lock / alarm | Hide built-in buttons (use only your own) |
| `charger_plate` | entity (input_text/sensor) | Last seen plate |
| `charger_authorized` | entity (binary_sensor/input_boolean) | Plate authorized sensor |
| `charger_authorize` | entity (script) | Authorize script |

```yaml
type: custom:ds-security
lock: lock.front_door
alarm: alarm_control_panel.home
lockdown: input_boolean.lockdown
alarm_modes: [home, away, night]
alarm_buttons:            # your own buttons on the alarm sheet
  - name: Panic
    icon: mdi:alarm-light
    style: warn
    hold: true
    action: { action: perform-action, perform_action: script.panic }
```

## `ds-camera` — Camera

Camera feed with scan overlay. Snapshot or live; tap for the full view.

| Option | Type | Description |
|---|---|---|
| `entity` | entity (camera) | Entity **(required)** |
| `name` | text | Name on the feed |
| `mode` | select: live / snapshot / mjpeg | Mode Default: `live`. |
| `interval` | number | Snapshot every Default: `4`. |
| `number` | number | Scan number Default: `1`. |
| `weather` | entity (weather) | Show temperature from |

```yaml
type: custom:ds-camera
entity: camera.front_door
name: Front door
mode: live       # live (smooth video), snapshot, or mjpeg
interval: 2
```

## `ds-climate` — Climate

Thermostat gauge with target ± and window sensors. Mode buttons optional.

| Option | Type | Description |
|---|---|---|
| `entity` | entity (climate) | Thermostat **(required)** |
| `gauge_min` | number | Gauge from (default 10°) Default: `10`. |
| `gauge_max` | number | Gauge to (default 30°) Default: `30`. |
| `step` | number | Step (blank = thermostat default) |
| `show_modes` | boolean | Show mode buttons Default: `false`. |
| `windows` | list | Window sensors<br>Fields: `entity*` Window sensor; `name` Name |

```yaml
type: custom:ds-climate
entity: climate.office
windows:
  - entity: binary_sensor.office_window
    name: Window
```

## `ds-lights` — Lights

Drag-to-dim bars and a grid of light / scene / script buttons, with All off.

| Option | Type | Description |
|---|---|---|
| `dimmers` | list | Dimmer bars (drag to dim)<br>Fields: `entity*` Light; `name` Name |
| `buttons` | list | Buttons (tap toggles, hold for details) See [menus.md](menus.md). |
| `columns` | number | Button columns Default: `3`. |
| `all_off` | boolean | Show All off Default: `true`. |

```yaml
type: custom:ds-lights
all_off: true
dimmers:
  - entity: light.ceiling
    name: Ceiling
buttons:
  - entity: light.desk
    name: Desk
  - entity: scene.movie
    name: Movie
    icon: mdi:movie-open
    tap_action: { action: perform-action, perform_action: scene.turn_on, target: { entity_id: scene.movie } }
```

## `ds-curtains` — Curtains

To-scale curtain wall (windows and doors), drag to set, ▲ ■ ▼ and preset buttons.

| Option | Type | Description |
|---|---|---|
| `curtains` | list | Curtains (left to right)<br>Fields: `entity*` Curtain / blind; `name` Name; `type` Opening |
| `presets` | list | Preset buttons<br>Fields: `entity*` Automation / script / scene; `name` Label (e.g. 25%) |
| `show_controls` | boolean | Show ▲ ■ ▼ buttons Default: `true`. |
| `invert` | boolean | Positions are reversed (0 = open) Default: `false`. |

```yaml
type: custom:ds-curtains
curtains:
  - entity: cover.kitchen
    name: Kitchen
  - entity: cover.patio_door
    name: Door
    type: door        # twice as tall as a window
presets:
  - entity: scene.curtains_half
    name: 50%
```

## `ds-atmosphere` — Atmosphere

Current weather, forecast tiles (Timefall hours highlighted) and air-quality sensors.

| Option | Type | Description |
|---|---|---|
| `weather` | entity (weather) | Weather |
| `forecast_type` | select: hourly / daily | Forecast Default: `hourly`. |
| `slots` | number | Forecast tiles Default: `5`. |
| `show_now` | boolean | Show current weather Default: `true`. |
| `temperature` | entity (sensor) | Room temperature |
| `pm25` | entity (sensor) | PM2.5 |
| `voc` | entity (sensor) | VOC index |
| `humidity` | entity (sensor) | Humidity |
| `co2` | entity (sensor) | CO₂ |

```yaml
type: custom:ds-atmosphere
weather: weather.home
slots: 5
temperature: sensor.indoor_temperature
humidity: sensor.indoor_humidity
co2: sensor.indoor_co2
```

## `ds-pollen` — Airborne (pollen)

Pollen / spore levels with your own low/high thresholds and the forecast text.

| Option | Type | Description |
|---|---|---|
| `forecast` | entity (sensor) | Forecast text sensor |
| `items` | list | Pollen types<br>Fields: `entity*` Sensor; `name` Name; `icon` Icon; `low` Low below; `high` High from |
| `columns` | number | Columns Default: `3`. |

```yaml
type: custom:ds-pollen
forecast: sensor.pollen_forecast_text
items:
  - entity: sensor.pollen_grass
    name: Grass
    low: 10
    high: 50
```

## `ds-orders` — Orders (calendar)

Upcoming events from one or more calendars, with per-calendar colours.

| Option | Type | Description |
|---|---|---|
| `calendars` | list | Calendars<br>Fields: `entity*` Calendar; `color` Dot colour (e.g. lime, #9fd3de) |
| `days` | number | Days ahead Default: `7`. |
| `max` | number | Max events Default: `8`. |

```yaml
type: custom:ds-orders
days: 7
calendars:
  - entity: calendar.family
  - entity: calendar.work
    color: "#f0a43a"
```

## `ds-knots` — Knots (rooms)

Rooms along a strand with temperature, heating target, buttons and curtain presets. Great on phones.

| Option | Type | Description |
|---|---|---|
| `rooms` | list | Rooms<br>Fields: `name*` Room name; `image` Background image URL (optional); `temperature` Temperature sensor; `humidity` Humidity sensor; `climate` Thermostat; `controls` Buttons; `presets` Curtain presets (scenes/scripts) |

```yaml
type: custom:ds-knots
rooms:
  - name: Kitchen
    temperature: sensor.kitchen_temperature
    humidity: sensor.kitchen_humidity
    controls:
      - entity: light.kitchen
        name: Ceiling
  - name: Office
    climate: climate.office
    temperature: sensor.office_temperature
```

## `ds-button` — Button

A single DS-styled button for any entity, scene or script (optional confirm).

| Option | Type | Description |
|---|---|---|
| `entity` | entity | Entity |
| `name` | text | Name |
| `icon` | icon | Icon |
| `buttons` | list | Menu buttons (if set, tapping opens this menu) See [menus.md](menus.md). |
| `keypad` | select: off / optional / required | Menu keypad |
| `columns` | number | Menu button columns |
| `label` | text | Menu caption |
| `tap_action` | action | Tap action (when there are no menu buttons) |
| `hold_action` | action | Hold action |
| `confirm` | text | Ask before the tap action (question text) |

```yaml
type: custom:ds-button
name: Scenes
icon: mdi:palette
buttons:                  # with buttons it opens a menu
  - name: Movie
    icon: mdi:movie-open
    action: { action: perform-action, perform_action: scene.turn_on, target: { entity_id: scene.movie } }
  - name: All off
    icon: mdi:power
    style: warn
    confirm: Turn everything off?
    action: { action: perform-action, perform_action: light.turn_off, target: { entity_id: all } }
```

## `ds-tiles` — Tiles & menus

Status tiles that open your own DS control menus: choose the buttons and what each one does.

| Option | Type | Description |
|---|---|---|
| `tiles` | list | Tiles (tap opens the tile's menu, hold shows details) See [menus.md](menus.md). |
| `columns` | number | Tiles per row Default: `3`. |

```yaml
type: custom:ds-tiles
columns: 3
tiles:
  - name: Garage
    icon: mdi:garage
    entity: cover.garage_door
    buttons:
      - name: Open
        icon: mdi:arrow-up
        state: open
        hold: true
        action: { action: perform-action, perform_action: cover.open_cover, target: { entity_id: cover.garage_door } }
      - name: Close
        icon: mdi:arrow-down
        state: closed
        action: { action: perform-action, perform_action: cover.close_cover, target: { entity_id: cover.garage_door } }
  - entity: light.kitchen     # no buttons: tap toggles
```

## `ds-panel` — Panel (full-screen layout)

Lays out DS elements to fill a wall tablet exactly, or as a scrolling phone page.

| Option | Type | Description |
|---|---|---|
| `mode` | select: fit / scroll | Layout mode |
| `design_width` | number | Design width |
| `design_height` | number | Design height |
| `gap` | number | Gap |
| `offset` | number | Space to leave at the bottom |
| `header` | object | Header card (YAML) |
| `columns` | object | Columns (YAML: width + cards) |

```yaml
type: custom:ds-panel
mode: fit            # scale to the screen (kiosk tablets)
design_width: 1280
design_height: 800
header:
  type: custom:ds-header
  title: Food Room
  subtitle: Knot 01
columns:
  - width: 1.3
    cards:
      - type: custom:ds-curtains
        curtains: [{ entity: cover.kitchen }]
  - width: 1
    cards:
      - type: custom:ds-camera
        entity: camera.front_door
        grow: 1.25
      - type: custom:ds-security
        lock: lock.front_door
        grow: 0
```
