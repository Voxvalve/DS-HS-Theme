import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, clamp, pct, domain } from "../core/util.js";
import { actionSelector } from "../core/actions.js";

// Dimmer bars + a grid of buttons (lights, switches, scenes, scripts) + All off.
class DsLights extends DsCard {
  static get defaults() { return { dimmers: [], buttons: [], columns: 3, all_off: true }; }
  static getStubConfig(hass) {
    var ls = Object.keys(hass.states).filter(function (x) { return x.indexOf("light.") === 0; });
    return { dimmers: ls.slice(0, 1).map(function (e) { return { entity: e }; }), buttons: ls.slice(1, 4).map(function (e) { return { entity: e }; }) };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "dimmers", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
          entity: { label: "Light", required: true, selector: { entity: { domain: "light" } } },
          name: { label: "Name", selector: { text: {} } },
        } } } },
        { name: "buttons", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
          entity: { label: "Entity", required: true, selector: { entity: {} } },
          name: { label: "Name", selector: { text: {} } },
          icon: { label: "Icon", selector: { icon: {} } },
          tap_action: { label: "Tap action (default: toggle)", selector: actionSelector("toggle") },
          hold_action: { label: "Hold action (default: details)", selector: actionSelector("more-info") },
        } } } },
        { type: "grid", name: "", schema: [
          { name: "columns", selector: { number: { min: 1, max: 6, mode: "box" } } },
          { name: "all_off", selector: { boolean: {} } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ dimmers: "Dimmer bars (drag to dim)", buttons: "Buttons (tap toggles, hold for details)", columns: "Button columns", all_off: "Show All off" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  getCardSize() { return 5; }
  defaultTitle() { return this.t("lights"); }
  headerExtra() { return this._config.all_off ? '<button class="btn" id="alloff">' + esc(this.t("all_off")) + "</button>" : ""; }

  static get styles() {
    return `
    .dims { flex: none; display: flex; flex-direction: column; gap: 8px; }
    .dim { position: relative; height: 54px; border: 1px solid var(--line2); background: rgba(10,14,17,0.6); overflow: hidden; touch-action: pan-y; cursor: ew-resize; }
    .dim .fill { position: absolute; left: 0; top: 0; bottom: 0; width: 0; transition: width .4s cubic-bezier(.2,.8,.2,1); background: linear-gradient(90deg, rgba(240,164,58,0.10), rgba(240,164,58,0.32)); border-right: 2px solid var(--gold); }
    .dim.drag .fill { transition: none; }
    .dim.off .fill { border-right-color: transparent; }
    .dim .lab { position: absolute; left: 14px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; pointer-events: none; }
    .dim .n { font-family: var(--fc); font-size: 19px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; line-height: 1; }
    .dim .s { font-family: var(--fm); font-size: 10.5px; letter-spacing: 2px; color: var(--mut); margin-top: 4px; text-transform: uppercase; }
    .dim.on .s { color: var(--gold); }
    .dim .pw { position: absolute; right: 0; top: 0; bottom: 0; width: 56px; display: flex; align-items: center; justify-content: center; border-left: 1px solid var(--line2); background: rgba(10,14,17,0.75); color: var(--mut); }
    .dim .pw ha-icon { --mdc-icon-size: 24px; } .dim.on .pw { color: var(--gold); }
    .btns { flex: 1; min-height: 0; display: grid; grid-auto-rows: minmax(54px, 1fr); gap: 8px; }
    .dims + .btns { margin-top: 10px; }
    .b { position: relative; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 8px; border: 1px solid var(--line2); background: rgba(10,14,17,0.6); color: var(--mut); transition: background .2s, color .2s, border-color .2s; min-width: 0; }
    .b ha-icon { --mdc-icon-size: 22px; flex: none; }
    .b .n { font-family: var(--fc); font-size: 16px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: var(--txt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .b.on { border-color: var(--gold); background: linear-gradient(160deg, rgba(240,164,58,0.32), rgba(240,164,58,0.10)); color: var(--gold); }
    .b.fired { border-color: var(--ice); background: rgba(159,211,222,0.2); }
    .b.dead { opacity: 0.35; }
    .b:active { transform: scale(0.97); }
    `;
  }

  render() {
    var c = this._config, self = this;
    var dims = (c.dimmers || []).map(function (d, i) {
      return '<div class="dim off" id="d' + i + '"><div class="fill" id="df' + i + '"></div><div class="lab"><span class="n">' + esc(d.name || self.name(d.entity)) + '</span><span class="s" id="ds' + i + '">—</span></div><button class="pw" aria-label="Power"><ha-icon icon="mdi:power"></ha-icon></button></div>';
    }).join("");
    var self = this;
    var btns = (c.buttons || []).map(function (b, i) {
      var e = typeof b === "string" ? { entity: b } : b;
      var icon = e.icon || ({ scene: "mdi:palette", script: "mdi:script-text-outline", switch: "mdi:toggle-switch-outline", fan: "mdi:fan" }[domain(e.entity)] || "mdi:lightbulb");
      return '<button class="b" id="b' + i + '"><ha-icon icon="' + esc(icon) + '"></ha-icon><span class="n">' + esc(e.name || self.name(e.entity)) + "</span></button>";
    }).join("");
    if (!dims && !btns) return '<div class="empty">Add dimmers or buttons in the editor</div>';
    return (dims ? '<div class="dims">' + dims + "</div>" : "") + (btns ? '<div class="btns" style="grid-template-columns:repeat(' + clamp(+c.columns || 3, 1, 6) + ',minmax(0,1fr))">' + btns + "</div>" : "");
  }

  wire() {
    var self = this, c = this._config;
    (c.dimmers || []).forEach(function (d, i) {
      var el = self.$("d" + i), drag = null, pw = el.querySelector(".pw");
      pw.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      pw.addEventListener("click", function (e) { e.stopPropagation(); self.call("light", "toggle", { entity_id: d.entity }); });
      el.addEventListener("pointerdown", function (e) {
        if (bad(self.st(d.entity))) return;
        drag = { x0: e.clientX, y0: e.clientY, moved: false, p: null, id: e.pointerId };
      });
      el.addEventListener("pointermove", function (e) {
        if (!drag) return;
        if (!drag.moved) {
          if (Math.abs(e.clientY - drag.y0) > 12 && Math.abs(e.clientY - drag.y0) > Math.abs(e.clientX - drag.x0)) { drag = null; return; } // vertical = page scroll
          if (Math.abs(e.clientX - drag.x0) < 8) return;
          drag.moved = true;
          if (el.setPointerCapture) el.setPointerCapture(drag.id);
        }
        el.classList.add("drag", "on"); el.classList.remove("off");
        var r = el.getBoundingClientRect(), k = r.width / el.offsetWidth;
        var p = clamp(Math.round(((e.clientX - r.left) / (r.width - 56 * k)) * 100), 0, 100);
        drag.p = p;
        self.$("df" + i).style.width = "calc((100% - 56px) * " + p / 100 + ")";
        self.$("ds" + i).textContent = p ? p + "%" : self.t("off");
      });
      function end() {
        if (!drag) return;
        var dd = drag; drag = null;
        el.classList.remove("drag");
        if (dd.moved && dd.p !== null) {
          if (dd.p <= 0) self.call("light", "turn_off", { entity_id: d.entity });
          else self.call("light", "turn_on", { entity_id: d.entity, brightness_pct: dd.p });
        } else self.call("light", "toggle", { entity_id: d.entity });
        self.update();
      }
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", function () { drag = null; el.classList.remove("drag"); self.update(); });
    });
    (c.buttons || []).forEach(function (b, i) {
      var e = typeof b === "string" ? { entity: b } : b, el = self.$("b" + i), dom = domain(e.entity);
      self.press(el, {
        tap: function () {
          if (e.tap_action) {
            self.action(e.tap_action, { entity: e.entity, label: e.name });
            if (!/^(toggle|more-info)$/.test(e.tap_action.action)) { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
            return;
          }
          if (e.tap_service) self.svc(e.tap_service, e.tap_data);
          else if (dom === "scene") self.call("scene", "turn_on", { entity_id: e.entity });
          else if (dom === "script") self.call("script", "turn_on", { entity_id: e.entity });
          else if (dom === "automation") self.call("automation", "trigger", { entity_id: e.entity });
          else self.call("homeassistant", "toggle", { entity_id: e.entity });
          if (e.tap_service || /^(scene|script|automation)$/.test(dom)) { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
        },
        hold: function () { if (e.hold_action) self.action(e.hold_action, { entity: e.entity, label: e.name }); else self.moreInfo(e.entity); },
      });
    });
    var ao = this.$("alloff");
    if (ao) ao.addEventListener("click", function () {
      var ids = (c.dimmers || []).map(function (d) { return d.entity; });
      (c.buttons || []).forEach(function (b) { var id = typeof b === "string" ? b : b.entity; if (/^(light|switch)$/.test(domain(id))) ids.push(id); });
      if (ids.length) self.call("homeassistant", "turn_off", { entity_id: ids });
      self.toast(self.t("order_sent") + " · " + self.t("all_off"));
    });
  }

  update() {
    var c = this._config, self = this, on = 0, total = 0;
    (c.dimmers || []).forEach(function (d, i) {
      var st = self.st(d.entity), el = self.$("d" + i);
      total++;
      if (el.classList.contains("drag")) return;
      var p = pct(st);
      if (p) on++;
      el.className = "dim " + (p ? "on" : "off");
      self.$("df" + i).style.width = "calc((100% - 56px) * " + p / 100 + ")";
      self.$("ds" + i).textContent = bad(st) ? self.t("no_signal") : p ? p + "%" : self.t("off");
    });
    (c.buttons || []).forEach(function (b, i) {
      var id = typeof b === "string" ? b : b.entity, st = self.st(id), dom = domain(id), el = self.$("b" + i);
      var isOn = st && st.state === "on" && !/^(scene|script|automation)$/.test(dom);
      if (/^(light|switch|fan|input_boolean)$/.test(dom)) { total++; if (isOn) on++; }
      el.classList.toggle("on", !!isOn);
      el.classList.toggle("dead", bad(st) && !/^(scene)$/.test(dom));
    });
    this.setMeta(total ? this.t("lights_on", { n: on, t: total }) : "");
  }
}

defineCard("ds-lights", DsLights, { name: "DS · Lights", description: "Drag-to-dim bars and a grid of light / scene / script buttons, with All off." });
