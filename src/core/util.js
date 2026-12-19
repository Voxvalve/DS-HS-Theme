export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
export function pad(n) { return n < 10 ? "0" + n : "" + n; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function bad(st) { return !st || st.state === "unavailable" || st.state === "unknown"; }
export function num(v, d) { var n = parseFloat(v); return isNaN(n) ? "--" : n.toFixed(d == null ? 1 : d); }
export function domain(id) { return String(id || "").split(".")[0]; }

export const WX_ICONS = {
  "clear-night": "mdi:weather-night", cloudy: "mdi:weather-cloudy", exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog", hail: "mdi:weather-hail", lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy", partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring", rainy: "mdi:weather-rainy", snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy", sunny: "mdi:weather-sunny", windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};

export const HA_COLORS = {
  red: "#f44336", pink: "#e91e63", purple: "#926bc7", "deep-purple": "#6e41ab", indigo: "#3f51b5",
  blue: "#2196f3", "light-blue": "#03a9f4", cyan: "#00bcd4", teal: "#009688", green: "#4caf50",
  "light-green": "#8bc34a", lime: "#b5c72a", yellow: "#f5c400", amber: "#ffb300", orange: "#ff9800",
  "deep-orange": "#ff6f22", brown: "#795548", grey: "#9e9e9e", "blue-grey": "#607d8b",
};
export function color(c, fallback) { return !c ? fallback : HA_COLORS[c] || c; }

export function isWet(f) {
  return /rain|pour|snow|hail|lightning/.test((f && f.condition) || "") || ((f && f.precipitation) || 0) >= 0.3;
}

// First wet hour in the next `hours` hours, or null. Returns {f, mins, kind}
export function nextWet(forecast, hours) {
  if (!forecast) return null;
  var now = Date.now();
  for (var i = 0; i < forecast.length && i < (hours || 6); i++) {
    var f = forecast[i], t = new Date(f.datetime).getTime();
    if (t < now - 3600000) continue;
    if (isWet(f)) {
      var c = f.condition || "";
      var kind = /snow/.test(c) ? "timefall_snow" : /hail/.test(c) ? "timefall_hail" : /lightning/.test(c) ? "timefall_storm" : "timefall";
      return { f: f, mins: Math.round((t - now) / 60000), kind: kind };
    }
  }
  return null;
}

export function ago(iso) {
  if (!iso) return "";
  var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + " min ago";
  var h = Math.round(m / 60);
  if (h < 24) return h + " h ago";
  return Math.round(h / 24) + " d ago";
}

export function pct(st) {
  if (!st || st.state !== "on") return 0;
  return st.attributes.brightness != null ? Math.round((st.attributes.brightness / 255) * 100) : 100;
}

// Pollen / air level helper: 0 none, 1 low, 2 mid, 3 high
export function level(value, low, high) {
  var n = parseFloat(value);
  if (isNaN(n)) {
    var s = String(value || "").toLowerCase();
    return /ingen|none|^no /.test(s) ? 0 : /lav|low/.test(s) ? 1 : /moder|middel|medium/.test(s) ? 2 : /høj|hoj|high|meget/.test(s) ? 3 : 1;
  }
  return n <= 0 ? 0 : n < low ? 1 : n < high ? 2 : 3;
}

// MJPEG stream / snapshot polling for one <img>, with fallback and pause when hidden.
export class CameraFeed {
  constructor(img, onState) {
    this.img = img;
    this.onState = onState || function () {};
    this.token = null;
    this.timer = null;
    this.mode = null;
    var self = this;
    img.addEventListener("error", function () {
      if (self.mode === "stream") { self.mode = "snapshot"; self.token = null; self.update(self._st, self._cfg); }
      else self.onState("off");
    });
    img.addEventListener("load", function () { self.onState("on"); });
  }
  update(st, cfg) {
    this._st = st; this._cfg = cfg;
    if (document.hidden) return;
    if (bad(st) || !st.attributes.access_token) { this.onState("off"); return; }
    if (!this.mode) this.mode = cfg.mode === "stream" ? "stream" : "snapshot";
    var token = st.attributes.access_token;
    if (token === this.token) return;
    this.token = token;
    clearInterval(this.timer);
    var self = this, id = st.entity_id;
    if (this.mode === "stream") {
      this.img.src = "/api/camera_proxy_stream/" + id + "?token=" + encodeURIComponent(token);
    } else {
      var snap = function () {
        if (document.hidden || !self._st) return;
        self.img.src = "/api/camera_proxy/" + id + "?token=" + encodeURIComponent(self._st.attributes.access_token) + "&t=" + Date.now();
      };
      snap();
      this.timer = setInterval(snap, Math.max(1, +cfg.interval || 4) * 1000);
    }
    this.onState(this.mode);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.token = null;
    if (this.img) this.img.removeAttribute("src");
  }
}

// Thermostat targets: [t] for single-setpoint, [low, high] for heat_cool/auto ranges.
export function tgt(st) {
  if (!st) return null;
  var a = st.attributes, t = parseFloat(a.temperature);
  if (!isNaN(t)) return [t];
  var lo = parseFloat(a.target_temp_low), hi = parseFloat(a.target_temp_high);
  return !isNaN(lo) && !isNaN(hi) ? [lo, hi] : null;
}
export function tgtShift(st, cur, d, step) {
  var a = st.attributes, s = step || a.target_temp_step || 0.5;
  return cur.map(function (v) { return Math.round(clamp(v + s * d, a.min_temp || 5, a.max_temp || 35) * 10) / 10; });
}
export function tgtHtml(v) {
  return v.length === 1 ? v[0].toFixed(1) + "<small>°</small>" : v[0].toFixed(1) + "<small>–</small>" + v[1].toFixed(1) + "<small>°</small>";
}
export function tgtText(v) { return v.length === 1 ? v[0].toFixed(1) + "°" : v[0].toFixed(1) + "–" + v[1].toFixed(1) + "°"; }
export function tgtData(id, v) {
  return v.length === 1 ? { entity_id: id, temperature: v[0] } : { entity_id: id, target_temp_low: v[0], target_temp_high: v[1] };
}

// Subscribe to a weather forecast, picking a type the entity actually supports
// (supported_features: 1 = daily, 2 = hourly, 4 = twice daily). Returns the unsubscribe promise.
export function subscribeForecast(hass, entity, preferred, cb) {
  if (!hass || !entity || !hass.connection || !hass.connection.subscribeMessage) return null;
  var st = hass.states[entity], f = st ? st.attributes.supported_features || 0 : 0;
  var bits = { daily: 1, hourly: 2, twice_daily: 4 };
  var order = [preferred || "hourly", "hourly", "twice_daily", "daily"];
  var type = order.find(function (t) { return f & bits[t]; });
  if (!type) return null;
  return hass.connection.subscribeMessage(function (ev) { cb(ev.forecast || [], type); }, { type: "weather/subscribe_forecast", forecast_type: type, entity_id: entity });
}
