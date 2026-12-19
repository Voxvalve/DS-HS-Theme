import { esc, bad, ago, domain } from "./util.js";
import { runAction, normalizeAction, actionSelector } from "./actions.js";

// ─────────────────────────────────────────────────────────────────────────────
// Custom DS menus ("control sheets").
//
// A menu is any object with:
//   name, icon, entity          – sheet heading; entity state is shown live
//   label                       – small caption above the heading
//   keypad: off|optional|required – code keypad; the code is added to actions as `code`
//   columns: 1|2|3              – button columns (default 2)
//   buttons: [ { name, sub, icon, action, entity, state, hold, confirm, style, wide, keep_open } ]
//
// It's used by ds-tiles, ds-button, the extra buttons on ds-security and by
// `fire-dom-event` actions from any card (see global.js).
// ─────────────────────────────────────────────────────────────────────────────

function list(v) {
  if (v == null || v === "") return [];
  if (Array.isArray(v)) return v.map(String);
  return String(v).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
}

var ALERT = ["triggered", "jammed", "problem", "emergency"];
var ACTIVE = ["on", "open", "opening", "closing", "unlocked", "unlocking", "locking", "playing", "heat", "cool", "heat_cool", "auto", "dry", "fan_only", "home", "cleaning", "returning", "pending", "arming"];

// "good" (secured), "on" (active), "bad" (alert) or "" (neutral) for an entity state.
export function tone(st, o) {
  o = o || {};
  if (bad(st)) return "";
  var s = st.state;
  if (list(o.alert_states).indexOf(s) >= 0 || ALERT.indexOf(s) >= 0) return "bad";
  if (o.active_states) return list(o.active_states).indexOf(s) >= 0 ? "on" : "";
  if (/^armed/.test(s) || s === "locked") return "good";
  return ACTIVE.indexOf(s) >= 0 ? "on" : "";
}

export function stateText(card, st) {
  if (!st) return "";
  if (bad(st)) return card.t("no_signal");
  var h = card._hass;
  try { if (h && h.formatEntityState) return h.formatEntityState(st); } catch (e) {}
  return st.state + (st.attributes.unit_of_measurement ? " " + st.attributes.unit_of_measurement : "");
}

export function entityIcon(st, fallback) {
  if (fallback) return fallback;
  if (st && st.attributes.icon) return st.attributes.icon;
  var d = st ? domain(st.entity_id) : "";
  var on = st && tone(st) === "on";
  return {
    light: "mdi:lightbulb", switch: on ? "mdi:toggle-switch" : "mdi:toggle-switch-off-outline", fan: "mdi:fan", cover: on ? "mdi:window-shutter-open" : "mdi:window-shutter",
    lock: on ? "mdi:lock-open-variant" : "mdi:lock", alarm_control_panel: "mdi:shield-home", media_player: "mdi:speaker", climate: "mdi:thermostat", vacuum: "mdi:robot-vacuum",
    script: "mdi:script-text-outline", scene: "mdi:palette", automation: "mdi:robot", input_boolean: "mdi:toggle-switch-outline", camera: "mdi:cctv", sensor: "mdi:eye",
    binary_sensor: on ? "mdi:checkbox-blank-circle" : "mdi:checkbox-blank-circle-outline", person: "mdi:account", button: "mdi:gesture-tap-button",
  }[d] || "mdi:circle-medium";
}

function buttonActive(card, b, menuEntity) {
  var want = list(b.state);
  if (!want.length) return false;
  var st = card.st(b.entity || menuEntity);
  return !!st && want.indexOf(st.state) >= 0;
}

// Buttons only (also used inside the built-in lock/alarm sheets).
export function buttonsHtml(card, buttons, menuEntity, prefix) {
  prefix = prefix || "mb";
  return (buttons || []).map(function (b, i) {
    var cls = "ab" + (b.style === "warn" ? " warn" : b.style === "accent" ? " accent" : "") + (b.wide ? " wide" : "") + (buttonActive(card, b, menuEntity) ? " cur" : "");
    var sub = b.sub != null && b.sub !== "" ? b.sub : b.hold ? card.t("hold_confirm") : "";
    return '<button class="' + cls + '" data-' + prefix + '="' + i + '"><ha-icon icon="' + esc(b.icon || "mdi:circle-medium") + '"></ha-icon>' +
      '<span class="t">' + esc(b.name || "") + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span>" + (b.hold ? '<i class="hb"></i>' : "") + "</button>";
  }).join("");
}

// getCode(): current keypad code ("" if none). needCode(): block until a code is entered.
export function wireButtons(card, box, buttons, menuEntity, opts) {
  opts = opts || {};
  var prefix = opts.prefix || "mb";
  Array.prototype.forEach.call(box.querySelectorAll("[data-" + prefix + "]"), function (el) {
    var b = (buttons || [])[+el.getAttribute("data-" + prefix)];
    if (!b) return;
    var act = normalizeAction(b.action) || { action: "more-info" };
    function go() {
      var code = opts.getCode ? opts.getCode() : "";
      if (opts.needCode && opts.needCode(b) && !code) { card.toast(card.t("enter_code_first")); return; }
      var ctx = { entity: b.entity || menuEntity, code: code, label: b.name, confirmed: !!(b.confirm || b.hold) };
      runAction(card, act, ctx);
      if (opts.after) opts.after(b);
      if (!b.keep_open && card._sheetKind && act.action !== "more-info" && act.action !== "navigate" && !opts.stayOpen) {
        setTimeout(function () { if (card._sheetKind) card.closeSheet(); }, 350);
      }
    }
    if (b.hold) card.holdButton(el, go);
    else el.addEventListener("click", function () {
      if (card.fresh()) return;
      if (b.confirm) card.confirm({ title: b.confirm === true ? b.name : b.confirm, yes: card.t("accept") }, go);
      else go();
    });
  });
}

export function keypadHtml(card) {
  return '<div class="code"><div class="disp empty" id="code">' + esc(card.t("enter_code")) + '</div><div class="keys">' +
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clr", "0", "del"].map(function (k) {
      return '<button data-k="' + k + '"' + (k.length > 1 ? ' class="fn"' : "") + ">" + (k === "clr" ? "CLR" : k === "del" ? '<ha-icon icon="mdi:backspace-outline"></ha-icon>' : k) + "</button>";
    }).join("") + "</div></div>";
}

export function wireKeypad(card, box) {
  card._code = card._code || "";
  function show() {
    var d = box.querySelector("#code");
    if (!d) return;
    d.className = "disp" + (card._code ? "" : " empty");
    d.textContent = card._code ? card._code.replace(/./g, "●") : card.t("enter_code");
  }
  show();
  Array.prototype.forEach.call(box.querySelectorAll("[data-k]"), function (b) {
    b.addEventListener("click", function () {
      if (card.fresh()) return;
      var k = b.getAttribute("data-k");
      if (k === "clr") card._code = "";
      else if (k === "del") card._code = card._code.slice(0, -1);
      else if (card._code.length < 12) card._code += k;
      show();
    });
  });
  return show;
}

// Whole sheet for a menu.
export function menuSheet(card, m) {
  m = m || {};
  var st = card.st(m.entity), cls = st ? tone(st, m) : "";
  var cols = Math.max(1, Math.min(3, +m.columns || 2));
  var meta = st ? card.t("changed", { ago: ago(st.last_changed) }) : "";
  var who = st && (st.attributes.changed_by || st.attributes.last_changed_by);
  if (who) meta += " · " + card.t("by", { who: who });
  var name = m.name || (st ? st.attributes.friendly_name : "") || "";
  var html =
    '<div class="lbl">' + esc(m.label || card.t("menu_label")) + "</div>" +
    '<div class="sh-top"><div class="sh-ico ' + cls + '"><ha-icon icon="' + esc(entityIcon(st, m.icon)) + '"></ha-icon></div>' +
    '<div style="min-width:0"><div class="sh-n">' + esc(name) + "</div>" +
    (st ? '<div class="sh-s ' + cls + '">' + esc(stateText(card, st)) + "</div>" : m.sub ? '<div class="sh-s">' + esc(m.sub) + "</div>" : "") +
    "</div></div>" +
    (meta ? '<div class="sh-meta">' + esc(meta) + "</div>" : '<div class="sh-meta"></div>') +
    (m.keypad && m.keypad !== "off" ? keypadHtml(card) : "") +
    ((m.buttons || []).length
      ? '<div class="acts" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))">' + buttonsHtml(card, m.buttons, m.entity) + "</div>"
      : '<div class="empty" style="margin-top:14px">' + esc(card.t("no_buttons")) + "</div>") +
    '<div class="sh-foot">' + (m.entity ? "<button data-details>" + esc(card.t("details")) + "</button>" : "") + "<button data-sheet-close>" + esc(card.t("close")) + "</button></div>";
  var key = "menu|" + (st ? st.state + st.last_changed : "") + "|" + (m.buttons || []).map(function (b) { return buttonActive(card, b, m.entity) ? 1 : 0; }).join("");
  return { html: html, key: key };
}

export function wireMenu(card, m, box) {
  var show = m.keypad && m.keypad !== "off" ? wireKeypad(card, box) : null;
  Array.prototype.forEach.call(box.querySelectorAll("[data-details]"), function (b) {
    b.addEventListener("click", function () { if (card.fresh()) return; card.closeSheet(); card.moreInfo(m.entity); });
  });
  wireButtons(card, box, m.buttons, m.entity, {
    getCode: function () { return card._code || ""; },
    needCode: function () { return m.keypad === "required"; },
    after: function () { if (show) { card._code = ""; show(); } },
  });
}

// ───── editor schema pieces ─────
export var BUTTON_FIELDS = {
  name: { label: "Name", required: true, selector: { text: {} } },
  sub: { label: "Small text under the name", selector: { text: {} } },
  icon: { label: "Icon", selector: { icon: {} } },
  action: { label: "What it does", selector: actionSelector("perform-action") },
  entity: { label: "Highlight using this entity (default: the menu's entity)", selector: { entity: {} } },
  state: { label: "…when its state is (e.g. armed_away, or on,open)", selector: { text: {} } },
  hold: { label: "Hold to confirm", selector: { boolean: {} } },
  confirm: { label: "Ask first (question text)", selector: { text: {} } },
  style: { label: "Style", selector: { select: { mode: "dropdown", options: [
    { value: "normal", label: "Normal" }, { value: "accent", label: "Accent (amber icon)" }, { value: "warn", label: "Warning (amber line)" },
  ] } } },
  wide: { label: "Full width", selector: { boolean: {} } },
  keep_open: { label: "Keep the menu open afterwards", selector: { boolean: {} } },
};
export var BUTTONS_SELECTOR = { object: { multiple: true, label_field: "name", description_field: "sub", fields: BUTTON_FIELDS } };
export var KEYPAD_SELECTOR = { select: { mode: "dropdown", options: [
  { value: "off", label: "No keypad" }, { value: "optional", label: "Keypad (code optional)" }, { value: "required", label: "Keypad (code required)" },
] } };
