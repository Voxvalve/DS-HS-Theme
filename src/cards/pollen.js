import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, level } from "../core/util.js";

class DsPollen extends DsCard {
  static get defaults() { return { items: [], columns: 3 }; }
  static getStubConfig() { return { items: [] }; }
  static getConfigForm() {
    return {
      schema: [
        { name: "forecast", selector: { entity: { domain: "sensor" } } },
        { name: "items", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
          entity: { label: "Sensor", required: true, selector: { entity: { domain: "sensor" } } },
          name: { label: "Name", selector: { text: {} } },
          icon: { label: "Icon", selector: { icon: {} } },
          low: { label: "Low below", selector: { number: { min: 0, max: 100000, mode: "box" } } },
          high: { label: "High from", selector: { number: { min: 0, max: 100000, mode: "box" } } },
        } } } },
        { name: "columns", selector: { number: { min: 1, max: 6, mode: "box" } } },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ forecast: "Forecast text sensor", items: "Pollen types", columns: "Columns" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 4 }; }
  getCardSize() { return 3; }
  defaultTitle() { return this.t("airborne"); }

  static get styles() {
    return `
    .pol { display: grid; gap: 8px; }
    .pi { border: 1px solid var(--line); padding: 9px 10px 10px; background: rgba(255,255,255,0.02); cursor: pointer; min-width: 0; }
    .pi .k { display: flex; align-items: center; gap: 6px; font-family: var(--fc); font-size: 14px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pi .k ha-icon { --mdc-icon-size: 16px; color: var(--mut); flex: none; }
    .pi .v { font-family: var(--fm); font-size: 15px; margin-top: 6px; white-space: nowrap; }
    .pi .v small { font-size: 10px; color: var(--mut); }
    .pi .bar { display: flex; gap: 3px; margin-top: 6px; } .pi .bar i { flex: 1; height: 3px; background: var(--line); }
    .pi.l1 .bar i:nth-child(1) { background: var(--ok); } .pi.l1 .k ha-icon { color: var(--ok); }
    .pi.l2 .bar i:nth-child(-n+2) { background: var(--gold); } .pi.l2 .k ha-icon { color: var(--gold); }
    .pi.l3 .bar i { background: var(--alert); } .pi.l3 .k ha-icon, .pi.l3 .v { color: var(--alert); }
    .pi.l0 { opacity: 0.55; }
    .dense .pi { padding: 9px 7px 10px; }
    .dense .pi .k { gap: 4px; font-size: 13px; letter-spacing: 0.6px; }
    .fc { margin-top: 10px; font-size: 13px; opacity: 0.85; display: flex; gap: 8px; align-items: flex-start; }
    .fc ha-icon { --mdc-icon-size: 16px; color: var(--ice); flex: none; margin-top: 1px; }
    `;
  }
  render() {
    var c = this._config, self = this;
    if (!(c.items || []).length && !c.forecast) return '<div class="empty">Add pollen sensors in the editor</div>';
    return (
      '<div class="pol' + ((+c.columns || 3) >= 3 ? " dense" : "") + '" style="grid-template-columns:repeat(' + Math.max(1, +c.columns || 3) + ',minmax(0,1fr))">' +
      (c.items || []).map(function (p, i) {
        return '<div class="pi" id="p' + i + '"><div class="k"><ha-icon icon="' + esc(p.icon || "mdi:flower-pollen") + '"></ha-icon>' + esc(p.name || self.name(p.entity)) + '</div><div class="v" id="pv' + i + '">--</div><div class="bar"><i></i><i></i><i></i></div></div>';
      }).join("") + "</div>" +
      (c.forecast ? '<div class="fc"><ha-icon icon="mdi:information-outline"></ha-icon><span id="pf">—</span></div>' : "")
    );
  }
  wire() {
    var self = this;
    (this._config.items || []).forEach(function (p, i) { self.press(self.$("p" + i), { tap: function () { self.moreInfo(p.entity); } }); });
  }
  update() {
    var c = this._config, self = this, worst = 0;
    (c.items || []).forEach(function (p, i) {
      var st = self.st(p.entity), lvl = 0, v = "--";
      if (!bad(st)) {
        lvl = level(st.state, p.low != null ? +p.low : 10, p.high != null ? +p.high : 50);
        var n = parseFloat(st.state);
        v = isNaN(n) ? esc(st.state) : Math.round(n) + (st.attributes.unit_of_measurement ? "<small> " + esc(st.attributes.unit_of_measurement) + "</small>" : "");
      }
      worst = Math.max(worst, lvl);
      self.$("p" + i).className = "pi l" + lvl;
      self.$("pv" + i).innerHTML = v;
    });
    this.setMeta(this.t(worst >= 3 ? "pollen_high" : worst === 2 ? "pollen_mid" : worst === 1 ? "pollen_low" : "pollen_none"), worst >= 3 ? "bad" : worst === 2 ? "warn" : "");
    if (c.forecast) {
      var fs = this.st(c.forecast);
      this.$("pf").textContent = bad(fs) ? this.t("no_forecast") : String(fs.state).charAt(0).toUpperCase() + String(fs.state).slice(1);
    }
  }
}

defineCard("ds-pollen", DsPollen, { name: "DS · Airborne (pollen)", description: "Pollen / spore levels with your own low/high thresholds and the forecast text." });
