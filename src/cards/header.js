import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, pad, bad, num, WX_ICONS, nextWet, subscribeForecast } from "../core/util.js";

// Title bar: name // knot, network status, clock, weather with Timefall warning.
class DsHeader extends DsCard {
  static get defaults() { return { hide_frame: true, show_clock: true, show_seconds: false, show_date: true, timefall_hours: 6 }; }

  static getStubConfig(hass) {
    var w = Object.keys(hass.states).find(function (e) { return e.indexOf("weather.") === 0; });
    return { title: "Safehouse", subtitle: "Knot 01", weather: w || "" };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "subtitle", selector: { text: {} } },
        { name: "weather", selector: { entity: { domain: "weather" } } },
        { type: "grid", name: "", schema: [
          { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
          { name: "humidity", selector: { entity: { domain: "sensor", device_class: "humidity" } } },
        ] },
        { type: "grid", name: "", schema: [
          { name: "show_clock", selector: { boolean: {} } },
          { name: "show_seconds", selector: { boolean: {} } },
          { name: "show_date", selector: { boolean: {} } },
        ] },
        { type: "expandable", title: "Network status line", icon: "mdi:access-point-network", schema: [
          { name: "status_text", selector: { text: {} } },
          { name: "lock", selector: { entity: { domain: "lock" } } },
          { name: "alarm", selector: { entity: { domain: "alarm_control_panel" } } },
          { name: "lockdown", selector: { entity: { domain: "input_boolean" } } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "timefall_hours", selector: { number: { min: 1, max: 24, mode: "box" } } },
          { name: "hide_frame", selector: { boolean: {} } },
          LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({
        subtitle: "Subtitle (e.g. Knot 01)",
        temperature: "Inside temperature (optional)",
        humidity: "Inside humidity (optional)",
        status_text: "Fixed status text (optional)",
        lock: "Watch lock for status",
        alarm: "Watch alarm for status",
        lockdown: "Watch lockdown for status",
        timefall_hours: "Warn about Timefall within (hours)",
        hide_frame: "Hide panel frame",
      }),
    };
  }
  getGridOptions() { return { columns: "full", rows: 2, min_rows: 1 }; }
  getCardSize() { return 2; }

  defaultTitle() { return false; }
  header() { return ""; }
  static get styles() {
    return `
    .hd { display: flex; align-items: stretch; gap: 16px; min-height: 64px; height: 100%; }
    .brand { flex: 0 1 auto; display: flex; flex-direction: column; justify-content: center; min-width: 0; }
    .bt { font-family: var(--fc); font-size: 40px; font-weight: 600; letter-spacing: 7px; line-height: 0.95; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bt .sl { color: var(--ice2); margin: 0 8px; font-weight: 400; letter-spacing: 0; }
    .bt .sub { font-size: 21px; letter-spacing: 5px; color: var(--ice); font-weight: 400; }
    .net { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
    .bars { display: flex; gap: 2px; align-items: flex-end; height: 10px; }
    .bars i { width: 3px; background: var(--ice); }
    .bars i:nth-child(1) { height: 4px; } .bars i:nth-child(2) { height: 6px; } .bars i:nth-child(3) { height: 8px; } .bars i:nth-child(4) { height: 10px; }
    .bars.weak i:nth-child(n+3) { opacity: 0.2; }
    .net .lbl.bad { color: var(--alert); }
    .clock { flex: 1; position: relative; display: flex; align-items: center; justify-content: center; gap: 20px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); min-width: 0; }
    .clock::before { content: ""; position: absolute; left: 0; top: -1px; width: 36px; height: 2px; background: var(--ice); }
    .clock::after { content: ""; position: absolute; right: 0; bottom: -1px; width: 36px; height: 2px; background: var(--ice); }
    .time { font-family: var(--fc); font-size: 60px; font-weight: 500; letter-spacing: 3px; line-height: 1; font-variant-numeric: tabular-nums; display: flex; align-items: baseline; }
    .time .c { color: var(--ice); animation: blink 2s steps(1) infinite; }
    .time .s { font-size: 22px; color: var(--ice); margin-left: 8px; }
    .dow { font-family: var(--fc); font-size: 21px; font-weight: 600; letter-spacing: 5px; line-height: 1; text-transform: uppercase; }
    .date { font-family: var(--fm); font-size: 11.5px; letter-spacing: 2.5px; color: var(--mut); margin-top: 6px; text-transform: uppercase; }
    .wx { flex: none; display: flex; align-items: center; gap: 10px; justify-content: flex-end; }
    .wx ha-icon { --mdc-icon-size: 32px; color: var(--ice); }
    .wx.tf ha-icon { color: var(--gold); }
    .wx .t { font-family: var(--fc); font-size: 32px; font-weight: 500; line-height: 1; text-align: right; }
    .wx .t small { font-size: 16px; color: var(--mut); }
    .wx .lbl { margin-top: 5px; text-align: right; }
    .wx.tf .lbl { color: var(--gold); animation: blink 2.4s infinite; }
    .wx.in { margin-left: 34px; }
    .wx.in ha-icon { --mdc-icon-size: 28px; color: var(--mut); }
    .wx.in .t, .wx.in .lbl { text-align: left; }
    .hd.compact .wx.in { display: none; }
    .hd.compact .clock { display: none; }
    .hd.compact { justify-content: space-between; }
    .hd.compact .bt { font-size: 32px; letter-spacing: 5px; }
    .hd.compact .bt .sub { font-size: 17px; }
    .hd.compact .wx .t { font-size: 28px; }
    .hd.tiny { gap: 10px; }
    .hd.tiny .bt { font-size: 24px; letter-spacing: 3px; }
    .hd.tiny .bt .sl { margin: 0 4px; }
    .hd.tiny .bt .sub { font-size: 13px; letter-spacing: 3px; }
    .hd.tiny .net .lbl { font-size: 9px; letter-spacing: 1.5px; }
    .hd.tiny .wx { gap: 6px; }
    .hd.tiny .wx ha-icon { --mdc-icon-size: 24px; }
    .hd.tiny .wx .t { font-size: 22px; }
    .hd.tiny .wx .lbl { font-size: 9px; letter-spacing: 1.5px; }
    `;
  }

  render() {
    var c = this._config;
    return (
      '<div class="hd" id="hd">' +
      '<div class="brand"><div class="bt">' + esc(c.title || "Safehouse") + (c.subtitle ? '<span class="sl">//</span><span class="sub">' + esc(c.subtitle) + "</span>" : "") + "</div>" +
      '<div class="net"><span class="bars" id="bars"><i></i><i></i><i></i><i></i></span><span class="lbl" id="net"></span></div></div>' +
      (c.show_clock !== false ? '<div class="clock"><div class="time" id="time"></div>' + (c.show_date !== false ? '<div><div class="dow" id="dow"></div><div class="date" id="date"></div></div>' : "") + "</div>" : "") +
      (c.weather ? '<div class="wx" id="wx"><div><div class="t" id="wt">--</div><div class="lbl" id="wl"></div></div><ha-icon id="wi" icon="mdi:weather-cloudy"></ha-icon></div>' : "") +
      (c.temperature ? '<div class="wx in" id="ins"><ha-icon icon="mdi:home-thermometer-outline"></ha-icon><div><div class="t" id="it">--</div><div class="lbl" id="il"></div></div></div>' : "") +
      "</div>"
    );
  }

  wire() {
    var self = this, c = this._config;
    if (window.ResizeObserver) {
      this._ro = new ResizeObserver(function () {
        var w = self.getBoundingClientRect().width;
        self.$("hd").classList.toggle("compact", w < (c.compact_below || 620) || c.show_clock === false);
        self.$("hd").classList.toggle("tiny", w < 440);
      });
      this._ro.observe(this);
    }
    var wx = this.$("wx");
    if (wx) this.press(wx, { tap: function () { self.moreInfo(c.weather); } });
    var ins = this.$("ins");
    if (ins) this.press(ins, { tap: function () { self.moreInfo(c.temperature); } });
  }

  start() {
    var self = this, c = this._config;
    this._clock();
    this.every(function () { self._clock(); }, 1000);
    if (c.weather && this._hass.connection && this._hass.connection.subscribeMessage) {
      var sub = subscribeForecast(this._hass, c.weather, "hourly", function (fc) { self._fc = fc; self.update(); });
      this._unsub = sub ? sub.catch(function () { self._unsub = null; }) : null;
    }
  }
  stop() {
    if (this._unsub) { this._unsub.then(function (u) { if (typeof u === "function") u(); }); this._unsub = null; }
  }

  _clock() {
    var c = this._config, t = this.$("time");
    if (!t) return;
    var d = new Date(), lang = (this._hass && this._hass.language) || "en";
    t.innerHTML = pad(d.getHours()) + '<span class="c">:</span>' + pad(d.getMinutes()) + (c.show_seconds ? '<span class="s">' + pad(d.getSeconds()) + "</span>" : "");
    if (this.$("dow")) {
      try {
        this.$("dow").textContent = d.toLocaleDateString(lang, { weekday: "long" });
        this.$("date").textContent = d.toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" });
      } catch (e) {}
    }
  }

  update() {
    var c = this._config, self = this;
    if (c.temperature) {
      var it = this.st(c.temperature), ih = this.st(c.humidity);
      this.$("it").innerHTML = bad(it) ? "--" : num(it.state) + "<small>°</small>";
      this.$("il").textContent = this.t("inside") + (ih && !bad(ih) ? " · " + Math.round(+ih.state) + "% RH" : "");
    }
    // network status
    var notes = [];
    var l = this.st(c.lock);
    if (l && /unlocked|open|jammed/.test(l.state)) notes.push(this.t(l.state === "jammed" ? "jammed" : "unlocked"));
    var a = this.st(c.alarm);
    if (a && a.state === "triggered") notes.push(this.t("triggered"));
    var ld = this.st(c.lockdown);
    if (ld && ld.state === "on") notes.push(this.t("lockdown"));
    var net = this.$("net"), bars = this.$("bars");
    if (this._hass.connected === false) { bars.className = "bars weak"; net.textContent = this.t("network_lost"); net.className = "lbl bad"; }
    else {
      bars.className = "bars";
      net.textContent = c.status_text || (notes.length ? this.t("warning") + " · " + notes.join(" · ") : this.t("network_ok"));
      net.className = "lbl" + (notes.length ? " bad" : "");
    }
    // weather + timefall
    var w = this.st(c.weather);
    if (c.weather && !bad(w)) {
      var unit = (w.attributes.temperature_unit || "°C").replace("°", "");
      this.$("wt").innerHTML = num(w.attributes.temperature) + "<small>°" + esc(unit) + "</small>";
      var wet = nextWet(this._fc, c.timefall_hours || 6);
      var wx = this.$("wx");
      wx.classList.toggle("tf", !!wet);
      if (wet) {
        this.$("wl").textContent = this.t(wet.kind) + " " + (wet.mins <= 30 ? this.t("now") : this.t("in_h", { h: Math.max(1, Math.round(wet.mins / 60)) }));
        this.$("wi").setAttribute("icon", "mdi:weather-pouring");
      } else {
        this.$("wl").textContent = this._hass.formatEntityState ? this._hass.formatEntityState(w) : w.state;
        this.$("wi").setAttribute("icon", WX_ICONS[w.state] || "mdi:weather-cloudy");
      }
    }
  }
}

defineCard("ds-header", DsHeader, { name: "DS · Header", description: "Title, knot number, network status, clock and weather with Timefall warning." });
