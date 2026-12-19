// Dashboard generator: builds a full DS dashboard from your areas and devices.
//
//   strategy:
//     type: custom:ds-strand
//     title: Safehouse          # optional
//     theme: DS Strand          # optional
//     areas: [kitchen, office]  # optional: only these areas, in this order
//     exclude_areas: [garage]   # optional
//     area_views: true          # optional: one view per area (default true)
//
// Use "Take control" in the dashboard menu to turn the result into a normal, editable dashboard.

function pad2(n) { return n < 10 ? "0" + n : String(n); }

function collect(hass) {
  var ents = hass.entities || {}, devs = hass.devices || {}, states = hass.states;
  var byArea = {}, all = [];
  Object.keys(states).forEach(function (id) {
    var e = ents[id] || {};
    if (e.hidden || e.entity_category) return;
    var area = e.area_id || (e.device_id && devs[e.device_id] ? devs[e.device_id].area_id : null) || null;
    var rec = { id: id, d: id.split(".")[0], st: states[id], area: area };
    all.push(rec);
    if (area) (byArea[area] = byArea[area] || []).push(rec);
  });
  return { all: all, byArea: byArea };
}

function dc(r) { return r.st.attributes.device_class; }
function first(list, fn) { for (var i = 0; i < list.length; i++) if (fn(list[i])) return list[i].id; return undefined; }
function pick(list, fn) { return list.filter(fn).map(function (r) { return r.id; }); }
function name(r) { return r.st.attributes.friendly_name || r.id; }
function dimmable(st) {
  var m = st.attributes.supported_color_modes || [];
  return m.length && !(m.length === 1 && m[0] === "onoff");
}
function clean(o) {
  Object.keys(o).forEach(function (k) { if (o[k] === undefined || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; });
  return o;
}

function areaCards(hass, list, aname, idx, weather) {
  var cards = [];
  var temp = first(list, function (r) { return r.d === "sensor" && dc(r) === "temperature"; });
  var hum = first(list, function (r) { return r.d === "sensor" && dc(r) === "humidity"; });
  var co2 = first(list, function (r) { return r.d === "sensor" && dc(r) === "carbon_dioxide"; });
  var pm = first(list, function (r) { return r.d === "sensor" && dc(r) === "pm25"; });
  var voc = first(list, function (r) { return r.d === "sensor" && /volatile_organic/.test(dc(r) || ""); });
  var windows = list.filter(function (r) { return r.d === "binary_sensor" && /^(window|door|opening|garage_door)$/.test(dc(r) || ""); });
  list.filter(function (r) { return r.d === "climate"; }).forEach(function (r) {
    cards.push(clean({ type: "custom:ds-climate", entity: r.id, windows: windows.map(function (w) { return { entity: w.id }; }) }));
  });
  var lights = list.filter(function (r) { return r.d === "light"; });
  var dims = lights.filter(function (r) { return dimmable(r.st); }).slice(0, 3);
  var btns = lights.filter(function (r) { return dims.indexOf(r) < 0; }).concat(list.filter(function (r) { return r.d === "switch" || r.d === "scene"; }));
  if (dims.length || btns.length)
    cards.push(clean({ type: "custom:ds-lights", dimmers: dims.map(function (r) { return { entity: r.id }; }), buttons: btns.slice(0, 9).map(function (r) { return { entity: r.id }; }) }));
  var covers = list.filter(function (r) { return r.d === "cover" && !/^(garage|gate)$/.test(dc(r) || ""); });
  if (covers.length)
    cards.push({ type: "custom:ds-curtains", curtains: covers.slice(0, 4).map(function (r) { return { entity: r.id, type: /door/.test(dc(r) || "") ? "door" : "window" }; }) });
  list.filter(function (r) { return r.d === "camera"; }).slice(0, 2).forEach(function (r) { cards.push({ type: "custom:ds-camera", entity: r.id }); });
  // Everything else that's worth a tap: locks, garage doors, fans, media, vacuums, scripts.
  var tiles = list.filter(function (r) {
    return /^(lock|fan|media_player|vacuum|script|input_boolean|humidifier|siren|valve|lawn_mower)$/.test(r.d) || (r.d === "cover" && /^(garage|gate)$/.test(dc(r) || ""));
  }).slice(0, 9).map(function (r) {
    var t = { entity: r.id };
    if (r.d === "cover") t.buttons = [
      { name: "Open", icon: "mdi:arrow-up", state: "open", action: { action: "perform-action", perform_action: "cover.open_cover", target: { entity_id: r.id } } },
      { name: "Close", icon: "mdi:arrow-down", state: "closed", action: { action: "perform-action", perform_action: "cover.close_cover", target: { entity_id: r.id } } },
      { name: "Stop", icon: "mdi:stop", style: "warn", wide: true, action: { action: "perform-action", perform_action: "cover.stop_cover", target: { entity_id: r.id } } },
    ];
    return t;
  });
  if (tiles.length) cards.push({ type: "custom:ds-tiles", tiles: tiles });
  if (co2 || pm || voc || (temp && !weather)) cards.push(clean({ type: "custom:ds-atmosphere", weather: weather, temperature: temp, humidity: hum, co2: co2, pm25: pm, voc: voc }));
  return { cards: cards, room: clean({
    name: aname, temperature: temp, humidity: hum,
    climate: first(list, function (r) { return r.d === "climate"; }),
    controls: lights.concat(list.filter(function (r) { return r.d === "switch"; })).slice(0, 4).map(function (r) { return { entity: r.id }; }),
  }) };
}

class DsStrandDashboardStrategy extends HTMLElement {
  static async generate(config, hass) {
    config = config || {};
    var theme = config.theme || "DS Strand";
    var title = config.title || (hass.config && hass.config.location_name) || "Home";
    var c = collect(hass), all = c.all;
    var weather = first(all, function (r) { return r.d === "weather"; });
    var lock = first(all, function (r) { return r.d === "lock"; });
    var alarm = first(all, function (r) { return r.d === "alarm_control_panel"; });
    var camera = first(all, function (r) { return r.d === "camera"; });
    var calendars = pick(all, function (r) { return r.d === "calendar"; });

    var areas = Object.values(hass.areas || {}).sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (config.areas && config.areas.length) {
      areas = config.areas.map(function (k) { return (hass.areas || {})[k] || areas.find(function (a) { return a.name.toLowerCase() === String(k).toLowerCase(); }); }).filter(Boolean);
    }
    var ex = (config.exclude_areas || []).map(function (s) { return String(s).toLowerCase(); });
    areas = areas.filter(function (a) { return ex.indexOf(a.area_id) < 0 && ex.indexOf(a.name.toLowerCase()) < 0 && (c.byArea[a.area_id] || []).length; });

    var header = function (t, sub) { return clean({ type: "custom:ds-header", title: t, subtitle: sub, weather: weather, lock: lock, alarm: alarm }); };
    var rooms = [], areaViews = [];
    areas.forEach(function (a, i) {
      var res = areaCards(hass, c.byArea[a.area_id] || [], a.name, i + 1, weather);
      if (res.room.temperature || res.room.climate || (res.room.controls || []).length) rooms.push(res.room);
      if (config.area_views !== false && res.cards.length)
        areaViews.push({
          title: a.name, path: a.area_id, icon: a.icon || undefined, type: "sections", theme: theme, max_columns: 3,
          sections: [
            { type: "grid", column_span: 3, cards: [header(a.name, "Knot " + pad2(i + 1))] },
          ].concat(res.cards.map(function (card) { return { type: "grid", cards: [card] }; })),
        });
    });

    var home = [{ type: "grid", column_span: 4, cards: [header(title, "Knot 00")].concat(weather ? [{ type: "custom:ds-timefall", weather: weather }] : []) }];
    var sec = [];
    if (lock || alarm) sec.push(clean({ type: "custom:ds-security", lock: lock, alarm: alarm }));
    if (camera) sec.push({ type: "custom:ds-camera", entity: camera });
    if (sec.length) home.push({ type: "grid", cards: sec });
    if (rooms.length) home.push({ type: "grid", cards: [{ type: "custom:ds-knots", rooms: rooms }] });
    var info = [];
    if (weather) info.push({ type: "custom:ds-atmosphere", weather: weather });
    if (calendars.length) info.push({ type: "custom:ds-orders", calendars: calendars.map(function (e) { return { entity: e }; }) });
    if (info.length) home.push({ type: "grid", cards: info });
    if (home.length === 1) home.push({ type: "grid", cards: [{ type: "markdown", content: "No devices found yet. Assign devices to areas, or add DS cards by hand after **Take control**." }] });

    return {
      title: title,
      views: [{ title: title, path: "home", icon: "mdi:home-variant", type: "sections", theme: theme, max_columns: 4, sections: home }].concat(areaViews),
    };
  }
}
if (!customElements.get("ll-strategy-dashboard-ds-strand")) customElements.define("ll-strategy-dashboard-ds-strand", DsStrandDashboardStrategy);
