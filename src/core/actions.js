// Runs a standard Home Assistant action config, the same shape the UI action picker produces:
//   { action: "perform-action", perform_action: "script.turn_on", target: {...}, data: {...} }
//   { action: "toggle" | "more-info" | "navigate" | "url" | "assist" | "fire-dom-event" | "none", ... }
// Confirmation is shown in the DS style. Anything we don't handle ourselves is handed to
// Home Assistant's own action handler (the "hass-action" event), so every action type works.

export function normalizeAction(a) {
  if (!a) return null;
  if (typeof a === "string") {
    // Shorthand: "script.welcome" → perform that action; "toggle" / "more-info" → that action.
    if (a.indexOf(".") > 0 && a.indexOf("/") < 0) return { action: "perform-action", perform_action: a };
    return { action: a };
  }
  var o = Object.assign({}, a);
  if (o.action === "call-service") o.action = "perform-action";
  if (!o.perform_action && o.service) o.perform_action = o.service;
  if (!o.data && o.service_data) o.data = o.service_data;
  return o;
}

// Where to dispatch events Home Assistant listens for (more-info, hass-action, navigation).
export function eventTarget(card) {
  if (card && card._eventTarget) return card._eventTarget();
  return card;
}

function fire(el, type, detail) {
  var ev = new Event(type, { bubbles: true, composed: true, cancelable: false });
  ev.detail = detail;
  (el || window).dispatchEvent(ev);
}

// Copy action data, filling any "{code}" placeholders with the typed keypad code.
function withCode(data, code) {
  var out = {};
  Object.keys(data || {}).forEach(function (k) {
    var v = data[k];
    out[k] = typeof v === "string" ? v.replace(/\{code\}/g, code || "") : v;
  });
  return out;
}

// ctx: { entity, code, label, silent }
export function runAction(card, action, ctx) {
  var a = normalizeAction(action);
  ctx = ctx || {};
  if (!a || !a.action || a.action === "none") return false;
  var go = function () { execute(card, a, ctx); };
  var conf = a.confirmation;
  if (conf && !ctx.confirmed) {
    var q = (typeof conf === "object" && conf.text) || (typeof conf === "string" ? conf : "") || ctx.label || "";
    card.confirm({ title: q, text: "" }, go);
    return true;
  }
  go();
  return true;
}

function execute(card, a, ctx) {
  var hass = card._hass, entity = a.entity || ctx.entity, label = ctx.label || "";
  var sent = function () { if (!ctx.silent && card.toast) card.toast(card.t("order_sent") + (label ? " · " + label : "")); };
  switch (a.action) {
    case "perform-action": {
      var p = String(a.perform_action || "").split(".");
      if (p.length < 2) { card.toast(card.t("failed") + " · no action"); return; }
      var data = withCode(a.data, ctx.code);
      // The keypad code goes where Home Assistant understands it: alarm panels and locks take
      // `code`, scripts get it as a variable. Anything else can use "{code}" in its data.
      if (ctx.code) {
        if ((p[0] === "alarm_control_panel" || p[0] === "lock") && data.code == null) data.code = ctx.code;
        else if (p[0] === "script" && p[1] === "turn_on") data.variables = Object.assign({ code: ctx.code }, data.variables || {});
        else if (p[0] === "script" && data.code == null) data.code = ctx.code;
      }
      try {
        var r = hass.callService(p[0], p[1], data, a.target);
        if (r && r.catch) r.catch(function (e) { card.toast(card.t("failed") + " · " + ((e && e.message) || "error")); });
      } catch (e) { card.toast(card.t("failed") + " · " + (e.message || e)); return; }
      sent();
      return;
    }
    case "toggle":
      if (!entity) return;
      card.call("homeassistant", "toggle", { entity_id: entity });
      sent();
      return;
    case "more-info":
      if (card.closeSheet && card._sheetKind) card.closeSheet();
      card.moreInfo(entity);
      return;
    case "navigate":
      if (!a.navigation_path) return;
      if (card.closeSheet && card._sheetKind) card.closeSheet();
      if (a.navigation_replace) history.replaceState(null, "", a.navigation_path);
      else history.pushState(null, "", a.navigation_path);
      fire(window, "location-changed", { replace: !!a.navigation_replace });
      return;
    case "url":
      if (a.url_path) window.open(a.url_path, a.new_tab === false ? "_self" : "_blank");
      return;
    default: {
      // assist, fire-dom-event, and anything newer: let Home Assistant handle it.
      var cfg = Object.assign({}, a);
      delete cfg.confirmation;
      fire(eventTarget(card), "hass-action", { config: { entity: entity, tap_action: cfg }, action: "tap" });
    }
  }
}

// What a plain tap should do for an entity when nothing is configured.
export function defaultTap(entity) {
  var d = String(entity || "").split(".")[0];
  if (!entity) return null;
  if (d === "scene" || d === "script") return { action: "perform-action", perform_action: d + ".turn_on", target: { entity_id: entity } };
  if (d === "automation") return { action: "perform-action", perform_action: "automation.trigger", target: { entity_id: entity } };
  if (d === "button" || d === "input_button") return { action: "perform-action", perform_action: d + ".press", target: { entity_id: entity } };
  if (/^(light|switch|fan|input_boolean|cover|lock|media_player|humidifier|siren|valve|vacuum|climate|group)$/.test(d)) return { action: "toggle" };
  return { action: "more-info" };
}

// Schema snippet for a standard action picker in the visual editor.
export function actionSelector(def) { return { ui_action: { default_action: def || "none" } }; }
