import { DsCard, defineCard, LINGO_FIELD, labeler } from "../core/base.js";
import { esc, bad, ago } from "../core/util.js";

// Entrance (lock), Alarm and Lockdown tiles with themed sheets + optional charger banner.
class DsSecurity extends DsCard {
  static get defaults() { return { alarm_modes: ["home", "away", "night", "vacation"] }; }

  static getStubConfig(hass) {
    var f = function (d) { return Object.keys(hass.states).find(function (e) { return e.indexOf(d + ".") === 0; }) || ""; };
    return { lock: f("lock"), alarm: f("alarm_control_panel") };
  }
  static getConfigForm() {
    return {
      schema: [
        { type: "grid", name: "", schema: [
          { name: "lock", selector: { entity: { domain: "lock" } } },
          { name: "lock_name", selector: { text: {} } },
          { name: "alarm", selector: { entity: { domain: "alarm_control_panel" } } },
          { name: "alarm_name", selector: { text: {} } },
          { name: "lockdown", selector: { entity: { domain: ["input_boolean", "switch"] } } },
          { name: "lockdown_name", selector: { text: {} } },
        ] },
        { name: "alarm_modes", selector: { select: { multiple: true, mode: "list", options: [
          { value: "home", label: "Home" }, { value: "away", label: "Away" }, { value: "night", label: "Night" },
          { value: "vacation", label: "Vacation" }, { value: "custom", label: "Custom bypass" },
        ] } } },
        { type: "expandable", title: "Guest charger banner", icon: "mdi:ev-station", schema: [
          { name: "charger_plate", selector: { entity: { domain: ["input_text", "sensor"] } } },
          { name: "charger_authorized", selector: { entity: { domain: ["binary_sensor", "input_boolean"] } } },
          { name: "charger_authorize", selector: { entity: { domain: "script" } } },
        ] },
        { type: "expandable", title: "Look", icon: "mdi:palette-outline", schema: [
          { name: "title", selector: { text: {} } }, { name: "index", selector: { text: {} } },
          { name: "hide_frame", selector: { boolean: {} } }, { name: "fill", selector: { boolean: {} } }, LINGO_FIELD,
        ] },
      ],
      computeLabel: labeler({
        lock: "Door lock", lock_name: "Lock name", alarm: "Alarm panel", alarm_name: "Alarm name",
        lockdown: "Lockdown switch", lockdown_name: "Lockdown name", alarm_modes: "Alarm modes to offer (none ticked = Home, Away, Night, Vacation)",
        charger_plate: "Last seen plate", charger_authorized: "Plate authorized sensor", charger_authorize: "Authorize script",
      }),
    };
  }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  getCardSize() { return 3; }
  defaultTitle() { return this.t("security"); }

  static get styles() {
    return `
    .row { display: grid; gap: 8px; }
    .st { position: relative; min-height: 86px; padding: 10px 10px 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); text-align: left; display: flex; flex-direction: column; justify-content: space-between; transition: background .2s, border-color .2s; }
    .st ha-icon { --mdc-icon-size: 26px; color: var(--mut); }
    .st .n { font-family: var(--fc); font-size: 17px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; margin-top: 6px; line-height: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st .s { font-family: var(--fm); font-size: 10.5px; letter-spacing: 1.5px; color: var(--mut); margin-top: 4px; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st.good ha-icon, .st.good .s { color: var(--ok); }
    .st.on { border-color: var(--gold); background: var(--gold-soft); } .st.on ha-icon, .st.on .s { color: var(--gold); }
    .st.bad { border-color: var(--alert); background: var(--alert-soft); } .st.bad ha-icon, .st.bad .s { color: var(--alert); }
    .st:active { transform: scale(0.98); }
    .plate { display: none; align-items: center; gap: 12px; padding: 10px 12px; margin-top: 10px; border: 1px solid rgba(240,164,58,0.55); background: var(--gold-soft); }
    .plate.show { display: flex; }
    .plate ha-icon { --mdc-icon-size: 28px; color: var(--gold); flex: none; }
    .plate .tx { flex: 1; min-width: 0; }
    .plate .pn { font-family: var(--fm); font-size: 17px; letter-spacing: 3px; border: 1px solid var(--line2); padding: 1px 8px; display: inline-block; margin-top: 3px; background: rgba(0,0,0,0.3); }
    .plate button { flex: none; height: 44px; padding: 0 14px; background: var(--gold); color: #1a1206; font-family: var(--fc); font-weight: 600; font-size: 15px; letter-spacing: 2px; text-transform: uppercase; }
    `;
  }

  render() {
    var c = this._config, n = (c.lock ? 1 : 0) + (c.alarm ? 1 : 0) + (c.lockdown ? 1 : 0);
    function tile(id, name, icon) {
      return '<button class="st" id="' + id + '"><ha-icon id="' + id + '-i" icon="' + icon + '"></ha-icon><div><div class="n">' + esc(name) + '</div><div class="s" id="' + id + '-s">—</div></div></button>';
    }
    if (!n && !c.charger_plate) return '<div class="empty">Pick a lock, alarm or lockdown switch</div>';
    return (
      '<div class="row" style="grid-template-columns:repeat(' + Math.max(1, n) + ',1fr)">' +
      (c.lock ? tile("lk", c.lock_name || this.t("entrance"), "mdi:lock") : "") +
      (c.alarm ? tile("al", c.alarm_name || this.t("alarm"), "mdi:shield-home") : "") +
      (c.lockdown ? tile("ld", c.lockdown_name || this.t("lockdown"), "mdi:shield-home-outline") : "") +
      "</div>" +
      (c.charger_plate ? '<div class="plate" id="plate"><ha-icon icon="mdi:ev-station"></ha-icon><div class="tx"><div class="lbl">' + esc(this.t("porter_unknown")) + '</div><span class="pn" id="pn">—</span></div><button id="pb">' + esc(this.t("connect")) + "</button></div>" : "")
    );
  }

  wire() {
    var self = this, c = this._config;
    if (c.lock) this.press(this.$("lk"), { tap: function () { self.openSheet("lock"); }, hold: function () { self.moreInfo(c.lock); } });
    if (c.alarm) this.press(this.$("al"), { tap: function () { self.openSheet("alarm"); }, hold: function () { self.moreInfo(c.alarm); } });
    if (c.lockdown)
      this.press(this.$("ld"), {
        tap: function () {
          var on = (self.st(c.lockdown) || {}).state === "on";
          self.confirm({ title: self.t(on ? "disengage_q" : "engage_q"), text: self.t(on ? "disengage_d" : "engage_d"), yes: self.t(on ? "disengage" : "engage") }, function () {
            self.call("homeassistant", on ? "turn_off" : "turn_on", { entity_id: c.lockdown });
          });
        },
        hold: function () { self.moreInfo(c.lockdown); },
      });
    if (c.charger_plate)
      this.$("pb").addEventListener("click", function () {
        var plate = (self.st(c.charger_plate) || {}).state || "";
        self.confirm({ title: self.t("connect_q", { plate: plate }), text: self.t("connect_d"), yes: self.t("connect") }, function () {
          if (c.charger_authorize) self.call("script", "turn_on", { entity_id: c.charger_authorize });
          self.toast(self.t("porter_connected"));
        });
      });
  }

  lockInfo(l) {
    var s = bad(l) ? "offline" : l.state;
    var m = {
      locked: ["locked", "good", "mdi:lock"], unlocked: ["unlocked", "bad", "mdi:lock-open-variant"], open: ["open", "bad", "mdi:door-open"],
      opening: ["opening", "bad", "mdi:door-open"], locking: ["locking", "on", "mdi:lock-clock"], unlocking: ["unlocking", "on", "mdi:lock-clock"],
      jammed: ["jammed", "bad blink", "mdi:lock-alert"], offline: ["no_signal", "", "mdi:lock-off"],
    }[s] || [s, "", "mdi:lock"];
    return [this.t(m[0]), m[1], m[2]];
  }
  alarmInfo(a) {
    var s = bad(a) ? "offline" : a.state;
    var mode = { armed_away: "away", armed_home: "home", armed_night: "night", armed_vacation: "vacation", armed_custom_bypass: "custom" }[s];
    if (mode) return [this.t("armed") + " · " + mode, "good", { away: "mdi:shield-lock", home: "mdi:shield-home", night: "mdi:shield-moon", vacation: "mdi:shield-airplane", custom: "mdi:shield-check" }[mode]];
    var m = {
      disarmed: ["disarmed", "", "mdi:shield-off-outline"], arming: ["arming", "on", "mdi:shield-sync"], pending: ["arming", "on", "mdi:shield-sync"],
      disarming: ["disarming", "on", "mdi:shield-sync"], triggered: ["triggered", "bad blink", "mdi:alarm-light"], offline: ["no_signal", "", "mdi:shield-alert"],
    }[s] || [s, "", "mdi:shield"];
    return [this.t(m[0]), m[1], m[2]];
  }

  update() {
    var c = this._config, alerts = 0;
    if (c.lock) {
      var li = this.lockInfo(this.st(c.lock));
      this.$("lk").className = "st " + li[1];
      this.$("lk-s").textContent = li[0];
      this.$("lk-i").setAttribute("icon", li[2]);
      if (/bad/.test(li[1])) alerts++;
    }
    if (c.alarm) {
      var ai = this.alarmInfo(this.st(c.alarm));
      this.$("al").className = "st " + ai[1];
      this.$("al-s").textContent = ai[0];
      this.$("al-i").setAttribute("icon", ai[2]);
      if (/bad/.test(ai[1])) alerts++;
    }
    if (c.lockdown) {
      var ld = this.st(c.lockdown), on = ld && ld.state === "on";
      this.$("ld").className = "st " + (on ? "bad" : "");
      this.$("ld-s").textContent = bad(ld) ? this.t("no_signal") : this.t(on ? "lockdown_on" : "lockdown_off");
      this.$("ld-i").setAttribute("icon", on ? "mdi:shield-home" : "mdi:shield-home-outline");
    }
    this.setMeta(alerts ? this.t("threats") + " · " + alerts : this.t("no_threats"), alerts ? "bad" : "good");
    if (c.charger_plate) {
      var auth = this.st(c.charger_authorized), pl = this.st(c.charger_plate);
      var plate = pl ? String(pl.state || "") : "";
      var show = (!c.charger_authorized || (auth && auth.state === "off")) && plate && ["unknown", "unavailable", "none"].indexOf(plate.toLowerCase()) < 0;
      this.$("plate").classList.toggle("show", !!show);
      this.$("pn").textContent = plate;
    }
  }

  // ───── sheets ─────
  sheet(kind) {
    var c = this._config, id = kind === "lock" ? c.lock : c.alarm, st = this.st(id);
    var info = kind === "lock" ? this.lockInfo(st) : this.alarmInfo(st);
    var cls = /bad/.test(info[1]) ? "bad" : /good/.test(info[1]) ? "good" : /on/.test(info[1]) ? "on" : "";
    var who = st && (st.attributes.changed_by || st.attributes.last_changed_by);
    var meta = st ? this.t("changed", { ago: ago(st.last_changed) }) + (who ? " · " + this.t("by", { who: who }) : "") : this.t("no_signal");
    var body = "";
    if (kind === "lock") {
      var f = st ? st.attributes.supported_features || 0 : 0, locked = st && st.state === "locked";
      body =
        '<div class="acts">' +
        '<button class="ab' + (locked ? " cur" : "") + '" data-a="lock"><ha-icon icon="mdi:lock"></ha-icon><span class="t">' + esc(this.t("lock_action")) + "<small>" + esc(this.t("tap_lock")) + "</small></span></button>" +
        '<button class="ab warn" data-hold="unlock"><ha-icon icon="mdi:lock-open-variant"></ha-icon><span class="t">' + esc(this.t("unlock_action")) + "<small>" + esc(this.t("hold_unlock")) + '</small></span><i class="hb"></i></button>' +
        (f & 1 ? '<button class="ab warn wide" data-hold="open"><ha-icon icon="mdi:door-open"></ha-icon><span class="t">' + esc(this.t("open_action")) + "<small>" + esc(this.t("hold_open")) + '</small></span><i class="hb"></i></button>' : "") +
        "</div>";
    } else {
      var a = st ? st.attributes : {}, sf = a.supported_features != null ? a.supported_features : 63, s0 = st ? st.state : "";
      var needCode = !!a.code_format, armCode = needCode && a.code_arm_required !== false, want = c.alarm_modes && c.alarm_modes.length ? c.alarm_modes : DsSecurity.defaults.alarm_modes;
      var pre = this.t("arm_prefix");
      var modes = [
        [1, "home", "armed_home", "alarm_arm_home", "mdi:home", "perimeter only"],
        [2, "away", "armed_away", "alarm_arm_away", "mdi:lock", "everyone out"],
        [4, "night", "armed_night", "alarm_arm_night", "mdi:weather-night", "sleep mode"],
        [16, "custom", "armed_custom_bypass", "alarm_arm_custom_bypass", "mdi:shield", "custom zones"],
        [32, "vacation", "armed_vacation", "alarm_arm_vacation", "mdi:airplane", "long absence"],
      ].filter(function (m) { return (sf & m[0]) && want.indexOf(m[1]) >= 0; });
      body =
        (needCode
          ? '<div class="code"><div class="disp empty" id="code">' + esc(this.t("enter_code")) + '</div><div class="keys">' +
            ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clr", "0", "del"].map(function (k) {
              return '<button data-k="' + k + '"' + (k.length > 1 ? ' class="fn"' : "") + ">" + (k === "clr" ? "CLR" : k === "del" ? '<ha-icon icon="mdi:backspace-outline"></ha-icon>' : k) + "</button>";
            }).join("") + "</div></div>"
          : "") +
        '<div class="acts">' +
        modes.map(function (m) {
          return '<button class="ab' + (s0 === m[2] ? " cur" : "") + '" data-arm="' + m[3] + '" data-code="' + (armCode ? 1 : 0) + '" data-label="' + esc(pre + " · " + m[1]) + '"><ha-icon icon="' + m[4] + '"></ha-icon><span class="t">' + esc(pre + " · " + m[1]) + "<small>" + m[5] + "</small></span></button>";
        }).join("") +
        '<button class="ab warn' + (modes.length % 2 ? "" : " wide") + (s0 === "disarmed" ? " cur" : "") + '" data-arm="alarm_disarm" data-code="' + (needCode ? 1 : 0) + '" data-label="' + esc(this.t("disarm_action")) + '"><ha-icon icon="mdi:shield-off-outline"></ha-icon><span class="t">' + esc(this.t("disarm_action")) + "<small>disarm</small></span></button>" +
        "</div>";
    }
    var html =
      '<div class="lbl">' + esc(this.t(kind === "lock" ? "entrance_sheet" : "alarm_sheet")) + "</div>" +
      '<div class="sh-top"><div class="sh-ico ' + cls + '"><ha-icon icon="' + info[2] + '"></ha-icon></div>' +
      '<div><div class="sh-n">' + esc(kind === "lock" ? c.lock_name || this.t("entrance") : c.alarm_name || this.t("alarm")) + '</div><div class="sh-s ' + cls + '">' + esc(info[0]) + "</div></div></div>" +
      '<div class="sh-meta">' + esc(meta) + "</div>" + body +
      '<div class="sh-foot"><button data-details>' + esc(this.t("details")) + "</button><button data-sheet-close>" + esc(this.t("close")) + "</button></div>";
    return { html: html, key: kind + "|" + (st ? st.state + st.last_changed : "") };
  }

  wireSheet(kind, box) {
    var self = this, c = this._config, id = kind === "lock" ? c.lock : c.alarm;
    this._code = this._code || "";
    function q(sel) { return Array.prototype.slice.call(box.querySelectorAll(sel)); }
    q("[data-details]").forEach(function (b) { b.addEventListener("click", function () { if (self.fresh()) return; self.closeSheet(); self.moreInfo(id); }); });
    q("[data-a]").forEach(function (b) {
      b.addEventListener("click", function () { if (self.fresh()) return; self.call("lock", "lock", { entity_id: id }); self.toast(self.t("order_sent") + " · " + self.t("lock_action")); });
    });
    q("[data-hold]").forEach(function (b) {
      var act = b.getAttribute("data-hold");
      self.holdButton(b, function () {
        self.call("lock", act, { entity_id: id });
        self.toast(self.t("order_sent") + " · " + self.t(act === "open" ? "open_action" : "unlock_action"));
      });
    });
    function showCode() {
      var d = box.querySelector("#code");
      if (!d) return;
      d.className = "disp" + (self._code ? "" : " empty");
      d.textContent = self._code ? self._code.replace(/./g, "●") : self.t("enter_code");
    }
    showCode();
    q("[data-k]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (self.fresh()) return;
        var k = b.getAttribute("data-k");
        if (k === "clr") self._code = "";
        else if (k === "del") self._code = self._code.slice(0, -1);
        else if (self._code.length < 12) self._code += k;
        showCode();
      });
    });
    q("[data-arm]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (self.fresh()) return;
        var data = { entity_id: id };
        if (b.getAttribute("data-code") === "1") {
          if (!self._code) { self.toast(self.t("enter_code_first")); return; }
          data.code = self._code;
        } else if (self._code) data.code = self._code;
        self.call("alarm_control_panel", b.getAttribute("data-arm"), data);
        self._code = "";
        showCode();
        self.toast(self.t("order_sent") + " · " + b.getAttribute("data-label"));
      });
    });
  }
  closeSheet() { this._code = ""; super.closeSheet(); }
}

defineCard("ds-security", DsSecurity, { name: "DS · Odradek (security)", description: "Lock, alarm and lockdown tiles with themed control sheets and an optional guest-charger banner." });
