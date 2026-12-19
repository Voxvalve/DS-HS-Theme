import { BASE_CSS, OVERLAYS } from "./styles.js";
import { lingoText } from "./lingo.js";
import { esc } from "./util.js";
import { menuSheet, wireMenu } from "./menu.js";
import { runAction } from "./actions.js";

// Base for every DS element.
// Subclasses implement: static defaults, static styles, render(), wire(), update()
// and optionally start()/stop(), title()/meta, sheet(kind) + wireSheet(kind, box).
export class DsCard extends HTMLElement {
  static get defaults() { return {}; }
  static get styles() { return ""; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._built = false;
    this._started = false;
    this._timers = [];
  }

  // ───── Lovelace lifecycle ─────
  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = Object.assign({}, this.constructor.defaults, config);
    if (this.validate) this.validate(this._config);
    this._built = false;
    if (this._hass) { this._build(); this._tick(); }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (!this._built) this._build();
    this._tick();
  }
  get hass() { return this._hass; }

  connectedCallback() {
    if (this._hass && this._config) {
      if (!this._built) this._build();
      this._tick();
    }
  }

  disconnectedCallback() {
    this._timers.forEach(clearInterval);
    this._timers = [];
    this._started = false;
    if (this.stop) this.stop();
  }

  _tick() {
    if (!this._started && this.isConnected) {
      this._started = true;
      if (this.start) this.start();
    }
    if (this.update) this.update();
    if (this._sheetKind) this._renderSheet(false);
  }

  getCardSize() { return 4; }

  // ───── helpers ─────
  every(fn, ms) { var t = setInterval(fn, ms); this._timers.push(t); return t; }
  $(id) { return this.shadowRoot.getElementById(id); }
  $$(sel) { return Array.prototype.slice.call(this.shadowRoot.querySelectorAll(sel)); }
  st(id) { return id && this._hass ? this._hass.states[id] : undefined; }
  get lang() {
    if (this._config && this._config.lingo) return this._config.lingo;
    try {
      var v = getComputedStyle(this).getPropertyValue("--ds-lingo").trim();
      if (v) return v;
    } catch (e) {}
    return "ds";
  }
  t(key, vars) { return lingoText(this.lang, key, vars); }
  name(id, fallback) {
    if (fallback) return fallback;
    var s = this.st(id);
    return (s && s.attributes.friendly_name) || id || "";
  }

  call(domain, service, data) {
    var self = this;
    try {
      var p = this._hass.callService(domain, service, data);
      if (p && p.catch) p.catch(function (e) { self.toast(self.t("failed") + " · " + ((e && e.message) || "error")); });
    } catch (e) {
      this.toast(this.t("failed") + " · " + (e.message || e));
    }
  }
  svc(path, data) { var p = String(path).split("."); this.call(p[0], p[1], data || {}); }

  moreInfo(id) {
    if (!id) return;
    var ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId: id };
    this._eventTarget().dispatchEvent(ev);
  }
  // Element that Home Assistant events are dispatched from (overridden by the global menu host).
  _eventTarget() { return this; }

  // Run a standard HA action config (see core/actions.js).
  action(cfg, ctx) { return runAction(this, cfg, ctx); }

  // Open a custom menu sheet (see core/menu.js).
  openMenu(menu) {
    this._menu = menu;
    this._code = "";
    this.openSheet("__menu");
  }

  toast(msg) {
    var el = this.$("ds-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("up", !!this._sheetKind);
    el.classList.add("show");
    clearTimeout(this._toastT);
    this._toastT = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  // Taps that arrive right after a dialog opens are the phone's delayed "ghost click"
  // from the tap that opened it — ignore them so nothing is confirmed by accident.
  fresh() { return Date.now() - (this._modalAt || 0) < 450; }

  confirm(opts, fn) {
    this.$("ds-m-l").textContent = this.t("confirm");
    this.$("ds-m-q").textContent = opts.title || "";
    this.$("ds-m-d").textContent = opts.text || "";
    this.$("ds-m-yes").textContent = opts.yes || this.t("accept");
    this.$("ds-m-no").textContent = this.t("decline");
    this._confirmFn = fn;
    this._modalAt = Date.now();
    this.$("ds-modal").classList.add("show");
  }

  // Tap / hold on an element, cancelled when the finger scrolls.
  press(el, o) {
    if (!el) return;
    var timer = null, held = false, down = false, x0 = 0, y0 = 0;
    el.addEventListener("pointerdown", function (e) {
      down = true; held = false; x0 = e.clientX; y0 = e.clientY;
      if (o.hold) timer = setTimeout(function () {
        held = true;
        if (navigator.vibrate) navigator.vibrate(25);
        o.hold();
      }, o.holdMs || 550);
    });
    el.addEventListener("pointermove", function (e) {
      if (down && (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10)) { down = false; clearTimeout(timer); }
    });
    el.addEventListener("pointerup", function () {
      if (!down) return;
      down = false; clearTimeout(timer);
      if (!held && o.tap) o.tap();
    });
    ["pointerleave", "pointercancel"].forEach(function (ev) {
      el.addEventListener(ev, function () { down = false; clearTimeout(timer); });
    });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  // ───── bottom sheets ─────
  openSheet(kind) {
    this._sheetKind = kind;
    this._sheetKey = null;
    this._modalAt = Date.now();
    this._renderSheet(true);
    this.$("ds-sheet").classList.add("show");
  }
  closeSheet() {
    this._sheetKind = null;
    this._code = "";
    this.$("ds-sheet").classList.remove("show");
  }
  _renderSheet(force) {
    var isMenu = this._sheetKind === "__menu";
    if (!isMenu && !this.sheet) return;
    var res = isMenu ? menuSheet(this, this._menu) : this.sheet(this._sheetKind);
    if (!res) return;
    if (!force && res.key === this._sheetKey) return;
    this._sheetKey = res.key;
    var box = this.$("ds-sbox");
    box.innerHTML = '<div class="grab"></div>' + res.html;
    var self = this;
    Array.prototype.forEach.call(box.querySelectorAll("[data-sheet-close]"), function (b) {
      b.addEventListener("click", function () { if (!self.fresh()) self.closeSheet(); });
    });
    if (isMenu) wireMenu(this, this._menu, box);
    else if (this.wireSheet) this.wireSheet(this._sheetKind, box);
  }

  // Hold-to-confirm button inside a sheet
  holdButton(b, fn, ms) {
    var self = this, t = null;
    function cancel() { clearTimeout(t); t = null; b.classList.remove("holding"); }
    b.addEventListener("pointerdown", function () {
      b.classList.add("holding");
      t = setTimeout(function () {
        t = null;
        b.classList.remove("holding");
        if (navigator.vibrate) navigator.vibrate(40);
        fn();
      }, ms || 900);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
      b.addEventListener(ev, function () { if (t) { cancel(); self.toast(self.t("hold_confirm")); } });
    });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  // ───── rendering ─────
  header() {
    var c = this._config;
    var title = c.title != null ? c.title : this.defaultTitle ? this.defaultTitle() : "";
    if (c.show_header === false || title === false || title === "") return "";
    return (
      '<div class="ph">' +
      (c.index ? '<span class="idx">' + esc(c.index) + "</span>" : "") +
      '<span class="n">' + esc(title) + '</span><span class="ln"></span><span class="meta" id="ds-meta"></span>' +
      (this.headerExtra ? this.headerExtra() : "") +
      "</div>"
    );
  }
  setMeta(text, cls) {
    var m = this.$("ds-meta");
    if (!m) return;
    m.textContent = text || "";
    m.className = "meta" + (cls ? " " + cls : "");
  }

  _build() {
    var c = this._config;
    this.shadowRoot.innerHTML =
      "<style>" + BASE_CSS + this.constructor.styles + "</style>" +
      '<div class="ds' + (c.frame === false || c.hide_frame ? " noframe" : "") + (c.fill || this.hasAttribute("fill") ? " fill" : "") + " " + (this.rootClass || "") + '" id="ds-root">' +
      this.header() + this.render() +
      "</div>" + OVERLAYS;
    this._built = true;
    var self = this;
    // No DS theme on this view (e.g. the card editor preview or a stock-themed dashboard):
    // give frameless cards their own backdrop so light text stays readable.
    requestAnimationFrame(function () {
      var r = self.$("ds-root");
      if (r) r.classList.toggle("bare", !getComputedStyle(self).getPropertyValue("--ds-bg").trim());
    });
    this.$("ds-m-no").addEventListener("click", function () { if (!self.fresh()) self.$("ds-modal").classList.remove("show"); });
    this.$("ds-modal").addEventListener("click", function (e) {
      if (e.target.id === "ds-modal" && !self.fresh()) self.$("ds-modal").classList.remove("show");
    });
    this.$("ds-m-yes").addEventListener("click", function () {
      if (self.fresh()) return;
      self.$("ds-modal").classList.remove("show");
      var fn = self._confirmFn;
      self._confirmFn = null;
      if (fn) fn();
    });
    this.$("ds-sheet").addEventListener("click", function (e) {
      if (e.target.id === "ds-sheet" && !self.fresh()) self.closeSheet();
    });
    if (this.wire) this.wire();
  }
}

// Register a card + its picker entry
export function defineCard(tag, cls, meta) {
  if (customElements.get(tag)) return;
  customElements.define(tag, cls);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: tag,
    name: meta.name,
    description: meta.description,
    preview: true,
    documentationURL: "https://github.com/Voxvalve/DS-HS-Theme#" + tag,
  });
}

// Shared editor helpers (ha-form schemas)
export const LINGO_FIELD = {
  name: "lingo",
  selector: { select: { mode: "dropdown", options: [
    { value: "ds", label: "Death Stranding" },
    { value: "plain", label: "Plain" },
  ] } },
};
export const LOOK_FIELDS = {
  type: "expandable",
  title: "Look",
  icon: "mdi:palette-outline",
  schema: [
    { name: "title", selector: { text: {} } },
    { name: "index", selector: { text: {} } },
    { name: "hide_frame", selector: { boolean: {} } },
    LINGO_FIELD,
  ],
};
export const LABELS = {
  title: "Title (leave empty for default)",
  index: "Panel number (e.g. 01)",
  hide_frame: "Hide panel frame",
  fill: "Stretch to fill a fixed-size slot",
  lingo: "Wording (leave empty to follow the theme)",
};
export function labeler(extra) {
  return function (s) {
    if (!s || !s.name) return (s && s.title) || "";
    return (extra && extra[s.name]) || LABELS[s.name] || String(s.name).replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); });
  };
}
