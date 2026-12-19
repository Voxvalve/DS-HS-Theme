// Prints every card's options (from its editor schema + defaults) as JSON. Used to write docs/cards.md.
import fs from "node:fs";
import vm from "node:vm";
const reg = {};
class HTMLElement { attachShadow() { return {}; } }
const ctx = {
  HTMLElement, console: { log() {}, info() {}, warn() {}, error() {} }, setTimeout, clearTimeout, setInterval, clearInterval,
  addEventListener() {}, requestAnimationFrame(f) { return 0; },
  customElements: { define: (n, c) => (reg[n] = c), get: (n) => reg[n] },
  document: { head: { appendChild() {} }, createElement: () => ({ setAttribute() {}, appendChild() {} }), getElementById: () => null, addEventListener() {} },
};
ctx.window = ctx; ctx.window.customCards = [];
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../dist/ds-hs-theme.js", import.meta.url), "utf8"), ctx);
function walk(schema, out, label) {
  for (const s of schema) {
    if (s.schema) walk(s.schema, out, label);
    else if (s.name) {
      const sel = s.selector ? Object.keys(s.selector)[0] : "";
      let type = sel;
      if (sel === "entity" && s.selector.entity && s.selector.entity.domain) type = "entity (" + [].concat(s.selector.entity.domain).join("/") + ")";
      if (sel === "select") type = "select: " + s.selector.select.options.map((o) => (o.value !== undefined ? o.value : o)).join(" / ");
      if (sel === "object") type = s.selector.object.multiple ? "list" : "object";
      const fields = s.selector && s.selector.object && s.selector.object.fields;
      out.push({ name: s.name, type, required: !!s.required, label: label(s), fields: fields ? Object.entries(fields).map(([k, v]) => k + (v.required ? "*" : "") + " – " + v.label) : null });
    }
  }
}
const res = {};
for (const [tag, cls] of Object.entries(reg)) {
  const meta = ctx.window.customCards.find((c) => c.type === tag) || {};
  const form = cls.getConfigForm ? cls.getConfigForm() : null;
  const opts = [];
  if (form) walk(form.schema, opts, form.computeLabel || ((s) => s.name));
  res[tag] = { name: meta.name, description: meta.description, defaults: cls.defaults || {}, options: opts };
}
console.log(JSON.stringify(res, null, 1));
