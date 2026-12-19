import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, clamp, domain, pad } from "../core/util.js";

// To-scale wall: windows are half the height of doors. Drag a curtain to set it,
// ▲ ■ ▼ under each, and optional preset buttons.
class DsCurtains extends DsCard {
  static get defaults() { return { curtains: [], presets: [], show_controls: true, invert: false }; }
  static getStubConfig(hass) {
    var cs = Object.keys(hass.states).filter(function (x) { return x.indexOf("cover.") === 0; }).slice(0, 2);
    return { curtains: cs.map(function (e, i) { return { entity: e, type: i === 1 ? "door" : "window" }; }) };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "curtains", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
          entity: { label: "Curtain / blind", required: true, selector: { entity: { domain: "cover" } } },
          name: { label: "Name", selector: { text: {} } },
          type: { label: "Opening", selector: { select: { mode: "dropdown", options: [{ value: "window", label: "Window (half height)" }, { value: "door", label: "Door (full height)" }] } } },
        } } } },
        { name: "presets", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
          entity: { label: "Automation / script / scene", required: true, selector: { entity: { domain: ["automation", "script", "scene"] } } },
          name: { label: "Label (e.g. 25%)", selector: { text: {} } },
        } } } },
        { type: "grid", name: "", schema: [
          { name: "show_controls", selector: { boolean: {} } },
          { name: "invert", selector: { boolean: {} } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ curtains: "Curtains (left to right)", presets: "Preset buttons", show_controls: "Show ▲ ■ ▼ buttons", invert: "Positions are reversed (0 = open)" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  getCardSize() { return 7; }
  defaultTitle() { return this.t("curtains"); }

  static get styles() {
    return `
    .wall { flex: 1; min-height: 300px; position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); column-gap: 22px; grid-template-rows: auto minmax(0, 1fr) auto; padding: 0 6px; }
    .plate { grid-row: 1; padding: 0 2px 10px; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 6px 6px; min-width: 0; }
    .plate > div:first-child { flex: 1 1 96px; min-width: 0; }
    .pn { font-family: var(--fc); font-size: 22px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ps { font-family: var(--fm); font-size: 10px; letter-spacing: 2px; color: var(--mut); margin-top: 6px; white-space: nowrap; text-transform: uppercase; }
    .ps.mv { color: var(--gold); }
    .pp { font-family: var(--fc); font-size: 38px; font-weight: 500; line-height: 0.85; color: var(--ice); font-variant-numeric: tabular-nums; flex: none; }
    .pp small { font-size: 16px; color: var(--mut); }
    .bay { grid-row: 2; position: relative; display: flex; flex-direction: column; min-height: 0; margin-bottom: 14px; }
    .bay::after { content: ""; position: absolute; left: -12px; right: -12px; bottom: -8px; height: 1px; background: repeating-linear-gradient(90deg, var(--line2) 0 3px, transparent 3px 7px); }
    .fr { position: relative; width: 100%; border: 1px solid var(--ice2); padding: 5px; background: rgba(159,211,222,0.03); touch-action: none; cursor: ns-resize; }
    .window .fr { height: 50%; } .door .fr { height: 100%; }
    .fr::before, .fr::after { content: ""; position: absolute; width: 12px; height: 12px; border-color: var(--ice); border-style: solid; }
    .fr::before { top: -5px; left: -5px; border-width: 1.5px 0 0 1.5px; } .fr::after { bottom: -5px; right: -5px; border-width: 0 1.5px 1.5px 0; }
    .gl { position: absolute; inset: 5px; overflow: hidden; background: linear-gradient(115deg, transparent 0 40%, rgba(159,211,222,0.07) 40% 46%, transparent 46%), linear-gradient(180deg, #13212a 0%, #0c161c 60%, #081015 100%); }
    .door .gl::after { content: ""; position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: var(--line2); }
    .window .gl::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--line2); }
    .rail { position: absolute; left: -5px; right: -5px; top: -8px; height: 3px; background: var(--ice); z-index: 3; }
    .fab { position: absolute; left: 5px; right: 5px; top: 5px; height: 0; z-index: 2; transition: height .7s cubic-bezier(.2,.8,.2,1);
      background: repeating-linear-gradient(90deg, rgba(159,211,222,0.07) 0, rgba(159,211,222,0.20) 7%, rgba(159,211,222,0.38) 8%, rgba(159,211,222,0.20) 9%, rgba(159,211,222,0.07) 16.666%),
        repeating-linear-gradient(180deg, transparent 0 6px, rgba(0,0,0,0.16) 6px 7px), rgba(30,44,52,0.9);
      border-left: 1px solid var(--ice2); border-right: 1px solid var(--ice2); }
    .hem { position: absolute; left: -3px; right: -3px; bottom: -2px; height: 4px; background: var(--gold); box-shadow: 0 0 10px rgba(240,164,58,0.55); }
    .hem::after { content: ""; position: absolute; left: 50%; top: 4px; width: 1px; height: 14px; background: var(--gold); }
    .fr.drag .fab { transition: none; } .fr.drag { border-color: var(--ice); }
    .ro { position: absolute; left: 50%; z-index: 5; transform: translate(-50%, -50%); background: var(--bg); border: 1px solid var(--gold); color: var(--gold); font-family: var(--fc); font-size: 28px; font-weight: 600; padding: 2px 12px; display: none; white-space: nowrap; }
    .fr.drag .ro { display: block; }
    .mvb { position: absolute; left: 5px; right: 5px; height: 1px; top: 5px; z-index: 4; display: none; background: var(--gold); box-shadow: 0 0 8px var(--gold); }
    .fr.mv .mvb { display: block; animation: scan 1.2s linear infinite; }
    @keyframes scan { 0% { top: 5px; } 100% { top: calc(100% - 6px); } }
    .sill { width: calc(100% + 10px); margin-left: -5px; height: 3px; background: var(--ice2); margin-top: 4px; flex: none; }
    .under { flex: 1; min-height: 0; margin-top: 10px; background: repeating-linear-gradient(135deg, rgba(159,211,222,0.045) 0 1px, transparent 1px 11px); border-left: 1px solid var(--line); border-right: 1px solid var(--line); }
    .ctl { grid-row: 3; display: flex; gap: 6px; width: 100%; padding-top: 2px; }
    .ctl button { flex: 1; height: 44px; display: flex; align-items: center; justify-content: center; background: rgba(10,14,17,0.6); border: 1px solid var(--line2); color: var(--ice); }
    .ctl button ha-icon { --mdc-icon-size: 24px; } .ctl button:active { background: var(--ice); color: var(--bg); }
    .pre { flex: none; display: grid; gap: 8px; margin-top: 12px; }
    .pb { position: relative; height: 58px; display: flex; align-items: center; justify-content: space-between; padding: 0 14px; background: rgba(10,14,17,0.6); border: 1px solid var(--line2); }
    .pb .v { font-family: var(--fc); font-size: 28px; font-weight: 600; color: var(--ice); line-height: 1; margin-top: 8px; }
    .pb .v small { font-size: 14px; color: var(--mut); }
    .pb .l { position: absolute; left: 14px; top: 6px; font-family: var(--fm); font-size: 9px; letter-spacing: 2px; color: var(--mut); text-transform: uppercase; }
    .pb .lv { display: flex; flex-direction: column; gap: 3px; margin-top: 6px; }
    .pb .lv i { display: block; width: 18px; height: 3px; background: var(--line); } .pb .lv i.f { background: var(--ice); }
    .pb:active, .pb.fired { background: var(--ice); border-color: var(--ice); }
    .pb.fired .v, .pb.fired .v small, .pb.fired .l { color: var(--bg); } .pb.fired .lv i.f { background: var(--bg); }
    `;
  }

  render() {
    var c = this._config, self = this;
    if (!(c.curtains || []).length) return '<div class="empty">Add curtains in the editor</div>';
    var cols = (c.curtains || []).map(function (cu, i) {
      var type = cu.type === "door" ? "door" : "window";
      var ctl = c.show_controls
        ? '<div class="ctl" style="grid-column:' + (i + 1) + '"><button data-c="open" data-i="' + i + '"><ha-icon icon="mdi:chevron-up"></ha-icon></button>' +
          '<button data-c="stop" data-i="' + i + '" id="stop' + i + '"><ha-icon icon="mdi:stop"></ha-icon></button><button data-c="close" data-i="' + i + '"><ha-icon icon="mdi:chevron-down"></ha-icon></button></div>'
        : "";
      return (
        '<div class="plate" style="grid-column:' + (i + 1) + '"><div style="min-width:0"><div class="pn">' + esc(cu.name || self.name(cu.entity)) + '</div><div class="ps" id="cs' + i + '">—</div></div>' +
        '<div class="pp" id="cp' + i + '">--<small>%</small></div></div>' +
        '<div class="bay ' + type + '" style="grid-column:' + (i + 1) + '"><div class="fr" id="f' + i + '" data-i="' + i + '"><div class="gl"></div><div class="rail"></div>' +
        '<div class="fab" id="fb' + i + '"><div class="hem"></div></div><div class="mvb"></div><div class="ro" id="ro' + i + '"></div></div>' +
        (type === "window" ? '<div class="sill"></div><div class="under"></div>' : "") + "</div>" + ctl
      );
    }).join("");
    var pre = (c.presets || []).map(function (p, i) {
      var nm = String(p.name || self.name(p.entity)), n = parseInt(nm.replace(/[^0-9]/g, ""), 10);
      var steps = isNaN(n) ? i + 1 : clamp(Math.round(n / 25), 1, 4), bars = "";
      for (var k = 4; k >= 1; k--) bars += '<i class="' + (k <= steps ? "f" : "") + '"></i>';
      return '<button class="pb" data-p="' + i + '"><span class="l">' + esc(self.t("order")) + "." + pad(i + 1) + '</span><span class="v">' + esc(nm.replace("%", "")) + (nm.indexOf("%") >= 0 ? "<small>%</small>" : "") + '</span><span class="lv">' + bars + "</span></button>";
    }).join("");
    return '<div class="wall">' + cols + "</div>" + (pre ? '<div class="pre" style="grid-template-columns:repeat(' + Math.min(4, c.presets.length) + ',minmax(0,1fr))">' + pre + "</div>" : "");
  }

  _setFab(i, cover) { this.$("fb" + i).style.height = "calc(" + cover + "% - " + (cover / 100) * 10 + "px)"; }

  wire() {
    var self = this, c = this._config;
    this.$$(".ctl button").forEach(function (b) {
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      b.addEventListener("click", function () { self.call("cover", b.getAttribute("data-c") + "_cover", { entity_id: c.curtains[+b.getAttribute("data-i")].entity }); });
    });
    this.$$(".fr").forEach(function (f) {
      var i = +f.getAttribute("data-i"), drag = null;
      f.addEventListener("pointerdown", function (e) {
        if (bad(self.st(c.curtains[i].entity))) return;
        if (f.setPointerCapture) f.setPointerCapture(e.pointerId);
        drag = { y0: e.clientY, moved: false, cover: null };
      });
      f.addEventListener("pointermove", function (e) {
        if (!drag) return;
        if (!drag.moved && Math.abs(e.clientY - drag.y0) < 6) return;
        drag.moved = true;
        f.classList.add("drag");
        var r = f.getBoundingClientRect();
        var cover = Math.round(clamp(((e.clientY - r.top) / r.height) * 100, 0, 100) / 5) * 5;
        drag.cover = cover;
        self._setFab(i, cover);
        var ro = self.$("ro" + i);
        ro.textContent = 100 - cover + "%";
        ro.style.top = clamp(cover, 8, 92) + "%";
      });
      function end() {
        if (!drag) return;
        var d = drag; drag = null;
        f.classList.remove("drag");
        if (d.moved && d.cover !== null) {
          var pos = c.invert ? d.cover : 100 - d.cover;
          self.call("cover", "set_cover_position", { entity_id: c.curtains[i].entity, position: pos });
        } else self.toast(self.t("drag_hint"));
        self.update();
      }
      f.addEventListener("pointerup", end);
      f.addEventListener("pointercancel", end);
    });
    this.$$(".pb").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = c.presets[+b.getAttribute("data-p")], id = p.entity || p.automation, dom = domain(id);
        if (dom === "automation") self.call("automation", "trigger", { entity_id: id, skip_condition: true });
        else self.call(dom, "turn_on", { entity_id: id });
        b.classList.add("fired");
        setTimeout(function () { b.classList.remove("fired"); }, 700);
        self.toast(self.t("order_sent") + " · " + self.t("curtains") + " " + (p.name || ""));
      });
    });
  }

  update() {
    var c = this._config, self = this, open = 0;
    (c.curtains || []).forEach(function (cu, i) {
      var st = self.st(cu.entity), f = self.$("f" + i);
      if (!f) return;
      if (bad(st)) { self.$("cp" + i).innerHTML = "--<small>%</small>"; self.$("cs" + i).textContent = self.t("no_signal"); f.style.opacity = 0.4; return; }
      f.style.opacity = 1;
      var pos = st.attributes.current_position;
      if (pos == null) pos = st.state === "closed" ? 0 : 100;
      if (c.invert) pos = 100 - pos;
      if (pos > 0) open++;
      var mv = st.state === "opening" || st.state === "closing";
      self.$("cp" + i).innerHTML = Math.round(pos) + "<small>%</small>";
      var ps = self.$("cs" + i);
      ps.textContent = mv ? st.state + "…" : self.t(pos >= 100 ? "exposed" : pos <= 0 ? "sheltered" : "partial");
      ps.className = "ps" + (mv ? " mv" : "");
      f.classList.toggle("mv", mv);
      if (!f.classList.contains("drag")) self._setFab(i, 100 - pos);
      var stop = self.$("stop" + i);
      if (stop) stop.style.display = st.attributes.supported_features & 8 ? "" : "none";
    });
    this.setMeta(this.t("exposed_count", { n: open, t: (c.curtains || []).length }));
  }
}

defineCard("ds-curtains", DsCurtains, { name: "DS · Curtains", description: "To-scale curtain wall (windows and doors), drag to set, ▲ ■ ▼ and preset buttons." });
