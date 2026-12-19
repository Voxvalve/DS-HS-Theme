// Shared look. Every colour comes from a theme variable with a built-in fallback,
// so the cards look right even without the HA theme, and the theme can recolour them.

export const TOPO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260" fill="none" stroke="#9fd3de" stroke-opacity="0.08" stroke-width="1">' +
      '<path d="M-10 40 C60 10 120 70 190 45 S320 10 430 50"/><path d="M-10 62 C70 34 130 92 200 68 S330 34 430 74"/>' +
      '<path d="M-10 86 C80 60 140 116 210 92 S340 60 430 98"/><path d="M-10 112 C90 88 150 142 220 118 S350 88 430 124"/>' +
      '<path d="M-10 170 C50 150 110 196 180 176 S300 140 430 180"/><path d="M-10 196 C60 178 120 222 190 202 S310 168 430 206"/>' +
      '<path d="M-10 224 C70 206 130 250 200 230 S320 196 430 234"/>' +
      '<ellipse cx="320" cy="140" rx="38" ry="16"/><ellipse cx="320" cy="140" rx="22" ry="8"/><ellipse cx="80" cy="140" rx="26" ry="10"/>' +
      "</svg>"
  );

export const BASE_CSS = `
:host {
  display: block; height: 100%;
  --ice: var(--ds-ice, #9fd3de);
  --ice2: var(--ds-ice-dim, rgba(159, 211, 222, 0.45));
  --line: var(--ds-line, rgba(159, 211, 222, 0.16));
  --line2: var(--ds-line-strong, rgba(159, 211, 222, 0.32));
  --gold: var(--ds-gold, #f0a43a);
  --gold-soft: var(--ds-gold-soft, rgba(240, 164, 58, 0.18));
  --ok: var(--ds-ok, #7fd1a8);
  --ok-soft: var(--ds-ok-soft, rgba(127, 209, 168, 0.1));
  --alert: var(--ds-alert, #ff5a3c);
  --alert-soft: var(--ds-alert-soft, rgba(255, 90, 60, 0.12));
  --bg: var(--ds-bg, #0a0e11);
  --panel: var(--ds-panel, rgba(17, 24, 29, 0.9));
  --sheet: var(--ds-sheet, #111a1f);
  --txt: var(--ds-text, #dce6e8);
  --mut: var(--ds-muted, #7d8f95);
  --fs: var(--ds-font, "Strand Sans", "Barlow", "Segoe UI", Roboto, sans-serif);
  --fc: var(--ds-font-cond, "Strand Cond", "Barlow Condensed", "Arial Narrow", sans-serif);
  --fm: var(--ds-font-mono, "Strand Mono", "IBM Plex Mono", "Courier New", monospace);
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
ha-icon { display: inline-flex; }

.ds {
  position: relative; height: 100%; min-height: 0; display: flex; flex-direction: column;
  background: var(--panel); border: 1px solid var(--line); padding: 12px 14px 14px;
  color: var(--txt); font-family: var(--fs); font-size: 14px;
  -webkit-user-select: none; user-select: none;
}
.ds::before { content: ""; position: absolute; top: -1px; left: -1px; width: 28px; height: 2px; background: var(--ice); }
.ds::after { content: ""; position: absolute; top: 7px; right: 7px; width: 9px; height: 9px; border-top: 1px solid var(--line2); border-right: 1px solid var(--line2); pointer-events: none; }
.ds.noframe { background: transparent; border-color: transparent; padding: 0; }
.ds.noframe::before, .ds.noframe::after { display: none; }
.ds.noframe.bare { background: var(--bg); padding: 12px; }

.ph { display: flex; align-items: center; gap: 10px; min-height: 22px; flex: none; margin-bottom: 10px; }
.ph .idx { font-family: var(--fm); font-size: 10px; color: var(--mut); letter-spacing: 2px; border: 1px solid var(--line2); padding: 1px 5px; }
.ph .n { font-family: var(--fc); font-size: 19px; font-weight: 600; letter-spacing: 4px; text-transform: uppercase; white-space: nowrap; }
.ph .ln { flex: 1; height: 1px; min-width: 12px; background: repeating-linear-gradient(90deg, var(--line2) 0 3px, transparent 3px 7px); }
.ph .meta { font-family: var(--fm); font-size: 10.5px; letter-spacing: 2px; color: var(--mut); text-transform: uppercase; white-space: nowrap; }
.ph .meta.bad { color: var(--alert); } .ph .meta.good { color: var(--ok); } .ph .meta.warn { color: var(--gold); }
.ph .btn { font-family: var(--fm); font-size: 10.5px; letter-spacing: 2px; color: var(--ice); border: 1px solid var(--line2); padding: 3px 8px; text-transform: uppercase; }
.ph .btn:active { background: var(--ice); color: var(--bg); }

.lbl { font-family: var(--fm); font-size: 10px; letter-spacing: 2.2px; color: var(--mut); text-transform: uppercase; }
.chip { font-family: var(--fm); font-size: 11px; letter-spacing: 1.5px; padding: 3px 8px; background: rgba(5, 8, 10, 0.72); border: 1px solid var(--line); color: var(--txt); display: inline-flex; align-items: center; gap: 5px; }
.chip ha-icon { --mdc-icon-size: 13px; color: var(--ice); }

.empty { flex: 1; display: flex; align-items: center; justify-content: center; font-family: var(--fm); font-size: 11px; letter-spacing: 3px; color: var(--mut); text-transform: uppercase; padding: 16px; text-align: center; }

/* toast */
.toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 120; background: var(--sheet); border: 1px solid var(--ice); color: var(--ice);
  font-family: var(--fm); font-size: 12px; letter-spacing: 1.5px; padding: 9px 14px; opacity: 0; transition: opacity .25s; pointer-events: none; white-space: nowrap; text-transform: uppercase; }
.toast.show { opacity: 1; }
.toast.up { bottom: auto; top: calc(16px + env(safe-area-inset-top)); }

/* confirm dialog */
.modal { position: fixed; inset: 0; z-index: 110; display: none; align-items: center; justify-content: center; padding: 24px; background: rgba(4, 6, 8, 0.72);
  font-family: var(--fs); color: var(--txt); -webkit-user-select: none; user-select: none; }
.modal.show { display: flex; }
.mbox { width: 100%; max-width: 380px; background: var(--sheet); border: 1px solid var(--line2); padding: 18px 16px 16px; position: relative; }
.mbox::before { content: ""; position: absolute; left: -1px; top: -1px; width: 40px; height: 2px; background: var(--gold); }
.mbox .q { font-family: var(--fc); font-size: 22px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; line-height: 1.15; margin-top: 6px; }
.mbox .d { font-size: 14px; color: var(--mut); margin-top: 6px; }
.mbtn { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 18px; }
.mbtn button { height: 48px; font-family: var(--fc); font-size: 16px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; border: 1px solid var(--line2); color: var(--txt); }
.mbtn .yes { background: var(--gold); color: #1a1206; border-color: var(--gold); }

/* bottom sheet */
.sheet { position: fixed; inset: 0; z-index: 100; display: none; align-items: flex-end; justify-content: center; background: rgba(4, 6, 8, 0.72);
  font-family: var(--fs); color: var(--txt); -webkit-user-select: none; user-select: none; }
.sheet.show { display: flex; }
.sbox { width: 100%; max-width: 460px; max-height: 92%; overflow-y: auto; background: var(--sheet) url("${TOPO}") 0 0 / 420px 260px; border: 1px solid var(--line2); border-bottom: 0;
  padding: 16px 16px calc(18px + env(safe-area-inset-bottom)); position: relative; animation: rise .22s ease-out; }
@keyframes rise { from { transform: translateY(40px); opacity: 0; } to { transform: none; opacity: 1; } }
.sbox::before { content: ""; position: absolute; left: -1px; top: -1px; width: 48px; height: 2px; background: var(--ice); }
.sbox .grab { width: 40px; height: 3px; background: var(--line2); margin: -4px auto 12px; }
.sh-top { display: flex; align-items: center; gap: 14px; margin-top: 10px; }
.sh-ico { width: 58px; height: 58px; flex: none; border-radius: 50%; border: 1px solid var(--line2); display: flex; align-items: center; justify-content: center; color: var(--mut); }
.sh-ico ha-icon { --mdc-icon-size: 30px; }
.sh-ico.good { color: var(--ok); border-color: var(--ok); } .sh-ico.on { color: var(--gold); border-color: var(--gold); } .sh-ico.bad { color: var(--alert); border-color: var(--alert); }
.sh-n { font-family: var(--fc); font-size: 28px; font-weight: 600; letter-spacing: 4px; text-transform: uppercase; line-height: 1; }
.sh-s { font-family: var(--fm); font-size: 12px; letter-spacing: 2px; text-transform: uppercase; margin-top: 6px; color: var(--mut); }
.sh-s.good { color: var(--ok); } .sh-s.on { color: var(--gold); } .sh-s.bad { color: var(--alert); }
.sh-meta { font-size: 13px; color: var(--mut); margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--line2); }
.acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
.ab { position: relative; overflow: hidden; height: 64px; border: 1px solid var(--line2); background: rgba(10, 14, 17, 0.6); display: flex; align-items: center; gap: 10px; padding: 0 14px; text-align: left; color: var(--txt); }
.ab ha-icon { --mdc-icon-size: 24px; color: var(--ice); flex: none; }
.ab .t { font-family: var(--fc); font-size: 17px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; line-height: 1.05; }
.ab .t small { display: block; font-family: var(--fm); font-size: 9.5px; letter-spacing: 1.5px; color: var(--mut); font-weight: 400; margin-top: 3px; }
.ab:active { background: rgba(159, 211, 222, 0.15); }
.ab.cur { border-color: var(--ok); background: var(--ok-soft); } .ab.cur ha-icon { color: var(--ok); }
.ab.warn ha-icon, .ab.accent ha-icon { color: var(--gold); }
.ab.warn { border-left: 2px solid var(--gold); }
.ab .t { min-width: 0; overflow: hidden; }
.ab .t small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ab.wide { grid-column: 1 / -1; }
.ab .hb { position: absolute; left: 0; bottom: 0; height: 3px; width: 0; background: var(--gold); }
.ab.holding .hb { width: 100%; transition: width .9s linear; }
.ab.holding { border-color: var(--gold); }
.code { margin-top: 14px; }
.code .disp { height: 44px; border: 1px solid var(--line2); background: rgba(0, 0, 0, 0.35); display: flex; align-items: center; justify-content: center; font-family: var(--fm); font-size: 22px; letter-spacing: 6px; color: var(--gold); }
.code .disp.empty { color: var(--mut); font-size: 11px; letter-spacing: 3px; }
.keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 8px; }
.keys button { height: 48px; border: 1px solid var(--line); background: rgba(10, 14, 17, 0.6); font-family: var(--fc); font-size: 22px; font-weight: 500; color: var(--txt); display: flex; align-items: center; justify-content: center; }
.keys button ha-icon { --mdc-icon-size: 22px; }
.keys button:active { background: var(--ice); color: var(--bg); }
.keys button.fn { font-size: 12px; font-family: var(--fm); letter-spacing: 2px; color: var(--mut); }
.sh-foot { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 14px; }
.sh-foot button { height: 46px; border: 1px solid var(--line2); font-family: var(--fc); font-size: 15px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: var(--mut); }

@keyframes blink { 50% { opacity: 0.4; } }
.blink { animation: blink 1s steps(1) infinite; }
`;

export const OVERLAYS =
  '<div class="modal" id="ds-modal"><div class="mbox"><div class="lbl" id="ds-m-l"></div><div class="q" id="ds-m-q"></div><div class="d" id="ds-m-d"></div>' +
  '<div class="mbtn"><button id="ds-m-no"></button><button class="yes" id="ds-m-yes"></button></div></div></div>' +
  '<div class="sheet" id="ds-sheet"><div class="sbox" id="ds-sbox"></div></div>' +
  '<div class="toast" id="ds-toast"></div>';
