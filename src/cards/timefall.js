import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { nextWet } from "../core/util.js";

// Banner that appears when rain/snow/storm is forecast within N hours. Hidden otherwise.
class DsTimefall extends DsCard {
  static get defaults() { return { hours: 6, hide_frame: true, show_dry: false }; }
  static getStubConfig(hass) {
    var w = Object.keys(hass.states).find(function (e) { return e.indexOf("weather.") === 0; });
    return { weather: w || "", show_dry: true };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "weather", required: true, selector: { entity: { domain: "weather" } } },
        { name: "hours", selector: { number: { min: 1, max: 24, mode: "box" } } },
        { name: "hint", selector: { text: {} } },
        { name: "show_dry", selector: { boolean: {} } },
        LINGO_FIELD,
      ],
      computeLabel: labeler({ hours: "Look ahead (hours)", hint: "Hint text (optional)", show_dry: "Show a line when no Timefall is expected" }),
    };
  }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  getCardSize() { return 1; }
  defaultTitle() { return false; }

  static get styles() {
    return `
    :host { height: auto; }
    :host(.dry) { display: none; }
    :host(.dry.keep) { display: block; }
    .bar { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid rgba(240,164,58,0.45); background: linear-gradient(90deg, var(--gold-soft), transparent); }
    .bar ha-icon { --mdc-icon-size: 22px; color: var(--gold); flex: none; }
    .bar b { font-family: var(--fc); font-weight: 600; letter-spacing: 2px; font-size: 16px; color: var(--gold); text-transform: uppercase; }
    .bar span { font-size: 13px; opacity: 0.85; }
    .bar.dry { border-color: var(--line); background: none; }
    .bar.dry ha-icon, .bar.dry b { color: var(--mut); }
    `;
  }
  render() {
    return '<div class="bar" id="bar"><ha-icon id="ic" icon="mdi:weather-pouring"></ha-icon><div><b id="t"></b><br><span id="d"></span></div></div>';
  }
  start() {
    var self = this, c = this._config;
    if (this._hass.connection && this._hass.connection.subscribeMessage) {
      this._unsub = this._hass.connection
        .subscribeMessage(function (ev) { self._fc = ev.forecast || []; self.update(); },
          { type: "weather/subscribe_forecast", forecast_type: "hourly", entity_id: c.weather })
        .catch(function () { self._unsub = null; });
    }
  }
  stop() { if (this._unsub) { this._unsub.then(function (u) { if (typeof u === "function") u(); }); this._unsub = null; } }
  update() {
    var c = this._config;
    var wet = nextWet(this._fc, c.hours || 6);
    this.classList.toggle("dry", !wet);
    this.classList.toggle("keep", !!c.show_dry);
    this.$("bar").classList.toggle("dry", !wet);
    if (!wet) {
      this.$("t").textContent = this.t("pollen_none");
      this.$("d").textContent = "";
      this.$("ic").setAttribute("icon", "mdi:weather-cloudy");
      return;
    }
    this.$("ic").setAttribute("icon", wet.kind === "timefall_snow" ? "mdi:weather-snowy-heavy" : wet.kind === "timefall_storm" ? "mdi:weather-lightning-rainy" : "mdi:weather-pouring");
    this.$("t").textContent = this.t(wet.kind) + " " + (wet.mins <= 30 ? this.t("now") : this.t("in_h", { h: Math.max(1, Math.round(wet.mins / 60)) }));
    this.$("d").textContent = (wet.f.precipitation ? this.t("mm_expected", { mm: wet.f.precipitation }) + " · " : "") + (c.hint || this.t("rain_hint"));
  }
}

defineCard("ds-timefall", DsTimefall, { name: "DS · Timefall", description: "Warning banner when rain, snow or storms are forecast in the next hours." });
