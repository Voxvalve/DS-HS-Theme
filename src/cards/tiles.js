import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { TILE_CSS, TILES_SELECTOR, TILE_FIELDS, tileHtml, wireTile, updateTile } from "../core/tiles.js";
import { makeListEditor } from "../core/editor.js";

// A row/grid of status tiles. Each tile can open its own custom menu (you choose the
// buttons and what they do), or just toggle / run an action.
class DsTiles extends DsCard {
  static get defaults() { return { tiles: [], columns: 3 }; }
  static getStubConfig(hass) {
    var pick = function (d) { return Object.keys(hass.states).find(function (e) { return e.indexOf(d + ".") === 0; }); };
    var cover = pick("cover"), light = pick("light"), script = pick("script");
    var tiles = [];
    if (cover) tiles.push({
      name: "Garage", icon: "mdi:garage", entity: cover,
      buttons: [
        { name: "Open", icon: "mdi:arrow-up", state: "open", action: { action: "perform-action", perform_action: "cover.open_cover", target: { entity_id: cover } } },
        { name: "Close", icon: "mdi:arrow-down", state: "closed", action: { action: "perform-action", perform_action: "cover.close_cover", target: { entity_id: cover } } },
        { name: "Stop", icon: "mdi:stop", style: "warn", wide: true, action: { action: "perform-action", perform_action: "cover.stop_cover", target: { entity_id: cover } } },
      ],
    });
    if (light) tiles.push({ entity: light });
    if (script) tiles.push({ entity: script });
    return { tiles: tiles };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "tiles", selector: TILES_SELECTOR },
        { name: "columns", selector: { number: { min: 1, max: 6, mode: "box" } } },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ tiles: "Tiles (tap opens the tile's menu, hold shows details)", columns: "Tiles per row" }),
    };
  }
  static getConfigElement() { return document.createElement("ds-tiles-editor"); }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 3 }; }
  getCardSize() { return 2 + Math.ceil((this._config.tiles || []).length / (this._config.columns || 3)) * 2; }
  defaultTitle() { return this.t("controls"); }

  static get styles() {
    return TILE_CSS + `
    .row { display: grid; gap: 8px; }
    .fill .row { flex: 1; grid-auto-rows: 1fr; }
    `;
  }
  render() {
    var c = this._config, ts = c.tiles || [];
    if (!ts.length) return '<div class="empty">Add tiles in the editor</div>';
    var cols = Math.max(1, Math.min(+c.columns || 3, ts.length));
    return '<div class="row' + (cols >= 4 ? " dense" : "") + '" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))">' + ts.map(function (t, i) { return tileHtml("t" + i, t); }).join("") + "</div>";
  }
  wire() {
    var self = this;
    (this._config.tiles || []).forEach(function (t, i) { wireTile(self, self.$("t" + i), t); });
  }
  update() {
    var self = this, alerts = 0, active = 0;
    (this._config.tiles || []).forEach(function (t, i) {
      var tn = updateTile(self, "t" + i, t);
      if (tn === "bad") alerts++;
      else if (tn === "on") active++;
    });
    if (alerts) this.setMeta(this.t("threats") + " · " + alerts, "bad");
    else this.setMeta(active ? this.t("active_n", { n: active }) : "", active ? "on" : "");
  }
}

var form = DsTiles.getConfigForm();
makeListEditor("ds-tiles-editor", {
  listKey: "tiles", listLabel: "Tiles", itemNoun: "tile",
  hint: "Tap a tile to open its menu (if it has buttons) or run its tap action. Hold opens details.",
  itemFields: TILE_FIELDS,
  itemTitle: function (t, i, hass) {
    var st = hass && t.entity ? hass.states[t.entity] : null;
    return (i + 1) + " · " + (t.name || (st && st.attributes.friendly_name) || t.entity || "New tile") + ((t.buttons || []).length ? "  —  menu (" + t.buttons.length + ")" : "");
  },
  newItem: function () { return { name: "New tile", icon: "mdi:gesture-tap-button", buttons: [] }; },
  topSchema: form.schema.filter(function (x) { return x.name !== "tiles"; }),
  computeLabel: form.computeLabel,
});

defineCard("ds-tiles", DsTiles, { name: "DS · Tiles & menus", description: "Status tiles that open your own DS control menus: choose the buttons and what each one does." });
