import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, pad, bad, num, pct, domain, clamp, tgt, tgtShift, tgtHtml, tgtText, tgtData } from "../core/util.js";
import { actionSelector } from "../core/actions.js";
import { makeListEditor } from "../core/editor.js";

// Rooms ("knots") along a strand: temperature/humidity, heating with inline target,
// control buttons and curtain presets. Made for phones; two columns on wide screens.
class DsKnots extends DsCard {
  static get defaults() { return { rooms: [], hide_frame: true }; }
  static getStubConfig() { return { rooms: [{ name: "Kitchen", controls: [] }] }; }
  static getConfigElement() { return document.createElement("ds-knots-editor"); }
  static getConfigForm() {
    return {
      schema: [
        { name: "rooms", selector: { object: { multiple: true, label_field: "name", fields: {
          name: { label: "Room name", required: true, selector: { text: {} } },
          image: { label: "Background image URL (optional)", selector: { text: {} } },
          temperature: { label: "Temperature sensor", selector: { entity: { domain: "sensor" } } },
          humidity: { label: "Humidity sensor", selector: { entity: { domain: "sensor" } } },
          climate: { label: "Thermostat", selector: { entity: { domain: "climate" } } },
          controls: { label: "Buttons", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
            entity: { label: "Entity", required: true, selector: { entity: {} } },
            name: { label: "Name", selector: { text: {} } },
            icon: { label: "Icon", selector: { icon: {} } },
            tap_action: { label: "Tap action (default: toggle)", selector: actionSelector("toggle") },
            hold_action: { label: "Hold action (default: details)", selector: actionSelector("more-info") },
          } } } },
          presets: { label: "Curtain presets (scenes/scripts)", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
            entity: { label: "Scene or script", required: true, selector: { entity: { domain: ["scene", "script"] } } },
            name: { label: "Label", selector: { text: {} } },
          } } } },
        } } } },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ rooms: "Rooms" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 4 }; }
  getCardSize() { return 10; }
  defaultTitle() { return this.t("knots"); }

  static get styles() {
    return `
    .rooms { position: relative; display: grid; grid-template-columns: 1fr; gap: 12px; padding-left: 22px; }
    .strand { position: absolute; left: 6px; top: 10px; bottom: 10px; width: 1px; background: repeating-linear-gradient(180deg, var(--line2) 0 4px, transparent 4px 8px); }
    .rooms.wide { grid-template-columns: 1fr 1fr; padding-left: 0; } .rooms.wide .strand, .rooms.wide .node { display: none; }
    .room { position: relative; border: 1px solid var(--line); background: var(--panel); }
    .bgimg { position: absolute; inset: 0; background-size: cover; background-position: center; opacity: 0.3; filter: grayscale(0.6) contrast(1.1); pointer-events: none; }
    .bgfade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,14,17,0.92) 0%, rgba(10,14,17,0.55) 100%); pointer-events: none; }
    .node { position: absolute; left: -22px; top: 22px; width: 13px; height: 13px; border-radius: 50%; border: 1.5px solid var(--ice); background: var(--bg); }
    .node::after { content: ""; position: absolute; left: 13px; top: 5px; width: 9px; height: 1px; background: var(--line2); }
    .room.lit .node { border-color: var(--gold); background: var(--gold); box-shadow: 0 0 10px rgba(240,164,58,0.7); }
    .in { position: relative; padding: 12px; }
    .rh { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .code { font-family: var(--fm); font-size: 10px; letter-spacing: 2px; color: var(--mut); text-transform: uppercase; }
    .rn { font-family: var(--fc); font-size: 24px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; line-height: 1; margin-top: 3px; }
    .rmeta { display: flex; align-items: center; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
    .act { display: inline-flex; align-items: center; gap: 5px; height: 30px; font-family: var(--fm); font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--mut); border: 1px solid var(--line); padding: 0 8px; }
    .act ha-icon { --mdc-icon-size: 12px; } .act.heating { color: var(--gold); border-color: rgba(240,164,58,0.5); }
    .tctl { display: inline-flex; align-items: stretch; height: 30px; border: 1px solid var(--line2); background: rgba(10,14,17,0.55); }
    .tctl button { width: 34px; display: flex; align-items: center; justify-content: center; color: var(--ice); }
    .tctl button ha-icon { --mdc-icon-size: 18px; } .tctl button:active { background: var(--ice); color: var(--bg); }
    .tv { min-width: 50px; display: flex; align-items: center; justify-content: center; border-left: 1px solid var(--line); border-right: 1px solid var(--line); font-family: var(--fc); font-size: 17px; font-weight: 500; color: var(--gold); }
    .tv small { font-size: 11px; color: var(--mut); } .tv.pending { animation: blink .8s infinite; } .tv.off { color: var(--mut); font-size: 12px; letter-spacing: 1.5px; }
    .tv.rng { font-size: 14px; padding: 0 6px; }
    .rv { text-align: right; flex: none; }
    .rv .t { font-family: var(--fc); font-size: 30px; font-weight: 500; line-height: 1; } .rv .t small { font-size: 15px; color: var(--mut); }
    .rv .h { font-family: var(--fm); font-size: 11px; color: var(--ice); margin-top: 3px; display: inline-flex; align-items: center; gap: 3px; } .rv .h ha-icon { --mdc-icon-size: 12px; }
    .ctl { display: grid; gap: 8px; margin-top: 12px; }
    .cb { position: relative; height: 60px; border: 1px solid var(--line2); background: rgba(10,14,17,0.55); display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; padding: 8px 9px; text-align: left; min-width: 0; }
    .cb ha-icon { --mdc-icon-size: 22px; opacity: 0.85; }
    .cb .n { font-family: var(--fc); font-size: 14px; font-weight: 500; letter-spacing: 1.5px; text-transform: uppercase; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .cb .b { position: absolute; right: 8px; top: 8px; font-family: var(--fm); font-size: 10px; color: var(--mut); }
    .cb.on { border-color: var(--gold); background: linear-gradient(160deg, rgba(240,164,58,0.32), rgba(240,164,58,0.10)); }
    .cb.on ha-icon, .cb.on .b { color: var(--gold); opacity: 1; }
    .cb.fired { border-color: var(--ice); background: rgba(159,211,222,0.22); } .cb.dead { opacity: 0.4; } .cb:active { transform: scale(0.97); }
    .pre { margin-top: 10px; } .pre .lbl { display: block; margin-bottom: 5px; }
    .pre .row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .pb { height: 42px; border: 1px solid var(--line2); background: rgba(10,14,17,0.55); display: flex; align-items: center; justify-content: center; gap: 4px; font-family: var(--fc); font-size: 17px; font-weight: 600; color: var(--ice); }
    .pb small { font-size: 11px; color: var(--mut); } .pb:active, .pb.fired { background: var(--ice); color: var(--bg); }
    `;
  }

  render() {
    var c = this._config, self = this;
    if (!(c.rooms || []).length) return '<div class="empty">Add rooms in the editor</div>';
    return '<div class="rooms" id="rooms"><span class="strand"></span>' + (c.rooms || []).map(function (r, i) {
      var ctl = (r.controls || []).map(function (x, j) {
        var icon = x.icon || ({ scene: "mdi:palette", script: "mdi:script-text-outline" }[domain(x.entity)] || "mdi:lightbulb");
        return '<button class="cb" id="c' + i + "-" + j + '"><ha-icon icon="' + esc(icon) + '"></ha-icon><span class="b" id="cb' + i + "-" + j + '"></span><span class="n">' + esc(x.name || self.name(x.entity)) + "</span></button>";
      }).join("");
      var pre = (r.presets || []).map(function (p, j) {
        var nm = String(p.name || "");
        return '<button class="pb" data-r="' + i + '" data-p="' + j + '">' + esc(nm.replace("%", "")) + (nm.indexOf("%") >= 0 ? "<small>%</small>" : "") + "</button>";
      }).join("");
      return (
        '<div class="room" id="r' + i + '">' + (r.image ? '<div class="bgimg" style="background-image:url(\'' + esc(r.image) + '\')"></div><div class="bgfade"></div>' : "") +
        '<span class="node"></span><div class="in"><div class="rh"><div><div class="code">' + esc(self.t("knot")) + " " + pad(i + 1) + '</div><div class="rn">' + esc(r.name) + "</div>" +
        (r.climate ? '<div class="rmeta"><button class="act" id="ra' + i + '"><ha-icon icon="mdi:radiator"></ha-icon><span>—</span></button><span class="tctl"><button data-t="' + i + '" data-d="-1"><ha-icon icon="mdi:minus"></ha-icon></button><span class="tv" id="tv' + i + '">--</span><button data-t="' + i + '" data-d="1"><ha-icon icon="mdi:plus"></ha-icon></button></span></div>' : "") +
        '</div><div class="rv"><div class="t" id="rt' + i + '">--</div>' + (r.humidity ? '<div class="h"><ha-icon icon="mdi:water-percent"></ha-icon><span id="rhu' + i + '">--</span></div>' : "") + "</div></div>" +
        (ctl ? '<div class="ctl" style="grid-template-columns:repeat(' + clamp(r.controls.length, 1, 3) + ',minmax(0,1fr))">' + ctl + "</div>" : "") +
        (pre ? '<div class="pre"><span class="lbl">' + esc(self.t("presets")) + '</span><div class="row">' + pre + "</div></div>" : "") +
        "</div></div>"
      );
    }).join("") + "</div>";
  }

  wire() {
    var self = this, c = this._config;
    this._pend = {};
    if (window.ResizeObserver && this.$("rooms")) {
      this._ro = new ResizeObserver(function () { var w = self.getBoundingClientRect().width; self.$("rooms").classList.toggle("wide", w >= 760); });
      this._ro.observe(this);
    }
    (c.rooms || []).forEach(function (r, i) {
      (r.controls || []).forEach(function (x, j) {
        var el = self.$("c" + i + "-" + j), dom = domain(x.entity);
        self.press(el, {
          tap: function () {
            if (x.tap_action) {
              self.action(x.tap_action, { entity: x.entity, label: x.name });
              if (!/^(toggle|more-info)$/.test(x.tap_action.action)) { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
              return;
            }
            if (x.tap_service) self.svc(x.tap_service, x.tap_data);
            else if (dom === "scene" || dom === "script") self.call(dom, "turn_on", { entity_id: x.entity });
            else self.call("homeassistant", "toggle", { entity_id: x.entity });
            if (x.tap_service || dom === "scene" || dom === "script") { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
          },
          hold: function () { if (x.hold_action) self.action(x.hold_action, { entity: x.entity, label: x.name }); else self.moreInfo(x.entity); },
        });
      });
      if (r.climate) self.$("ra" + i).addEventListener("click", function () { self.moreInfo(r.climate); });
    });
    this.$$("[data-t]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-t"), r = c.rooms[i], st = self.st(r.climate);
        if (bad(st)) return;
        var cur = self._pend[i] || tgt(st);
        if (!cur || st.state === "off") { self.toast(self.t("off")); return; }
        var v = tgtShift(st, cur, +b.getAttribute("data-d"));
        self._pend[i] = v;
        var tv = self.$("tv" + i);
        tv.innerHTML = tgtHtml(v);
        tv.className = "tv pending" + (v.length > 1 ? " rng" : "");
        clearTimeout(self["_tt" + i]);
        self["_tt" + i] = setTimeout(function () {
          self.call("climate", "set_temperature", tgtData(r.climate, v));
          self.toast(self.t("order_sent") + " · " + r.name + " " + tgtText(v));
          setTimeout(function () { delete self._pend[i]; tv.classList.remove("pending"); self.update(); }, 1500);
        }, 900);
      });
    });
    this.$$(".pb").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = c.rooms[+b.getAttribute("data-r")].presets[+b.getAttribute("data-p")], id = p.entity || p.automation;
        if (domain(id) === "automation") self.call("automation", "trigger", { entity_id: id, skip_condition: true });
        else self.call(domain(id), "turn_on", { entity_id: id });
        b.classList.add("fired");
        setTimeout(function () { b.classList.remove("fired"); }, 700);
        self.toast(self.t("order_sent") + " · " + self.t("curtains") + " " + (p.name || ""));
      });
    });
  }

  update() {
    var c = this._config, self = this, lit = 0, heat = 0;
    (c.rooms || []).forEach(function (r, i) {
      var t = self.st(r.temperature), h = self.st(r.humidity);
      self.$("rt" + i).innerHTML = bad(t) ? "--" : num(t.state) + "<small>°</small>";
      if (r.humidity) self.$("rhu" + i).textContent = bad(h) ? "--" : Math.round(+h.state) + "%";
      if (r.climate) {
        var cl = self.st(r.climate), act = bad(cl) ? self.t("no_signal") : cl.attributes.hvac_action || cl.state, ae = self.$("ra" + i);
        ae.className = "act" + (act === "heating" ? " heating" : "");
        ae.lastChild.textContent = String(act).replace("_", " ");
        if (act === "heating") heat++;
        var tv = self.$("tv" + i);
        if (self._pend[i] == null) {
          var tg = bad(cl) ? null : tgt(cl), off = !bad(cl) && cl.state === "off";
          tv.className = "tv" + (!tg || off ? " off" : tg.length > 1 ? " rng" : "");
          tv.innerHTML = bad(cl) ? "--" : off ? self.t("off") : tg ? tgtHtml(tg) : "--";
        }
      }
      var any = false;
      (r.controls || []).forEach(function (x, j) {
        var st = self.st(x.entity), dom = domain(x.entity), on = st && st.state === "on" && dom !== "scene";
        if (on) any = true;
        var el = self.$("c" + i + "-" + j);
        el.classList.toggle("on", !!on);
        el.classList.toggle("dead", bad(st) && dom !== "scene");
        self.$("cb" + i + "-" + j).textContent = on && st.attributes.brightness ? pct(st) + "%" : "";
      });
      self.$("r" + i).classList.toggle("lit", any);
      if (any) lit++;
    });
    this.setMeta(this.t("lit", { n: lit, t: (c.rooms || []).length }) + (heat ? " · " + this.t("heating_n", { n: heat }) : ""));
  }
}

(function () {
  var form = DsKnots.getConfigForm();
  makeListEditor("ds-knots-editor", {
    listKey: "rooms", listLabel: "Rooms", itemNoun: "room",
    itemFields: form.schema[0].selector.object.fields,
    itemTitle: function (r, i) { return (i + 1) + " · " + (r.name || "New room"); },
    newItem: function () { return { name: "New room", controls: [] }; },
    topSchema: form.schema.slice(1),
    computeLabel: form.computeLabel,
  });
})();

defineCard("ds-knots", DsKnots, { name: "DS · Knots (rooms)", description: "Rooms along a strand with temperature, heating target, buttons and curtain presets. Great on phones." });
