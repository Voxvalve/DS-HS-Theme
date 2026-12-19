import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, pct, domain } from "../core/util.js";

// One DS-styled button for any entity. Tap toggles / runs, hold opens details.
class DsButton extends DsCard {
  static get defaults() { return { hide_frame: true }; }
  static getStubConfig(hass) {
    var e = Object.keys(hass.states).find(function (x) { return x.indexOf("light.") === 0; });
    return { entity: e || "" };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: {} } },
        { type: "grid", name: "", schema: [
          { name: "name", selector: { text: {} } },
          { name: "icon", selector: { icon: {} } },
        ] },
        { name: "tap_service", selector: { text: {} } },
        { name: "confirm", selector: { text: {} } },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ tap_service: "Run this action on tap instead (e.g. script.welcome)", confirm: "Ask before running (question text)" }),
    };
  }
  getGridOptions() { return { columns: 6, rows: 1, min_columns: 3, min_rows: 1 }; }
  getCardSize() { return 1; }
  defaultTitle() { return false; }

  static get styles() {
    return `
    .b { position: relative; width: 100%; height: 100%; min-height: 56px; border: 1px solid var(--line2); background: rgba(10,14,17,0.6); display: flex; align-items: center; gap: 10px; padding: 0 12px; text-align: left; }
    .b ha-icon { --mdc-icon-size: 24px; color: var(--mut); flex: none; }
    .b .n { font-family: var(--fc); font-size: 17px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .b .s { font-family: var(--fm); font-size: 10px; letter-spacing: 1.5px; color: var(--mut); margin-top: 4px; text-transform: uppercase; }
    .b.on { border-color: var(--gold); background: linear-gradient(160deg, rgba(240,164,58,0.32), rgba(240,164,58,0.10)); }
    .b.on ha-icon, .b.on .s { color: var(--gold); }
    .b.fired { border-color: var(--ice); background: rgba(159,211,222,0.2); }
    .b.dead { opacity: 0.4; } .b:active { transform: scale(0.98); }
    .ds.noframe.bare { padding: 0; }
    `;
  }
  render() {
    var c = this._config, dom = domain(c.entity);
    var icon = c.icon || ({ scene: "mdi:palette", script: "mdi:script-text-outline", switch: "mdi:toggle-switch-outline", lock: "mdi:lock", cover: "mdi:curtains" }[dom] || "mdi:lightbulb");
    return '<button class="b" id="b"><ha-icon icon="' + esc(icon) + '"></ha-icon><div style="min-width:0"><div class="n">' + esc(c.name || this.name(c.entity)) + '</div><div class="s" id="s"></div></div></button>';
  }
  wire() {
    var self = this, c = this._config, el = this.$("b"), dom = domain(c.entity);
    function run() {
      if (c.tap_service) self.svc(c.tap_service, c.tap_data);
      else if (dom === "scene" || dom === "script") self.call(dom, "turn_on", { entity_id: c.entity });
      else if (dom === "automation") self.call("automation", "trigger", { entity_id: c.entity });
      else self.call("homeassistant", "toggle", { entity_id: c.entity });
      if (c.tap_service || /^(scene|script|automation)$/.test(dom)) { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
    }
    this.press(el, {
      tap: function () { if (c.confirm) self.confirm({ title: c.confirm, yes: self.t("accept") }, run); else run(); },
      hold: function () { self.moreInfo(c.entity); },
    });
  }
  update() {
    var c = this._config, st = this.st(c.entity), dom = domain(c.entity), el = this.$("b");
    var on = st && st.state === "on" && !/^(scene|script|automation)$/.test(dom);
    el.className = "b" + (on ? " on" : "") + (bad(st) && dom !== "scene" ? " dead" : "");
    var s = "";
    if (bad(st)) s = this.t("no_signal");
    else if (dom === "light") s = on ? pct(st) + "%" : this.t("off");
    else if (!/^(scene|script|automation)$/.test(dom)) s = this._hass.formatEntityState ? this._hass.formatEntityState(st) : st.state;
    this.$("s").textContent = s;
  }
}

defineCard("ds-button", DsButton, { name: "DS · Button", description: "A single DS-styled button for any entity, scene or script (optional confirm)." });
