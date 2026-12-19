import { esc } from "./util.js";
import { tone, stateText, entityIcon, BUTTONS_SELECTOR, KEYPAD_SELECTOR } from "./menu.js";
import { defaultTap, actionSelector } from "./actions.js";

// Square-ish status tiles (the Odradek look) that open a custom menu or run an action.
export var TILE_CSS = `
    .st { position: relative; min-height: 86px; padding: 10px 10px 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); text-align: left; display: flex; flex-direction: column; justify-content: space-between; transition: background .2s, border-color .2s; min-width: 0; }
    .st ha-icon { --mdc-icon-size: 26px; color: var(--mut); }
    .st .n { font-family: var(--fc); font-size: 17px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; margin-top: 6px; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st .s { font-family: var(--fm); font-size: 10.5px; letter-spacing: 1.5px; color: var(--mut); margin-top: 4px; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st .mk { position: absolute; right: 8px; top: 8px; width: 7px; height: 7px; border-right: 1px solid var(--line2); border-top: 1px solid var(--line2); }
    .st.good ha-icon, .st.good .s { color: var(--ok); }
    .st.on { border-color: var(--gold); background: var(--gold-soft); } .st.on ha-icon, .st.on .s { color: var(--gold); }
    .st.bad { border-color: var(--alert); background: var(--alert-soft); } .st.bad ha-icon, .st.bad .s { color: var(--alert); }
    .st.fired { border-color: var(--ice); background: rgba(159,211,222,0.18); }
    .st.dead { opacity: 0.45; }
    .st:active { transform: scale(0.98); }
    .dense .st { padding: 9px 8px 10px; }
    .dense .st .n { font-size: 15px; letter-spacing: 1px; }
    .dense .st .s { font-size: 9.5px; letter-spacing: 0.5px; }
`;

export function tileHtml(id, t) {
  return '<button class="st" id="' + id + '"><ha-icon id="' + id + '-i" icon="' + esc(t.icon || "mdi:circle-medium") + '"></ha-icon>' +
    ((t.buttons || []).length ? '<i class="mk"></i>' : "") +
    '<div style="min-width:0"><div class="n" id="' + id + '-n">' + esc(t.name || "") + '</div><div class="s" id="' + id + '-s">' + esc(t.sub || "") + "</div></div></button>";
}

export function tileMenu(t) {
  return { name: t.name, icon: t.icon, entity: t.entity, label: t.label, keypad: t.keypad, columns: t.columns, buttons: t.buttons, active_states: t.active_states, alert_states: t.alert_states, sub: t.sub };
}

export function wireTile(card, el, t) {
  if (!el) return;
  card.press(el, {
    tap: function () {
      if ((t.buttons || []).length) { card.openMenu(tileMenu(t)); return; }
      var a = t.tap_action || defaultTap(t.entity);
      if (!a) return;
      card.action(a, { entity: t.entity, label: t.name });
      if (a.action !== "more-info" && a.action !== "toggle") { el.classList.add("fired"); setTimeout(function () { el.classList.remove("fired"); }, 700); }
    },
    hold: function () { card.action(t.hold_action || { action: "more-info" }, { entity: t.entity, label: t.name }); },
  });
}

// Returns the tile's tone so callers can count alerts.
export function updateTile(card, id, t) {
  var el = card.$(id);
  if (!el) return "";
  var st = card.st(t.entity), cls = st ? tone(st, t) : "";
  el.className = "st " + cls + (t.entity && !st ? " dead" : "");
  var n = card.$(id + "-n");
  if (n) n.textContent = t.name || (st ? st.attributes.friendly_name : "") || "";
  var s = card.$(id + "-s");
  if (s) s.textContent = t.sub ? t.sub : st ? stateText(card, st) : "";
  var i = card.$(id + "-i");
  if (i) i.setAttribute("icon", entityIcon(st, t.icon));
  return cls;
}

export var TILE_FIELDS = {
  name: { label: "Name", selector: { text: {} } },
  icon: { label: "Icon", selector: { icon: {} } },
  entity: { label: "Entity (shows its state)", selector: { entity: {} } },
  sub: { label: "Fixed small text instead of the state", selector: { text: {} } },
  buttons: { label: "Menu buttons (if set, tapping opens this menu)", selector: BUTTONS_SELECTOR },
  keypad: { label: "Menu keypad", selector: KEYPAD_SELECTOR },
  columns: { label: "Menu button columns (1–3)", selector: { number: { min: 1, max: 3, mode: "box" } } },
  label: { label: "Menu caption (small text above the name)", selector: { text: {} } },
  tap_action: { label: "Tap action (when there are no menu buttons)", selector: actionSelector("toggle") },
  hold_action: { label: "Hold action", selector: actionSelector("more-info") },
  active_states: { label: "Glow amber when state is (comma list)", selector: { text: {} } },
  alert_states: { label: "Show red when state is (comma list)", selector: { text: {} } },
};
export var TILES_SELECTOR = { object: { multiple: true, label_field: "name", fields: TILE_FIELDS } };
