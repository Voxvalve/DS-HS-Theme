# Menus: your own control sheets

The alarm and entrance sheets on the Odradek card are DS **menus**: a sheet that slides up with a heading, the live state, optional code keypad, and big buttons. You can build your own for anything (garage, scenes, media, vacuum, a whole room) and choose exactly which buttons are on it and what each one does.

| Garage menu (`ds-tiles`) | Opened from a standard HA tile | Your own button on the alarm sheet |
|---|---|---|
| ![](img/menu-garage.png) | ![](img/menu-from-ha-tile.png) | ![](img/menu-alarm-custom.png) |

## Where you can use menus

| Where | How |
|---|---|
| **`ds-tiles`** | A row of status tiles. Give a tile *Menu buttons* and tapping it opens that menu. |
| **`ds-button`** | One button. Give it *Menu buttons* and it opens the menu instead of toggling. |
| **`ds-security`** | *Your own buttons & tiles*: extra buttons on the entrance and alarm sheets, and extra tiles (with menus) next to Entrance / Alarm / Lockdown. You can also hide the built-in buttons and use only your own. |
| **Any card** | Set the card's tap action to `fire-dom-event` with a `ds_menu:` (see below). Works with HA's own Tile, Button, Mushroom, Picture Elements… |

Everything except the last row can be set up in the visual editor.

![Tile editor](img/editor-tiles.png)

## Building a menu in the editor

1. Add a **DS · Tiles & menus** card (or open a DS button or Odradek card).
2. Add a tile, pick an **Entity** (its state is shown on the tile and at the top of the menu), a name and an icon.
3. Under **Menu buttons**, press **Add** for each button and set:
   - **Name**, **small text** and **icon**
   - **What it does**: any Home Assistant action (run an action/script/scene, toggle, navigate to another dashboard, open a URL, show details, Assist…)
   - **Highlight**: the button glows green while an entity is in a state you choose, like the current alarm mode does
   - **Hold to confirm** (press and hold, like *Unseal*) or **Ask first** (a confirm dialog, like *Lockdown*)
   - **Style** (normal / amber accent / warning) and **Full width**
   - **Keep the menu open afterwards**: handy for toggles
4. Optional: **Menu keypad** (code optional or required) and **Menu button columns** (1–3).

## YAML reference

```yaml
type: custom:ds-tiles
columns: 3
tiles:
  - name: Garage
    icon: mdi:garage
    entity: cover.garage_door        # shown on the tile + menu heading
    label: Garage // gate control    # small caption above the heading (optional)
    keypad: optional                 # off | optional | required
    columns: 2                       # button columns in the menu
    buttons:
      - name: Open
        sub: full
        icon: mdi:arrow-up
        state: open                  # highlight while cover.garage_door is "open"
        hold: true                   # hold to confirm
        action:
          action: perform-action
          perform_action: cover.open_cover
          target: { entity_id: cover.garage_door }
      - name: Close
        icon: mdi:arrow-down
        state: closed
        action:
          action: perform-action
          perform_action: cover.close_cover
          target: { entity_id: cover.garage_door }
      - name: Stop
        icon: mdi:stop
        style: warn
        wide: true
        action:
          action: perform-action
          perform_action: cover.stop_cover
          target: { entity_id: cover.garage_door }
      - name: Porch light
        icon: mdi:outdoor-lamp
        entity: light.porch          # highlight using a different entity
        state: "on"
        keep_open: true
        action: { action: toggle, entity: light.porch }
      - name: Camera view
        icon: mdi:cctv
        style: accent
        action: { action: navigate, navigation_path: /dashboard-cameras/0 }
  - entity: light.kitchen            # no buttons → tap toggles, hold shows details
  - entity: script.goodnight
    name: Goodnight
    tap_action:                      # any HA action
      action: perform-action
      perform_action: script.goodnight
      confirmation: { text: Start goodnight? }
```

### Button options

| Option | Description |
|---|---|
| `name` | Button text (required). |
| `sub` | Small text under the name. |
| `icon` | Any `mdi:` icon. |
| `action` | A standard Home Assistant action (`perform-action`, `toggle`, `more-info`, `navigate`, `url`, `assist`, `fire-dom-event`, `none`). A plain string like `script.welcome` works as a shortcut. |
| `entity` / `state` | Highlight the button while `entity` (default: the menu's entity) is in one of these states (`on`, `armed_away`, or a list like `open,opening`). |
| `hold` | Must be held for a second to run. |
| `confirm` | Ask this question first. |
| `style` | `normal`, `accent` (amber icon) or `warn` (amber edge). |
| `wide` | Take the full row. |
| `keep_open` | Don't close the menu after running. |

### Tile options

`name`, `icon`, `entity`, `sub` (fixed text instead of the state), `buttons`, `keypad`, `columns`, `label`, `tap_action` and `hold_action` (used when there are no buttons; defaults: toggle / details), `active_states` and `alert_states` (comma lists that make the tile glow amber or red).

### Keypad codes

With `keypad: optional` or `required` the menu shows the DS keypad. The typed code is passed along automatically:

- **alarm panels and locks** get it as `code`
- **scripts** get it as a `code` variable
- anything else: write `"{code}"` in the action's data, e.g. `data: { message: "Code {code} used" }`

`required` blocks every button until something is typed.

## Menus from any card

Any card that supports actions can open a DS menu:

```yaml
type: tile
entity: cover.garage_door
tap_action:
  action: fire-dom-event
  ds_menu:
    name: Garage
    icon: mdi:garage
    entity: cover.garage_door
    buttons:
      - name: Open
        icon: mdi:arrow-up
        state: open
        action: { action: perform-action, perform_action: cover.open_cover, target: { entity_id: cover.garage_door } }
      - name: Close
        icon: mdi:arrow-down
        state: closed
        action: { action: perform-action, perform_action: cover.close_cover, target: { entity_id: cover.garage_door } }
```

The menu uses the DS theme of the view it was opened from. Only the DS-HS Theme resource needs to be loaded on that dashboard. `ds_menu` takes the same options as a tile (`name`, `icon`, `entity`, `label`, `keypad`, `columns`, `buttons`).

## Extra buttons on the alarm and entrance sheets

```yaml
type: custom:ds-security
lock: lock.front_door
alarm: alarm_control_panel.home
alarm_modes: [home, away, night]
alarm_buttons:
  - name: Panic
    sub: hold · sound sirens
    icon: mdi:alarm-light
    style: warn
    hold: true
    wide: true
    action: { action: perform-action, perform_action: script.panic }
lock_buttons:
  - name: Porch light
    icon: mdi:outdoor-lamp
    entity: light.porch
    state: "on"
    keep_open: true
    action: { action: toggle, entity: light.porch }
tiles:                          # extra tiles next to Entrance / Alarm / Lockdown
  - name: Garage
    icon: mdi:garage
    entity: cover.garage_door
    buttons: [ … ]
hide_standard: [alarm]          # optional: only show your own alarm buttons
```
