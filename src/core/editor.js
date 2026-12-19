// Visual editor for cards with a list of items that themselves contain lists
// (tiles → menu buttons, rooms → buttons). Home Assistant only shows one form dialog
// at a time, so instead of a dialog per item each item is an expandable panel right in
// the card editor; its inner lists (buttons…) then open a single dialog as usual.

function fieldsToSchema(fields) {
  return Object.keys(fields).map(function (k) {
    var f = fields[k];
    return { name: k, required: !!f.required, selector: f.selector };
  });
}

function fire(el, type, detail) {
  var ev = new Event(type, { bubbles: true, composed: true });
  ev.detail = detail;
  el.dispatchEvent(ev);
}

var CSS = `
  :host { display: block; }
  .top { margin-bottom: 12px; }
  .list-label { font-weight: 500; margin: 18px 0 8px; color: var(--primary-text-color); }
  .hint { font-size: 12px; color: var(--secondary-text-color); margin: -4px 0 10px; }
  ha-expansion-panel { display: block; margin-bottom: 8px; --expansion-panel-summary-padding: 0 12px; border-radius: 8px; }
  .item-body { padding: 8px 12px 12px; }
  .tools { display: flex; gap: 6px; justify-content: flex-end; margin-top: 10px; flex-wrap: wrap; }
  .tools button, .add {
    font: inherit; font-size: 13px; padding: 6px 12px; border-radius: 6px; cursor: pointer;
    border: 1px solid var(--divider-color, #ccc); background: var(--card-background-color, #fff); color: var(--primary-text-color);
  }
  .tools button.del { color: var(--error-color, #db4437); }
  .add { color: var(--primary-color); border-color: var(--primary-color); margin-top: 4px; }
`;

export function makeListEditor(tag, o) {
  // o: { listKey, listLabel, hint, itemFields, itemTitle(item, i), newItem(hass), topSchema, computeLabel }
  if (customElements.get(tag)) return;
  var itemSchema = fieldsToSchema(o.itemFields);
  var itemLabel = function (s) { return (o.itemFields[s.name] && o.itemFields[s.name].label) || s.name; };

  class ListEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._open = {};
    }
    setConfig(config) {
      var prevLen = this._config ? (this._config[o.listKey] || []).length : -1;
      this._config = Object.assign({}, config);
      if (!this._built || prevLen !== (this._config[o.listKey] || []).length) this._build();
      else this._refresh();
    }
    set hass(h) {
      this._hass = h;
      Array.prototype.forEach.call(this.shadowRoot.querySelectorAll("ha-form"), function (f) { f.hass = h; });
    }
    _items() { return (this._config[o.listKey] || []).slice(); }
    _emit(cfg) {
      this._config = cfg;
      fire(this, "config-changed", { config: cfg });
    }
    _setItems(items) {
      var cfg = Object.assign({}, this._config);
      cfg[o.listKey] = items;
      this._emit(cfg);
      this._build();
    }
    _build() {
      var self = this, root = this.shadowRoot, items = this._items();
      this._built = true;
      root.innerHTML = "<style>" + CSS + "</style>";

      var top = document.createElement("ha-form");
      top.className = "top";
      top.hass = this._hass;
      top.schema = o.topSchema;
      top.data = this._config;
      top.computeLabel = o.computeLabel;
      top.addEventListener("value-changed", function (e) {
        e.stopPropagation();
        var v = Object.assign({}, e.detail.value);
        v[o.listKey] = self._items();
        self._emit(v);
      });

      var lab = document.createElement("div");
      lab.className = "list-label";
      lab.textContent = o.listLabel;
      root.appendChild(lab);
      if (o.hint) {
        var hint = document.createElement("div");
        hint.className = "hint";
        hint.textContent = o.hint;
        root.appendChild(hint);
      }

      items.forEach(function (item, i) {
        var p = document.createElement("ha-expansion-panel");
        p.outlined = true;
        p.header = o.itemTitle(item, i, self._hass);
        p.expanded = !!self._open[i];
        p.addEventListener("expanded-changed", function (e) { self._open[i] = e.detail.expanded; });
        var body = document.createElement("div");
        body.className = "item-body";
        var f = document.createElement("ha-form");
        f.hass = self._hass;
        f.schema = itemSchema;
        f.data = item;
        f.computeLabel = itemLabel;
        f.setAttribute("data-i", i);
        f.addEventListener("value-changed", function (e) {
          e.stopPropagation();
          var list = self._items();
          list[i] = e.detail.value;
          var cfg = Object.assign({}, self._config);
          cfg[o.listKey] = list;
          self._emit(cfg);
          p.header = o.itemTitle(list[i], i, self._hass);
        });
        body.appendChild(f);
        var tools = document.createElement("div");
        tools.className = "tools";
        [["↑ Move up", -1], ["↓ Move down", 1], ["Duplicate", "dup"], ["Remove", "del"]].forEach(function (t) {
          var b = document.createElement("button");
          b.textContent = t[0];
          if (t[1] === "del") b.className = "del";
          b.addEventListener("click", function () {
            var list = self._items();
            if (t[1] === "del") { list.splice(i, 1); self._open = {}; }
            else if (t[1] === "dup") { list.splice(i + 1, 0, JSON.parse(JSON.stringify(list[i]))); }
            else {
              var j = i + t[1];
              if (j < 0 || j >= list.length) return;
              var x = list[i]; list[i] = list[j]; list[j] = x;
              var oi = self._open[i]; self._open[i] = self._open[j]; self._open[j] = oi;
            }
            self._setItems(list);
          });
          tools.appendChild(b);
        });
        body.appendChild(tools);
        p.appendChild(body);
        root.appendChild(p);
      });

      var add = document.createElement("button");
      add.className = "add";
      add.textContent = "+ Add " + (o.itemNoun || "item");
      add.addEventListener("click", function () {
        var list = self._items();
        list.push(o.newItem ? o.newItem(self._hass) : {});
        self._open[list.length - 1] = true;
        self._setItems(list);
      });
      root.appendChild(add);
      root.appendChild(top);
      // Card options go first, the list after.
      root.insertBefore(top, lab);
    }
    _refresh() {
      var self = this, items = this._items();
      Array.prototype.forEach.call(this.shadowRoot.querySelectorAll("ha-form"), function (f) {
        if (f.classList.contains("top")) f.data = self._config;
        else f.data = items[+f.getAttribute("data-i")] || {};
      });
    }
  }
  customElements.define(tag, ListEditor);
}
