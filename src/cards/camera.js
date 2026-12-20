import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, pad, bad, num, CameraFeed } from "../core/util.js";

// Home Assistant's own live player (<ha-camera-stream>: WebRTC via go2rtc, else HLS) is
// loaded on demand with the picture cards. Ask the card helpers for one to pull it in.
var streamReady = null;
function loadCameraStream(entity) {
  if (customElements.get("ha-camera-stream")) return Promise.resolve(true);
  if (!streamReady) {
    streamReady = new Promise(function (resolve) {
      var done = false, finish = function (ok) { if (!done) { done = true; resolve(ok); } };
      customElements.whenDefined("ha-camera-stream").then(function () { finish(true); });
      setTimeout(function () { finish(!!customElements.get("ha-camera-stream")); }, 8000);
      Promise.resolve(window.loadCardHelpers ? window.loadCardHelpers() : null).then(function (h) {
        if (!h) return finish(false);
        var el = h.createCardElement({ type: "picture-entity", entity: entity, camera_view: "live", show_name: false, show_state: false });
        el.style.display = "none";
        document.body.appendChild(el);
        setTimeout(function () { el.remove(); }, 9000);
      }).catch(function () { finish(false); });
    });
  }
  return streamReady.then(function (ok) { if (!ok) streamReady = null; return ok; });
}

class DsCamera extends DsCard {
  static get defaults() { return { mode: "live", interval: 4, number: 1 }; }
  static getStubConfig(hass) {
    var e = Object.keys(hass.states).find(function (x) { return x.indexOf("camera.") === 0; });
    return { entity: e || "", name: "Front door" };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "camera" } } },
        { name: "name", selector: { text: {} } },
        { type: "grid", name: "", schema: [
          { name: "mode", selector: { select: { mode: "dropdown", options: [
            { value: "live", label: "Live video (smooth: WebRTC / HLS)" },
            { value: "snapshot", label: "Snapshot (light on data)" },
            { value: "mjpeg", label: "MJPEG stream (old, can be choppy)" },
          ] } } },
          { name: "interval", selector: { number: { min: 1, max: 60, mode: "box", unit_of_measurement: "s" } } },
          { name: "number", selector: { number: { min: 1, max: 99, mode: "box" } } },
          { name: "weather", selector: { entity: { domain: "weather" } } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ name: "Name on the feed", interval: "Snapshot every", number: "Scan number", weather: "Show temperature from" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 4 }; }
  getCardSize() { return 5; }
  defaultTitle() { return this._config.name || this.t("camera"); }
  headerExtra() { return ""; }

  static get styles() {
    return `
    .feed { position: relative; flex: none; width: 100%; aspect-ratio: 16 / 9; background: #05080a; overflow: hidden; cursor: pointer; border: 1px solid var(--line); }
    .fill .feed { flex: 1; min-height: 0; aspect-ratio: auto; }
    .feed img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: saturate(0.7) contrast(1.05); }
    .feed ha-camera-stream { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; --video-max-height: 100%; filter: saturate(0.7) contrast(1.05); }
    .feed.live img { display: none; }
    .grade { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(10,14,17,0.35), transparent 30%, transparent 70%, rgba(10,14,17,0.55)); }
    .tick { position: absolute; width: 16px; height: 16px; border: 0 solid var(--ice); opacity: 0.85; pointer-events: none; }
    .tick.a { left: 10px; top: 10px; border-width: 1.5px 0 0 1.5px; } .tick.b { right: 10px; top: 10px; border-width: 1.5px 1.5px 0 0; }
    .tick.c { left: 10px; bottom: 10px; border-width: 0 0 1.5px 1.5px; } .tick.d { right: 10px; bottom: 10px; border-width: 0 1.5px 1.5px 0; }
    .ov { position: absolute; left: 16px; top: 14px; display: flex; gap: 6px; }
    .rec i { width: 7px; height: 7px; border-radius: 50%; background: var(--alert); animation: blink 1.4s infinite; }
    .nm { position: absolute; left: 16px; bottom: 14px; }
    .ts { position: absolute; right: 16px; bottom: 14px; }
    .off { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; flex-direction: column; gap: 8px; font-family: var(--fm); font-size: 12px; letter-spacing: 3px; color: var(--mut); text-transform: uppercase; }
    .off ha-icon { --mdc-icon-size: 34px; }
    .feed.dead .off { display: flex; }
    `;
  }
  render() {
    var c = this._config;
    return (
      '<div class="feed" id="feed"><img id="img" alt=""><div class="grade"></div><span class="tick a"></span><span class="tick b"></span><span class="tick c"></span><span class="tick d"></span>' +
      '<div class="ov"><span class="chip rec"><i></i><span id="mode"></span></span>' + (c.weather ? '<span class="chip"><ha-icon icon="mdi:thermometer"></ha-icon><span id="tmp">--</span></span>' : "") + "</div>" +
      '<span class="chip nm">' + esc(this.t("scan_tag")) + "-" + pad(+c.number || 1) + " // " + esc(String(c.name || this.name(c.entity)).toUpperCase()) + "</span>" +
      '<span class="chip ts" id="ts">--:--:--</span>' +
      '<div class="off"><ha-icon icon="mdi:cctv-off"></ha-icon>' + esc(this.t("signal_lost")) + "</div></div>"
    );
  }
  // "stream" was the old name for live video.
  get mode() { var m = this._config.mode; return m === "stream" ? "live" : m || "live"; }

  wire() {
    var self = this, c = this._config;
    this.press(this.$("feed"), { tap: function () { self.moreInfo(c.entity); } });
    this._feed = new CameraFeed(this.$("img"), function (state) {
      self.$("feed").classList.toggle("dead", state === "off");
      if (state === "stream") { self.$("mode").textContent = self.t("feed"); self.setMeta(self.t("feed")); }
      if (state === "snapshot") { self.$("mode").textContent = self.t("scan_feed"); self.setMeta(self.t("scan_feed")); }
    });
    this._vis = function () {
      if (document.hidden) { self._feed.stop(); self._dropPlayer(); }
      else self.update();
    };
    document.addEventListener("visibilitychange", this._vis);
  }
  start() {
    var self = this;
    this.every(function () {
      var d = new Date(), ts = self.$("ts");
      if (ts) ts.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
      if (self._player) self._showKind();
    }, 1000);
  }
  stop() {
    if (this._feed) this._feed.stop();
    this._dropPlayer();
    document.removeEventListener("visibilitychange", this._vis);
  }

  // What is actually playing: "webrtc", "hls", "mjpeg" or "nostream" (camera offers snapshots only).
  _streamKind(st) {
    if (!st || !((st.attributes.supported_features || 0) & 2)) return "nostream";
    var r = this._player && this._player.shadowRoot;
    if (!r) return "";
    if (r.querySelector("ha-web-rtc-player:not(.hidden)")) return "webrtc";
    if (r.querySelector("ha-hls-player:not(.hidden)")) return "hls";
    if (r.querySelector("img")) return "mjpeg";
    return "";
  }
  _showKind() {
    var st = this.st(this._config.entity), k = this._streamKind(st);
    if (!k || k === this._kind) return;
    this._kind = k;
    var label = { webrtc: "WebRTC", hls: "HLS", mjpeg: "MJPEG", nostream: this.t("no_stream") }[k];
    this.$("mode").textContent = this.t("feed") + " · " + label;
    if (k === "nostream") this.setMeta(this.t("no_stream_hint"), "bad");
    else if (k === "mjpeg") this.setMeta(this.t("mjpeg_hint"), "bad");
    else this.setMeta(this.t("feed") + " · " + label);
    try { console.info("DS-HS Theme · " + this._config.entity + " plays as " + k + (k === "nostream" ? " (the camera entity has no stream support, so video is built from snapshots)" : "")); } catch (e) {}
  }

  _dropPlayer() {
    if (this._player) { this._player.remove(); this._player = null; }
    var f = this.$("feed");
    if (f) f.classList.remove("live");
  }
  _live(st) {
    var self = this, feed = this.$("feed");
    if (!feed || document.hidden || !this.isConnected) return;
    if (bad(st)) { this._dropPlayer(); feed.classList.add("dead"); return; }
    feed.classList.remove("dead");
    if (this._player) {
      if (this._player.stateObj !== st) this._player.stateObj = st;
      if (this._player.hass !== this._hass && (!this._player.hass || this._player.hass.connection !== this._hass.connection)) this._player.hass = this._hass;
      return;
    }
    if (this._loading) return;
    this._loading = true;
    // Show snapshots while the player loads (and keep them if it can't).
    this._feed.update(st, { mode: "snapshot", interval: this._config.interval });
    loadCameraStream(st.entity_id).then(function (ok) {
      self._loading = false;
      if (!self.isConnected || document.hidden || self._player || self.mode !== "live") return;
      if (!ok) { self._fallback = true; self._feed.stop(); self._feed.mode = null; self._feed.update(self.st(self._config.entity), { mode: "stream" }); return; }
      var p = document.createElement("ha-camera-stream");
      p.hass = self._hass;
      p.stateObj = self.st(self._config.entity);
      p.muted = true;
      p.controls = false;
      p.allowExoPlayer = false;
      p.fitMode = "cover";
      self._player = p;
      self.$("feed").insertBefore(p, self.$("feed").querySelector(".grade"));
      self.$("feed").classList.add("live");
      self._feed.stop();
      self._kind = null;
      self.$("mode").textContent = self.t("feed");
      self.setMeta(self.t("feed"));
      self._showKind();
    });
  }

  update() {
    var c = this._config, st = this.st(c.entity);
    if (this.mode === "live" && !this._fallback) this._live(st);
    else if (this._feed) this._feed.update(st, { mode: this.mode === "mjpeg" || this.mode === "live" ? "stream" : "snapshot", interval: c.interval });
    if (c.weather) {
      var w = this.st(c.weather);
      this.$("tmp").textContent = bad(w) ? "--" : num(w.attributes.temperature) + "°";
    }
  }
}

defineCard("ds-camera", DsCamera, { name: "DS · Camera", description: "Camera feed with scan overlay. Snapshot or live; tap for the full view." });
