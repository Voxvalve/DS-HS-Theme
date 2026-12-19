import { BASE_CSS, TOPO } from "../core/styles.js";
import { labeler } from "../core/base.js";

// Full-screen layout for wall tablets (mode: fit) or a scrolling phone page (mode: scroll).
//   header:  one card shown across the top (usually ds-header)
//   columns: [{ width: 1.3, cards: [ {type: ..., grow: 1}, ... ] }, ...]
// In "fit" mode the design canvas (default 1280×800) is scaled to fill the screen exactly.
class DsPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cards = [];
  }
  static getStubConfig() {
    return {
      mode: "fit",
      header: { type: "custom:ds-header", title: "Safehouse", subtitle: "Knot 01" },
      columns: [{ width: 1, cards: [] }, { width: 1, cards: [] }],
    };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "mode", selector: { select: { mode: "dropdown", options: [
          { value: "fit", label: "Fit screen (wall tablet)" }, { value: "scroll", label: "Scroll (phone / desktop)" },
        ] } } },
        { type: "grid", name: "", schema: [
          { name: "design_width", selector: { number: { min: 600, max: 3840, mode: "box", unit_of_measurement: "px" } } },
          { name: "design_height", selector: { number: { min: 400, max: 2160, mode: "box", unit_of_measurement: "px" } } },
          { name: "gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } },
          { name: "offset", selector: { number: { min: 0, max: 200, mode: "box", unit_of_measurement: "px" } } },
        ] },
        { name: "header", selector: { object: {} } },
        { name: "columns", selector: { object: {} } },
      ],
      computeLabel: labeler({
        mode: "Layout mode", design_width: "Design width", design_height: "Design height", gap: "Gap",
        offset: "Space to leave at the bottom", header: "Header card (YAML)", columns: "Columns (YAML: width + cards)",
      }),
    };
  }
  setConfig(config) {
    if (!config || !Array.isArray(config.columns)) throw new Error("ds-panel needs `columns:` (a list of {width, cards})");
    this._config = Object.assign({ mode: "fit", design_width: 1280, design_height: 800, gap: 14 }, config);
    this._built = false;
    if (this._hass) this._build();
  }
  set hass(h) {
    this._hass = h;
    if (!this._config) return;
    if (!this._built) this._build();
    this._cards.forEach(function (c) { c.hass = h; });
  }
  getCardSize() { return 20; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }

  connectedCallback() {
    var self = this;
    this._onResize = function () { self._fit(); };
    window.addEventListener("resize", this._onResize);
    setTimeout(this._onResize, 50);
    setTimeout(this._onResize, 600);
  }
  disconnectedCallback() { window.removeEventListener("resize", this._onResize); }

  async _build() {
    this._built = true;
    var c = this._config, self = this, fit = c.mode !== "scroll";
    var helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
    function make(conf) {
      var el;
      if (helpers) el = helpers.createCardElement(conf);
      else { el = document.createElement(conf.type.replace("custom:", "")); el.setConfig(conf); }
      if (String(conf.type || "").indexOf("custom:ds-") === 0) el.setAttribute("fill", "");
      if (self._hass) el.hass = self._hass;
      self._cards.push(el);
      return el;
    }
    this._cards = [];
    this.shadowRoot.innerHTML =
      "<style>" + BASE_CSS + `
      :host { display: block; position: relative; width: 100%; ${fit ? "height: 100vh; overflow: hidden;" : ""} }
      .canvas { ${fit ? "position: absolute; left: 0; top: 0; transform-origin: 0 0;" : "min-height: 100%;"}
        background: url("${TOPO}") 0 0 / 520px 320px repeat, radial-gradient(ellipse at 60% -20%, #18282f 0%, var(--bg) 62%);
        padding: 16px 18px 18px; display: flex; flex-direction: column; gap: ${+c.gap}px; color: var(--txt); font-family: var(--fs); }
      .hdr { flex: none; }
      .cols { flex: 1; min-height: 0; display: flex; gap: ${+c.gap}px; }
      .col { display: flex; flex-direction: column; gap: ${+c.gap}px; min-width: 0; min-height: 0; }
      .slot { min-height: 0; display: flex; flex-direction: column; }
      .slot > * { flex: 1; min-height: 0; }
      ${fit ? "" : "@media (max-width: 760px) { .cols { flex-direction: column; } .col { flex: none !important; } .slot { flex: none !important; } }"}
      </style><div class="canvas" id="canvas"><div class="hdr" id="hdr"></div><div class="cols" id="cols"></div></div>`;
    var canvas = this.shadowRoot.getElementById("canvas");
    if (c.header) this.shadowRoot.getElementById("hdr").appendChild(make(c.header));
    var cols = this.shadowRoot.getElementById("cols");
    c.columns.forEach(function (col) {
      var ce = document.createElement("div");
      ce.className = "col";
      ce.style.flex = (+col.width || 1) + " 1 0";
      (col.cards || []).forEach(function (cc) {
        var slot = document.createElement("div");
        slot.className = "slot";
        var g = cc.grow != null ? +cc.grow : 1;
        slot.style.flex = g ? g + " 1 0" : "none";
        slot.appendChild(make(cc));
        ce.appendChild(slot);
      });
      cols.appendChild(ce);
    });
    this._canvas = canvas;
    this._fit();
  }

  _fit() {
    if (!this._canvas || this._config.mode === "scroll") return;
    var c = this._config, rect = this.getBoundingClientRect();
    var h = c.height || window.innerHeight - Math.max(0, rect.top) - (+c.offset || 0) - 1;
    h = Math.max(300, h);
    this.style.height = h + "px";
    var w = rect.width || window.innerWidth;
    var s = Math.min(w / (+c.design_width || 1280), h / (+c.design_height || 800));
    this._canvas.style.width = w / s + "px";
    this._canvas.style.height = h / s + "px";
    this._canvas.style.transform = "scale(" + s + ")";
  }
}

if (!customElements.get("ds-panel")) {
  customElements.define("ds-panel", DsPanel);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "ds-panel", name: "DS · Panel (full-screen layout)", description: "Lays out DS elements to fill a wall tablet exactly, or as a scrolling phone page.", documentationURL: "https://github.com/Voxvalve/DS-HS-Theme#ds-panel" });
}
