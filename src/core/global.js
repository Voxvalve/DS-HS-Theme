import { DsCard } from "./base.js";

// Lets ANY card open a DS menu, e.g. a standard Tile or Button card:
//
//   tap_action:
//     action: fire-dom-event
//     ds_menu:
//       name: Garage
//       entity: cover.garage
//       buttons:
//         - name: Open
//           icon: mdi:arrow-up
//           action: { action: perform-action, perform_action: cover.open_cover, target: { entity_id: cover.garage } }
//
// The menu is drawn by one hidden host element on the page and picks up the DS colours of
// the view the tap came from. Scripts can also call window.dsMenu.open({...}).

var DS_VARS = ["--ds-bg", "--ds-panel", "--ds-sheet", "--ds-text", "--ds-muted", "--ds-ice", "--ds-ice-dim", "--ds-line", "--ds-line-strong",
  "--ds-gold", "--ds-gold-soft", "--ds-ok", "--ds-ok-soft", "--ds-alert", "--ds-alert-soft", "--ds-font", "--ds-font-cond", "--ds-font-mono", "--ds-lingo"];

function haRoot() { return document.querySelector("home-assistant"); }

class DsMenuHost extends DsCard {
  static get styles() { return ":host { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 9; } #ds-root { display: none; }"; }
  render() { return ""; }
  _eventTarget() { return haRoot() || this; }
  start() {
    var self = this;
    // Keep `hass` fresh so the open menu shows live states.
    this.every(function () {
      var h = haRoot();
      if (h && h.hass && h.hass !== self._hass) self.hass = h.hass;
    }, 700);
  }
  show(menu, origin) {
    var h = haRoot();
    if (!h || !h.hass) return;
    // Copy the DS theme from where the tap happened (views can have different themes).
    var cs = null;
    try { cs = origin && origin.nodeType === 1 ? getComputedStyle(origin) : null; } catch (e) {}
    var self = this;
    DS_VARS.forEach(function (v) {
      var val = cs ? cs.getPropertyValue(v).trim() : "";
      if (val) self.style.setProperty(v, val); else self.style.removeProperty(v);
    });
    if (!this._config) this.setConfig({});
    this.hass = h.hass;
    this.openMenu(menu);
  }
}
if (!customElements.get("ds-menu-host")) customElements.define("ds-menu-host", DsMenuHost);

var host = null;
function getHost() {
  if (!host || !host.isConnected) {
    host = document.createElement("ds-menu-host");
    document.body.appendChild(host);
  }
  return host;
}

export function openMenu(menu, origin) {
  if (!menu) return;
  var h = getHost();
  // Let the host connect and build before opening.
  requestAnimationFrame(function () { h.show(menu, origin); });
}

window.addEventListener("ll-custom", function (e) {
  var d = e.detail;
  if (!d || !d.ds_menu) return;
  var origin = e.composedPath ? e.composedPath()[0] : e.target;
  var menu = Object.assign({}, d.ds_menu);
  if (!menu.entity && d.entity) menu.entity = d.entity;
  openMenu(menu, origin);
});

window.dsMenu = { open: openMenu };
