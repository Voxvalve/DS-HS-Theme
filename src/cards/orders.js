import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, pad, color } from "../core/util.js";

// Upcoming calendar events ("orders").
class DsOrders extends DsCard {
  static get defaults() { return { calendars: [], days: 7, max: 8 }; }
  static getStubConfig(hass) {
    var c = Object.keys(hass.states).find(function (e) { return e.indexOf("calendar.") === 0; });
    return { calendars: c ? [{ entity: c }] : [] };
  }
  static getConfigForm() {
    return {
      schema: [
        { name: "calendars", selector: { object: { multiple: true, label_field: "entity", fields: {
          entity: { label: "Calendar", required: true, selector: { entity: { domain: "calendar" } } },
          color: { label: "Dot colour (e.g. lime, #9fd3de)", selector: { text: {} } },
        } } } },
        { type: "grid", name: "", schema: [
          { name: "days", selector: { number: { min: 1, max: 31, mode: "box" } } },
          { name: "max", selector: { number: { min: 1, max: 20, mode: "box" } } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({ calendars: "Calendars", days: "Days ahead", max: "Max events" }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  getCardSize() { return 4; }
  defaultTitle() { return this.t("orders"); }

  static get styles() {
    return `
    .list { flex: 1; min-height: 60px; overflow: hidden; display: flex; flex-direction: column; gap: 6px; }
    .ev { flex: none; display: flex; align-items: stretch; gap: 12px; padding: 6px 10px 6px 0; border-bottom: 1px dashed var(--line); }
    .ev .d { width: 46px; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; border-right: 1px solid var(--ice2); }
    .ev .d b { font-family: var(--fc); font-size: 25px; font-weight: 500; line-height: 1; color: var(--ice); }
    .ev .d span { font-family: var(--fm); font-size: 9.5px; letter-spacing: 1.5px; color: var(--mut); margin-top: 2px; text-transform: uppercase; }
    .ev.same .d b, .ev.same .d span { visibility: hidden; }
    .ev .i { min-width: 0; flex: 1; display: flex; flex-direction: column; justify-content: center; }
    .ev .t { font-family: var(--fm); font-size: 10.5px; letter-spacing: 1.5px; color: var(--mut); display: flex; align-items: center; gap: 6px; text-transform: uppercase; }
    .ev .t i { width: 7px; height: 7px; border-radius: 50%; flex: none; }
    .ev .t.now { color: var(--gold); }
    .ev .s { font-family: var(--fc); font-size: 18px; font-weight: 500; letter-spacing: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
    .ev .l { font-family: var(--fm); font-size: 10px; color: var(--mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    `;
  }
  render() { return '<div class="list" id="list"><div class="empty">…</div></div>'; }

  start() {
    var self = this;
    this._load();
    this.every(function () { self._load(); }, 10 * 60 * 1000);
    this.every(function () { self._draw(); }, 60 * 1000);
  }

  _load() {
    var self = this, c = this._config;
    var cals = (c.calendars || []).map(function (x) { return typeof x === "string" ? { entity: x } : x; }).filter(function (x) { return x.entity; });
    if (!cals.length) { this.$("list").innerHTML = '<div class="empty">Add a calendar in the editor</div>'; return; }
    var start = new Date(); start.setHours(0, 0, 0, 0);
    var end = new Date(start.getTime() + (+c.days || 7) * 86400000);
    var q = "?start=" + encodeURIComponent(start.toISOString()) + "&end=" + encodeURIComponent(end.toISOString());
    Promise.all(cals.map(function (cal) {
      return self._hass.callApi("GET", "calendars/" + cal.entity + q)
        .then(function (l) { (l || []).forEach(function (e) { e._c = color(cal.color, "var(--ice)"); }); return l || []; })
        .catch(function () { return []; });
    })).then(function (res) {
      var all = [];
      res.forEach(function (l) { l.forEach(function (e) { all.push(e); }); });
      all.forEach(function (e) {
        e._s = new Date(e.start.dateTime || e.start.date + "T00:00:00");
        e._e = new Date(e.end.dateTime || e.end.date + "T00:00:00");
        e._ad = !e.start.dateTime;
      });
      all.sort(function (a, b) { return a._s - b._s; });
      self._events = all;
      self._draw();
    });
  }

  _draw() {
    var el = this.$("list"), c = this._config, self = this;
    if (!el || !this._events) return;
    var lang = (this._hass && this._hass.language) || "en", now = new Date();
    var list = this._events.filter(function (e) { return e._e > now; });
    if (!list.length) { el.innerHTML = '<div class="empty">' + esc(this.t("no_orders")) + "</div>"; this.setMeta(""); return; }
    var last = "";
    el.innerHTML = list.slice(0, +c.max || 8).map(function (e) {
      var day = e._s < now ? now : e._s, key = day.toDateString(), same = key === last;
      last = key;
      var run = e._s <= now && e._e > now;
      var t = e._ad ? self.t("all_day") : pad(e._s.getHours()) + ":" + pad(e._s.getMinutes()) + " – " + pad(e._e.getHours()) + ":" + pad(e._e.getMinutes());
      if (run) t = self.t("in_progress") + " · " + t;
      var mon = "";
      try { mon = day.toLocaleDateString(lang, { month: "short" }).replace(".", ""); } catch (x) {}
      return '<div class="ev' + (same ? " same" : "") + '"><div class="d"><b>' + day.getDate() + "</b><span>" + esc(mon) + "</span></div>" +
        '<div class="i"><div class="t' + (run ? " now" : "") + '"><i style="background:' + esc(e._c) + '"></i>' + esc(t) + '</div><div class="s">' + esc(e.summary || "(no title)") + "</div>" +
        (e.location ? '<div class="l">' + esc(e.location) + "</div>" : "") + "</div></div>";
    }).join("");
    // hide rows that don't fully fit when the card has a fixed height
    var limit = el.getBoundingClientRect().bottom + 0.5, hidden = 0;
    Array.prototype.forEach.call(el.children, function (k) { if (el.clientHeight > 0 && k.getBoundingClientRect().bottom > limit) { k.style.display = "none"; hidden++; } });
    this.setMeta(this.t("pending_n", { n: list.length }) + (hidden ? " · " + this.t("more_n", { n: hidden }) : ""));
  }
}

defineCard("ds-orders", DsOrders, { name: "DS · Orders (calendar)", description: "Upcoming events from one or more calendars, with per-calendar colours." });
