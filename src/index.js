// DS-HS Theme — entry point. Loads fonts once and registers every element.
/* global __DS_VERSION__, __DS_FONT_CSS__ */

if (!document.getElementById("ds-hs-theme-fonts")) {
  var style = document.createElement("style");
  style.id = "ds-hs-theme-fonts";
  style.textContent = __DS_FONT_CSS__;
  document.head.appendChild(style);
}

import "./cards/header.js";
import "./cards/timefall.js";
import "./cards/security.js";
import "./cards/camera.js";
import "./cards/climate.js";
import "./cards/lights.js";
import "./cards/curtains.js";
import "./cards/atmosphere.js";
import "./cards/pollen.js";
import "./cards/orders.js";
import "./cards/knots.js";
import "./cards/button.js";
import "./cards/tiles.js";
import "./cards/panel.js";
import "./core/global.js";
import "./strategy.js";

window.DS_HS_THEME_VERSION = __DS_VERSION__;
console.info(
  "%c DS-HS THEME %c " + __DS_VERSION__ + " ",
  "background:#9fd3de;color:#0a0e11;font-weight:700;letter-spacing:2px",
  "background:#0a0e11;color:#9fd3de"
);
