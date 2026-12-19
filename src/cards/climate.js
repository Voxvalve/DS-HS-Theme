import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, num, clamp, tgt, tgtShift, tgtHtml, tgtText, tgtData } from "../core/util.js";

var MODE_ICONS = { heat: "mdi:fire", cool: "mdi:snowflake", heat_cool: "mdi:sun-snowflake-variant", auto: "mdi:thermostat-auto", dry: "mdi:water-percent", fan_only: "mdi:fan", off: "mdi:power" };

class DsClimate extends DsCard {
  static get defaults() { return { gauge_min: 10, gauge_max: 30, show_modes: false, windows: [] }; }
  static getStubConfig(hass) {
    var e = Object.keys(hass.states).find(function (x) { return x.indexOf("climate.") === 0; });
    return { entity: e || "" };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "climate" } } },
        { type: "grid", name: "", schema: [
          { name: "gauge_min", selector: { number: { min: -10, max: 40, mode: "box" } } },
          { name: "gauge_max", selector: { number: { min: 0, max: 60, mode: "box" } } },
          { name: "step", selector: { number: { min: 0.1, max: 5, step: 0.1, mode: "box" } } },
          { name: "show_modes", selector: { boolean: {} } },
        ] },
        { name: "windows", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
          entity: { label: "Window sensor", required: true, selector: { entity: { domain: "binary_sensor" } } },
          name: { label: "Name", selector: { text: {} } },
        } } } },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ entity: "Thermostat", gauge_min: "Gauge from (default 10°)", gauge_max: "Gauge to (default 30°)", step: "Step (blank = thermostat default)", show_modes: "Show mode buttons", windows: "Window sensors" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  getCardSize() { return 6; }
  defaultTitle() { return this.t("climate"); }

  static get styles() {
    return `
    .gauge { position: relative; flex: 1; min-height: 170px; display: flex; justify-content: center; cursor: pointer; }
    .gauge svg { height: 100%; width: 100%; max-height: 260px; overflow: visible; }
    .ds:not(.fill) .gauge { flex: none; height: 210px; min-height: 0; }
    .tk { stroke: rgba(159,211,222,0.14); stroke-width: 2.4; }
    .tk.on { stroke: var(--ice); } .tk.hot { stroke: var(--gold); } .tk.set { stroke: var(--gold); stroke-width: 4; }
    .gl { font-family: var(--fm); font-size: 7px; fill: var(--mut); letter-spacing: 1px; }
    .gc { position: absolute; left: 0; right: 0; top: 60%; transform: translateY(-60%); display: flex; flex-direction: column; align-items: center; pointer-events: none; }
    .gt { font-family: var(--fc); font-size: 54px; font-weight: 500; line-height: 1; font-variant-numeric: tabular-nums; }
    .gt small { font-size: 22px; color: var(--mut); margin-left: 2px; }
    .ga { font-family: var(--fm); font-size: 10.5px; letter-spacing: 3px; color: var(--mut); margin-top: 6px; border: 1px solid var(--line); padding: 2px 8px; text-transform: uppercase; }
    .ga.heating { color: var(--gold); border-color: var(--gold); }
    .set { flex: none; display: flex; gap: 8px; margin-top: 8px; height: 46px; }
    .set button { width: 56px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--line2); background: rgba(10,14,17,0.6); color: var(--ice); }
    .set button ha-icon { --mdc-icon-size: 24px; }
    .set button:active { background: var(--ice); color: var(--bg); }
    .sv { flex: 1; display: flex; align-items: center; justify-content: center; gap: 10px; border: 1px solid var(--line2); background: rgba(0,0,0,0.3); }
    .sv .v { font-family: var(--fc); font-size: 28px; font-weight: 500; color: var(--gold); font-variant-numeric: tabular-nums; }
    .sv .v small { font-size: 15px; color: var(--mut); }
    .sv.pending .v { animation: blink 0.8s infinite; }
    .modes { flex: none; display: flex; gap: 8px; margin-top: 8px; }
    .modes button { flex: 1; height: 38px; display: flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid var(--line2); font-family: var(--fm); font-size: 11px; letter-spacing: 2px; color: var(--mut); text-transform: uppercase; }
    .modes button ha-icon { --mdc-icon-size: 18px; }
    .modes button.on { border-color: var(--ok); color: var(--ok); }
    .wins { flex: none; display: flex; gap: 8px; margin-top: 8px; }
    .win { flex: 1; min-width: 0; height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); cursor: pointer; }
    .win ha-icon { --mdc-icon-size: 20px; color: var(--ok); flex: none; }
    .win .n { font-family: var(--fc); font-size: 16px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .win .s { margin-left: auto; font-family: var(--fm); font-size: 10px; letter-spacing: 1.5px; color: var(--ok); text-transform: uppercase; flex: none; }
    .win.open { border-color: var(--alert); background: var(--alert-soft); } .win.open ha-icon, .win.open .s { color: var(--alert); }
    `;
  }

  render() {
    var c = this._config, N = 41, ticks = "";
    for (var i = 0; i < N; i++) {
      var ang = ((210 - (240 * i) / (N - 1)) * Math.PI) / 180;
      ticks += '<line class="tk" id="tk' + i + '" x1="' + (100 + 78 * Math.cos(ang)).toFixed(2) + '" y1="' + (100 - 78 * Math.sin(ang)).toFixed(2) +
        '" x2="' + (100 + 90 * Math.cos(ang)).toFixed(2) + '" y2="' + (100 - 90 * Math.sin(ang)).toFixed(2) + '"/>';
    }
    var a0 = (210 * Math.PI) / 180, a1 = (-30 * Math.PI) / 180;
    ticks += '<text class="gl" x="' + (100 + 70 * Math.cos(a0)).toFixed(1) + '" y="' + (103 - 70 * Math.sin(a0)).toFixed(1) + '" text-anchor="middle">' + c.gauge_min + "°</text>" +
      '<text class="gl" x="' + (100 + 70 * Math.cos(a1)).toFixed(1) + '" y="' + (103 - 70 * Math.sin(a1)).toFixed(1) + '" text-anchor="middle">' + c.gauge_max + "°</text>";
    var wins = (c.windows || []).map(function (w, i) {
      return '<div class="win" id="w' + i + '"><ha-icon id="wi' + i + '" icon="mdi:window-closed-variant"></ha-icon><span class="n">' + esc(w.name || w.entity) + '</span><span class="s" id="ws' + i + '">—</span></div>';
    }).join("");
    return (
      '<div class="gauge" id="gauge"><svg viewBox="0 2 200 146" preserveAspectRatio="xMidYMid meet">' + ticks + "</svg>" +
      '<div class="gc"><div class="gt" id="gt">--</div><div class="ga" id="ga">—</div></div></div>' +
      '<div class="set"><button data-d="-1" aria-label="Lower"><ha-icon icon="mdi:minus"></ha-icon></button><div class="sv" id="sv"><span class="lbl">' + esc(this.t("target")) + '</span><span class="v" id="sp">--</span></div>' +
      '<button data-d="1" aria-label="Raise"><ha-icon icon="mdi:plus"></ha-icon></button></div>' +
      (c.show_modes ? '<div class="modes" id="modes"></div>' : "") +
      (wins ? '<div class="wins">' + wins + "</div>" : "")
    );
  }

  wire() {
    var self = this, c = this._config;
    this.$$("[data-d]").forEach(function (b) {
      b.addEventListener("click", function () {
        var st = self.st(c.entity);
        if (bad(st)) return;
        var base = self._pending || tgt(st);
        if (!base) return;
        self._pending = tgtShift(st, base, +b.getAttribute("data-d"), c.step);
        self.$("sp").innerHTML = tgtHtml(self._pending);
        self.$("sv").classList.add("pending");
        clearTimeout(self._setT);
        self._setT = setTimeout(function () {
          var v = self._pending;
          self.call("climate", "set_temperature", tgtData(c.entity, v));
          self.toast(self.t("order_sent") + " · " + self.t("target") + " " + tgtText(v));
          setTimeout(function () { self._pending = null; self.$("sv").classList.remove("pending"); self.update(); }, 1500);
        }, 900);
      });
    });
    this.press(this.$("gauge"), { tap: function () { self.moreInfo(c.entity); } });
    (c.windows || []).forEach(function (w, i) { self.press(self.$("w" + i), { tap: function () { self.moreInfo(w.entity); } }); });
  }

  update() {
    var c = this._config, self = this, cl = this.st(c.entity);
    var openW = 0;
    (c.windows || []).forEach(function (w, i) {
      var st = self.st(w.entity), open = st && st.state === "on";
      if (open) openW++;
      self.$("w" + i).className = "win" + (open ? " open" : "");
      self.$("ws" + i).textContent = bad(st) ? self.t("no_signal") : self.t(open ? "window_open" : "window_closed");
      self.$("wi" + i).setAttribute("icon", open ? "mdi:window-open-variant" : "mdi:window-closed-variant");
    });
    if (bad(cl)) { this.$("gt").textContent = "--"; this.$("ga").textContent = this.t("no_signal"); this.setMeta(""); return; }
    var cur = parseFloat(cl.attributes.current_temperature), tv = tgt(cl), set = tv ? tv[0] : NaN;
    this.$("gt").innerHTML = num(cur) + "<small>°</small>";
    var act = cl.attributes.hvac_action || cl.state;
    this.$("ga").textContent = String(act).replace("_", " ");
    this.$("ga").className = "ga" + (act === "heating" ? " heating" : "");
    if (this._pending == null) this.$("sp").innerHTML = cl.state === "off" ? this.t("off") : tv ? tgtHtml(tv) : "--";
    var mn = +c.gauge_min, mx = +c.gauge_max, N = 41;
    var ci = isNaN(cur) ? -1 : Math.round(((clamp(cur, mn, mx) - mn) / (mx - mn)) * (N - 1));
    var si = isNaN(set) ? -1 : Math.round(((clamp(set, mn, mx) - mn) / (mx - mn)) * (N - 1));
    for (var i = 0; i < N; i++) {
      var cls = "tk";
      if (i <= ci) cls += act === "heating" && i > ci - 6 ? " hot" : " on";
      if (i === si) cls = "tk set";
      this.$("tk" + i).setAttribute("class", cls);
    }
    if (openW) this.setMeta(this.t("windows_open", { n: openW }), "bad");
    else this.setMeta(cl.state === "off" ? this.t("off") : String(cl.state).replace("_", " "));
    if (c.show_modes) {
      var modes = cl.attributes.hvac_modes || [], key = modes.join(",");
      if (key !== this._modesKey) {
        this._modesKey = key;
        var me = this.$("modes");
        me.innerHTML = modes.map(function (m) { return '<button data-m="' + esc(m) + '"><ha-icon icon="' + (MODE_ICONS[m] || "mdi:thermostat") + '"></ha-icon>' + esc(m.replace("_", " ")) + "</button>"; }).join("");
        Array.prototype.forEach.call(me.querySelectorAll("button"), function (b) {
          b.addEventListener("click", function () { self.call("climate", "set_hvac_mode", { entity_id: c.entity, hvac_mode: b.getAttribute("data-m") }); });
        });
      }
      Array.prototype.forEach.call(this.$("modes").querySelectorAll("button"), function (b) { b.classList.toggle("on", b.getAttribute("data-m") === cl.state); });
    }
  }
}

defineCard("ds-climate", DsClimate, { name: "DS · Climate", description: "Thermostat gauge with target ± and window sensors. Mode buttons optional." });
