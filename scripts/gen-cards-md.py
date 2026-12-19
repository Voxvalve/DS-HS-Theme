#!/usr/bin/env python3
"""Regenerates docs/cards.md from the cards' own editor schemas (run after `npm run build`)."""
import json, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
d = json.loads(subprocess.check_output(["node", str(root / "scripts/options.mjs")]))
ex = {
"ds-header": "type: custom:ds-header\ntitle: Safehouse\nsubtitle: Knot 01\nweather: weather.home\nlock: lock.front_door\nalarm: alarm_control_panel.home\nlockdown: input_boolean.lockdown",
"ds-timefall": "type: custom:ds-timefall\nweather: weather.home\nhours: 6",
"ds-security": "type: custom:ds-security\nlock: lock.front_door\nalarm: alarm_control_panel.home\nlockdown: input_boolean.lockdown\nalarm_modes: [home, away, night]\nalarm_buttons:            # your own buttons on the alarm sheet\n  - name: Panic\n    icon: mdi:alarm-light\n    style: warn\n    hold: true\n    action: { action: perform-action, perform_action: script.panic }",
"ds-camera": "type: custom:ds-camera\nentity: camera.front_door\nname: Front door\nmode: live       # live (smooth video), snapshot, or mjpeg\ninterval: 2",
"ds-climate": "type: custom:ds-climate\nentity: climate.office\nwindows:\n  - entity: binary_sensor.office_window\n    name: Window",
"ds-lights": "type: custom:ds-lights\nall_off: true\ndimmers:\n  - entity: light.ceiling\n    name: Ceiling\nbuttons:\n  - entity: light.desk\n    name: Desk\n  - entity: scene.movie\n    name: Movie\n    icon: mdi:movie-open\n    tap_action: { action: perform-action, perform_action: scene.turn_on, target: { entity_id: scene.movie } }",
"ds-curtains": "type: custom:ds-curtains\ncurtains:\n  - entity: cover.kitchen\n    name: Kitchen\n  - entity: cover.patio_door\n    name: Door\n    type: door        # twice as tall as a window\npresets:\n  - entity: scene.curtains_half\n    name: 50%",
"ds-atmosphere": "type: custom:ds-atmosphere\nweather: weather.home\nslots: 5\ntemperature: sensor.indoor_temperature\nhumidity: sensor.indoor_humidity\nco2: sensor.indoor_co2",
"ds-pollen": "type: custom:ds-pollen\nforecast: sensor.pollen_forecast_text\nitems:\n  - entity: sensor.pollen_grass\n    name: Grass\n    low: 10\n    high: 50",
"ds-orders": "type: custom:ds-orders\ndays: 7\ncalendars:\n  - entity: calendar.family\n  - entity: calendar.work\n    color: \"#f0a43a\"",
"ds-knots": "type: custom:ds-knots\nrooms:\n  - name: Kitchen\n    temperature: sensor.kitchen_temperature\n    humidity: sensor.kitchen_humidity\n    controls:\n      - entity: light.kitchen\n        name: Ceiling\n  - name: Office\n    climate: climate.office\n    temperature: sensor.office_temperature",
"ds-button": "type: custom:ds-button\nname: Scenes\nicon: mdi:palette\nbuttons:                  # with buttons it opens a menu\n  - name: Movie\n    icon: mdi:movie-open\n    action: { action: perform-action, perform_action: scene.turn_on, target: { entity_id: scene.movie } }\n  - name: All off\n    icon: mdi:power\n    style: warn\n    confirm: Turn everything off?\n    action: { action: perform-action, perform_action: light.turn_off, target: { entity_id: all } }",
"ds-tiles": "type: custom:ds-tiles\ncolumns: 3\ntiles:\n  - name: Garage\n    icon: mdi:garage\n    entity: cover.garage_door\n    buttons:\n      - name: Open\n        icon: mdi:arrow-up\n        state: open\n        hold: true\n        action: { action: perform-action, perform_action: cover.open_cover, target: { entity_id: cover.garage_door } }\n      - name: Close\n        icon: mdi:arrow-down\n        state: closed\n        action: { action: perform-action, perform_action: cover.close_cover, target: { entity_id: cover.garage_door } }\n  - entity: light.kitchen     # no buttons: tap toggles",
"ds-panel": "type: custom:ds-panel\nmode: fit            # scale to the screen (kiosk tablets)\ndesign_width: 1280\ndesign_height: 800\nheader:\n  type: custom:ds-header\n  title: Food Room\n  subtitle: Knot 01\ncolumns:\n  - width: 1.3\n    cards:\n      - type: custom:ds-curtains\n        curtains: [{ entity: cover.kitchen }]\n  - width: 1\n    cards:\n      - type: custom:ds-camera\n        entity: camera.front_door\n        grow: 1.25\n      - type: custom:ds-security\n        lock: lock.front_door\n        grow: 0",
}
look = {"title", "index", "hide_frame", "fill", "lingo"}
out = ["# Card reference", "",
  "Every card can be set up in the visual editor. This page lists the same options for YAML users. "
  "Menus (the button sheets) have their own guide: [menus.md](menus.md).", "",
  "Options marked **required** must be set. List options take one entry per line (`- entity: …`).", "",
  "## Shared “Look” options", "", "Most cards also accept these:", "",
  "| Option | What it does |", "|---|---|",
  "| `title` | Panel heading. Leave empty for the default (e.g. *Odradek*, *Lights*). Set to `\"\"` to hide the heading. |",
  "| `index` | Small number shown before the heading, e.g. `01`. |",
  "| `hide_frame` | Drop the panel frame and background. |",
  "| `fill` | Stretch to fill a fixed-size slot (set automatically inside `ds-panel`). |",
  "| `lingo` | `ds` (Death Stranding words) or `plain`. Empty = follow the theme. |", ""]
for tag, v in d.items():
    if tag not in ex: continue
    out += ["## `" + tag + "` — " + v["name"].replace("DS · ", ""), "", v["description"], "",
            "| Option | Type | Description |", "|---|---|---|"]
    if tag == "ds-header": out.append("| `title` | text | Big name on the left, e.g. *Safehouse*. |")
    for o in v["options"]:
        if o["name"] in look and tag != "ds-panel": continue
        desc = o["label"] + (" **(required)**" if o["required"] else "")
        dv = v["defaults"].get(o["name"])
        if dv not in (None, "", [], {}) and not isinstance(dv, dict):
            desc += " Default: `" + (json.dumps(dv) if isinstance(dv, list) else str(dv).lower() if isinstance(dv, bool) else str(dv)) + "`."
        if o["fields"]:
            if any(f.startswith("buttons") for f in o["fields"]) or o["name"] in ("buttons", "lock_buttons", "alarm_buttons"):
                desc += " See [menus.md](menus.md)."
            else:
                desc += "<br>Fields: " + "; ".join("`" + f.split(" – ")[0] + "` " + f.split(" – ", 1)[1] for f in o["fields"])
        typ = o["type"].replace("ui_action", "action")
        out.append("| `%s` | %s | %s |" % (o["name"], typ, desc.replace("|", "/")))
    out += ["", "```yaml", ex[tag], "```", ""]
(root / "docs/cards.md").write_text("\n".join(out))
print("docs/cards.md:", len(out), "lines")
