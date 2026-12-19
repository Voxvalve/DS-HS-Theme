import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, pct, domain } from "../core/util.js";
import { BUTTONS_SELECTOR, KEYPAD_SELECTOR, entityIcon } from "../core/menu.js";
import { actionSelector } from "../core/actions.js";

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
        { name: "entity", selector: { entity: {} } },
        { type: "grid", name: "", schema: [
          { name: "name", selector: { text: {} } },
          { name: "icon", selector: { icon: {} } },
        ] },
        { name: "buttons", selector: BUTTONS_SELECTOR },
        { type: "expandable", title: "Menu options", icon: "mdi:dots-grid", schema: [
          { type: "grid", name: "", schema: [
            { name: "keypad", selector: KEYPAD_SELECTOR },
            { name: "columns", selector: { number: { min: 1, max: 3, mode: "box" } } },
          ] },
          { name: "label", selector: { text: {} } },
        ] },
        { type: "expandable", title: "Tap & hold", icon: "mdi:gesture-tap", schema: [
          { name: "tap_action", selector: actionSelector("toggle") },
          { name: "hold_action", selector: actionSelector("more-info") },
          { name: "confirm", selector: { text: {} } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ buttons: "Menu buttons (if set, tapping opens this menu)", keypad: "Menu keypad", columns: "Menu button columns", label: "Menu caption", tap_action: "Tap action (when there are no menu buttons)", hold_action: "Hold action", confirm: "Ask before the tap action (question text)" }),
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
    .b .mi { --mdc-icon-size: 20px; color: var(--ice); margin-left: auto; }
    `;
  }
  render() {
    var c = this._config, dom = domain(c.entity);
    var icon = c.icon || ({ scene: "mdi:palette", script: "mdi:script-text-outline", switch: "mdi:toggle-switch-outline", lock: "mdi:lock", cover: "mdi:curtains", light: "mdi:lightbulb" }[dom]) || entityIcon(this.st(c.entity)) ;
    if (!c.entity && !(c.buttons || []).length && !c.tap_action) icon = c.icon || "mdi:dots-grid";
    return '<button class="b" id="b"><ha-icon icon="' + esc(icon) + '"></ha-icon><div style="min-width:0;flex:1"><div class="n">' + esc(c.name || this.name(c.entity) || "Menu") + '</div><div class="s" id="s"></div></div>' + ((c.buttons || []).length ? '<ha-icon class="mi" icon="mdi:chevron-up"></ha-icon>' : "") + "</button>";
  }
  wire() {
    var self = this, c = this._config, el = this.$("b"), dom = domain(c.entity);
    function flash() { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
    function run() {
      if (c.tap_action) { self.action(c.tap_action, { entity: c.entity, label: c.name, confirmed: true }); if (c.tap_action.action !== "toggle" && c.tap_action.action !== "more-info") flash(); return; }
      if (c.tap_service) self.svc(c.tap_service, c.tap_data);
      else if (dom === "scene" || dom === "script") self.call(dom, "turn_on", { entity_id: c.entity });
      else if (dom === "automation") self.call("automation", "trigger", { entity_id: c.entity });
      else if (dom === "button" || dom === "input_button") self.call(dom, "press", { entity_id: c.entity });
      else if (c.entity) self.call("homeassistant", "toggle", { entity_id: c.entity });
      if (c.tap_service || /^(scene|script|automation|button|input_button)$/.test(dom)) flash();
    }
    this.press(el, {
      tap: function () {
        if ((c.buttons || []).length) { self.openMenu({ name: c.name, icon: c.icon, entity: c.entity, label: c.label, keypad: c.keypad, columns: c.columns, buttons: c.buttons }); return; }
        if (c.confirm) self.confirm({ title: c.confirm, yes: self.t("accept") }, run); else run();
      },
      hold: function () {
        if (c.hold_action) self.action(c.hold_action, { entity: c.entity, label: c.name });
        else self.moreInfo(c.entity);
      },
    });
  }
  update() {
    var c = this._config, st = this.st(c.entity), dom = domain(c.entity), el = this.$("b");
    var on = st && /^(on|open|unlocked|playing)$/.test(st.state) && !/^(scene|script|automation)$/.test(dom);
    el.className = "b" + (on ? " on" : "") + (c.entity && bad(st) && dom !== "scene" ? " dead" : "");
    if (!c.entity) { this.$("s").textContent = (c.buttons || []).length ? this.t("menu_label") : ""; return; }
    var s = "";
    if (bad(st)) s = this.t("no_signal");
    else if (dom === "light") s = on ? pct(st) + "%" : this.t("off");
    else if (!/^(scene|script|automation)$/.test(dom)) s = this._hass.formatEntityState ? this._hass.formatEntityState(st) : st.state;
    this.$("s").textContent = s;
  }
}

defineCard("ds-button", DsButton, { name: "DS · Button", description: "A single DS-styled button for any entity, scene or script (optional confirm)." });
