import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, pad, bad, num, clamp, WX_ICONS, isWet, subscribeForecast } from "../core/util.js";

var AIR = [
  ["temperature", "TEMP", "°", function () { return 0; }, function (v) { return ((v - 10) / 20) * 100; }, 1],
  ["pm25", "PM2.5", "µg/m³", function (v) { return v < 12 ? 0 : v < 35 ? 1 : 2; }, function (v) { return (v / 55) * 100; }, 1],
  ["voc", "VOC", "", function (v) { return v < 150 ? 0 : v < 250 ? 1 : 2; }, function (v) { return (v / 500) * 100; }, 0],
  ["humidity", "HUMIDITY", "%", function (v) { return v >= 35 && v <= 60 ? 0 : v >= 25 && v <= 70 ? 1 : 2; }, function (v) { return v; }, 0],
  ["co2", "CO₂", "ppm", function (v) { return v < 1000 ? 0 : v < 1500 ? 1 : 2; }, function (v) { return (v / 2000) * 100; }, 0],
];

class DsAtmosphere extends DsCard {
  static get defaults() { return { forecast_type: "hourly", slots: 5, show_now: true }; }
  static getStubConfig(hass) {
    var w = Object.keys(hass.states).find(function (e) { return e.indexOf("weather.") === 0; });
    return { weather: w || "" };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "weather", selector: { entity: { domain: "weather" } } },
        { type: "grid", name: "", schema: [
          { name: "forecast_type", selector: { select: { mode: "dropdown", options: [{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }] } } },
          { name: "slots", selector: { number: { min: 0, max: 8, mode: "box" } } },
          { name: "show_now", selector: { boolean: {} } },
        ] },
        { type: "expandable", title: "Air sensors", icon: "mdi:air-filter", schema: [
          { name: "temperature", selector: { entity: { domain: "sensor" } } },
          { name: "pm25", selector: { entity: { domain: "sensor" } } },
          { name: "voc", selector: { entity: { domain: "sensor" } } },
          { name: "humidity", selector: { entity: { domain: "sensor" } } },
          { name: "co2", selector: { entity: { domain: "sensor" } } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ forecast_type: "Forecast", slots: "Forecast tiles", show_now: "Show current weather", temperature: "Room temperature", pm25: "PM2.5", voc: "VOC index", humidity: "Humidity", co2: "CO₂" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  getCardSize() { return 5; }
  defaultTitle() { return this.t("atmosphere"); }

  static get styles() {
    return `
    .now { flex: none; display: flex; align-items: center; gap: 12px; cursor: pointer; }
    .now ha-icon { --mdc-icon-size: 40px; color: var(--ice); }
    .now .t { font-family: var(--fc); font-size: 38px; font-weight: 500; line-height: 1; }
    .now .t small { font-size: 18px; color: var(--mut); }
    .now .c { font-family: var(--fc); font-size: 18px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; line-height: 1; }
    .now .h { font-family: var(--fm); font-size: 10.5px; letter-spacing: 1.5px; color: var(--mut); margin-top: 5px; }
    .fc { flex: 1; min-height: 92px; display: grid; gap: 6px; margin-top: 10px; }
    .fi { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); padding: 6px 0; }
    .fi .h { font-family: var(--fm); font-size: 10.5px; letter-spacing: 1.5px; color: var(--mut); }
    .fi ha-icon { --mdc-icon-size: 26px; color: var(--ice); }
    .fi .v { font-family: var(--fc); font-size: 20px; font-weight: 500; }
    .fi .p { font-family: var(--fm); font-size: 9px; color: var(--gold); height: 10px; letter-spacing: 1px; text-transform: uppercase; }
    .fi.wet { border-color: rgba(240,164,58,0.5); background: var(--gold-soft); } .fi.wet ha-icon { color: var(--gold); }
    .air { flex: none; display: grid; gap: 6px; margin-top: 8px; }
    .aq { padding: 7px 10px 9px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); position: relative; cursor: pointer; min-width: 0; }
    .aq .k { font-family: var(--fm); font-size: 9.5px; letter-spacing: 2px; color: var(--mut); display: flex; align-items: center; gap: 6px; white-space: nowrap; }
    .aq .k i { width: 6px; height: 6px; border-radius: 50%; background: var(--ok); flex: none; }
    .aq .v { font-family: var(--fc); font-size: 23px; font-weight: 500; line-height: 1.05; margin-top: 3px; white-space: nowrap; }
    .aq .v small { font-size: 11px; color: var(--mut); margin-left: 3px; font-family: var(--fm); }
    .aq .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--line); }
    .aq .bar b { display: block; height: 100%; width: 0; background: var(--ok); transition: width .6s; }
    .aq.mid .k i, .aq.mid .bar b { background: var(--gold); } .aq.hi .k i, .aq.hi .bar b { background: var(--alert); } .aq.hi .v { color: var(--alert); }
    `;
  }

  render() {
    var c = this._config;
    var air = AIR.filter(function (a) { return c[a[0]]; });
    return (
      (c.weather && c.show_now ? '<div class="now" id="now"><ha-icon id="wi" icon="mdi:weather-cloudy"></ha-icon><div class="t" id="wt">--</div><div><div class="c" id="wc">—</div><div class="h" id="wh"></div></div></div>' : "") +
      (c.weather && +c.slots ? '<div class="fc" id="fc" style="grid-template-columns:repeat(' + clamp(+c.slots, 1, 8) + ',minmax(0,1fr))"></div>' : "") +
      (air.length ? '<div class="air" style="grid-template-columns:repeat(' + Math.min(air.length, 4) + ',minmax(0,1fr))">' + air.map(function (a) {
        return '<div class="aq" id="aq-' + a[0] + '" data-e="' + esc(c[a[0]]) + '"><div class="k"><i></i>' + a[1] + '</div><div class="v" id="av-' + a[0] + '">--</div><div class="bar"><b id="ab-' + a[0] + '"></b></div></div>';
      }).join("") + "</div>" : "") +
      (!c.weather && !air.length ? '<div class="empty">Pick a weather entity or air sensors</div>' : "")
    );
  }

  wire() {
    var self = this, c = this._config;
    if (this.$("now")) this.press(this.$("now"), { tap: function () { self.moreInfo(c.weather); } });
    this.$$(".aq").forEach(function (a) { self.press(a, { tap: function () { self.moreInfo(a.getAttribute("data-e")); } }); });
  }

  start() {
    var self = this, c = this._config;
    if (c.weather && this._hass.connection && this._hass.connection.subscribeMessage) {
      var sub = subscribeForecast(this._hass, c.weather, c.forecast_type || "hourly", function (fc) { self._fc = fc; self._renderFc(); });
      this._unsub = sub ? sub.catch(function () { self._unsub = null; }) : null;
    }
  }
  stop() { if (this._unsub) { this._unsub.then(function (u) { if (typeof u === "function") u(); }); this._unsub = null; } }

  _renderFc() {
    var el = this.$("fc"), c = this._config, self = this;
    if (!el || !this._fc) return;
    var now = Date.now(), daily = c.forecast_type === "daily", lang = (this._hass && this._hass.language) || "en";
    var items = this._fc.filter(function (f) { return new Date(f.datetime).getTime() > now - (daily ? 86400000 : 3600000); }).slice(0, +c.slots || 5);
    if (!items.length) { el.innerHTML = '<div class="empty" style="grid-column:1/-1;align-self:center">' + esc(this.t("no_forecast")) + "</div>"; return; }
    el.innerHTML = items.map(function (f) {
      var t = new Date(f.datetime), wet = isWet(f), h;
      try { h = daily ? t.toLocaleDateString(lang, { weekday: "short" }) : pad(t.getHours()) + ":00"; } catch (e) { h = pad(t.getHours()) + ":00"; }
      return '<div class="fi' + (wet ? " wet" : "") + '"><span class="h">' + esc(h) + '</span><ha-icon icon="' + (WX_ICONS[f.condition] || "mdi:weather-cloudy") + '"></ha-icon><span class="v">' + num(f.temperature) + '°</span><span class="p">' + (wet ? esc(self.t("timefall")) : "") + "</span></div>";
    }).join("");
    var temps = this._fc.slice(0, daily ? 3 : 24).map(function (f) { return +f.temperature; }).filter(function (v) { return !isNaN(v); });
    if (temps.length && this.$("wh")) this.$("wh").textContent = this.t("next24") + " · " + Math.min.apply(null, temps).toFixed(1) + "° / " + Math.max.apply(null, temps).toFixed(1) + "°";
  }

  update() {
    var c = this._config, self = this, w = this.st(c.weather);
    if (c.weather && c.show_now && !bad(w)) {
      this.$("wt").innerHTML = num(w.attributes.temperature) + "<small>°</small>";
      this.$("wc").textContent = this._hass.formatEntityState ? this._hass.formatEntityState(w) : w.state;
      this.$("wi").setAttribute("icon", WX_ICONS[w.state] || "mdi:weather-cloudy");
    }
    var worst = 0;
    AIR.forEach(function (a) {
      if (!c[a[0]]) return;
      var st = self.st(c[a[0]]), el = self.$("aq-" + a[0]);
      if (bad(st)) { self.$("av-" + a[0]).textContent = "--"; el.className = "aq"; return; }
      var v = parseFloat(st.state), lvl = a[3](v);
      worst = Math.max(worst, lvl);
      el.className = "aq" + (lvl === 1 ? " mid" : lvl === 2 ? " hi" : "");
      self.$("av-" + a[0]).innerHTML = (a[5] ? v.toFixed(1) : Math.round(v)) + (a[2] ? "<small>" + a[2] + "</small>" : "");
      self.$("ab-" + a[0]).style.width = clamp(a[4](v), 3, 100) + "%";
    });
    if (AIR.some(function (a) { return c[a[0]]; })) this.setMeta(this.t(worst === 2 ? "air_bad" : worst === 1 ? "air_fair" : "air_good"), worst === 2 ? "bad" : worst === 1 ? "warn" : "");
  }
}

defineCard("ds-atmosphere", DsAtmosphere, { name: "DS · Atmosphere", description: "Current weather, forecast tiles (Timefall hours highlighted) and air-quality sensors." });
