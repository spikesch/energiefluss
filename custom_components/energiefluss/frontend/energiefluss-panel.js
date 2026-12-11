import { i as m, U as _, E as u, C as f, g as w, A as h, b as o, a as x, n as y, r as d } from "./energiefluss-shared-C1arw9WO.js";
/*! Wattrio Energiefluss – Copyright (C) 2026 spikesch – GPL-3.0-or-later with additional terms (section 7 b, see ADDITIONAL-TERMS.md) – Based on Wattrio Energiefluss by spikesch – https://github.com/spikesch/energiefluss */
var b = Object.defineProperty, n = (l, s, t, e) => {
  for (var i = void 0, r = l.length - 1, g; r >= 0; r--)
    (g = l[r]) && (i = g(s, t, i) || i);
  return i && b(s, t, i), i;
};
const v = "Wattrio Energiefluss", C = { glass: "energiefluss-glass-card", classic: "energiefluss-card" }, c = "wattrio-energy-graph-card", E = /wattrio-energy-graph[^/]*\.js/, k = "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z";
function L(l) {
  const s = (t) => {
    const e = l[t];
    return Array.isArray(e) ? e.length > 0 : !!e;
  };
  return ["solar_strings", "solar_total", "grid_power", "grid_import_power", "grid_export_power", "batteries", "home_power"].some(s);
}
const p = class p extends m {
  constructor() {
    super(...arguments), this.narrow = !1, this._instances = [], this._loaded = !1, this._look = "glass", this._view = "card", this._options = {}, this._onUpdated = (s) => {
      const t = s.detail?.entry_id;
      t && t === this._entryId && this._select(t, !1);
    }, this._onEdit = (s) => {
      this.renderRoot.querySelector("energiefluss-editor")?.focusTarget?.(s.detail);
    }, this._onClose = () => {
      this._view === "settings" && this._toggleView();
    };
  }
  connectedCallback() {
    super.connectedCallback(), window.addEventListener(_, this._onUpdated), this.addEventListener(u, this._onEdit), this.addEventListener(f, this._onClose);
  }
  disconnectedCallback() {
    window.removeEventListener(_, this._onUpdated), this.removeEventListener(u, this._onEdit), this.removeEventListener(f, this._onClose), super.disconnectedCallback();
  }
  async firstUpdated() {
    if (!this.hass) return;
    this._instances = await this.hass.callWS({ type: "energiefluss/instances" });
    const s = new URLSearchParams(location.search).get("entry"), t = (this._instances.find((e) => e.entry_id === s) ?? this._instances[0])?.entry_id;
    t && await this._select(t, !0), this._loaded = !0;
  }
  async _select(s, t) {
    const e = await this.hass.callWS({ type: "energiefluss/get_options", entry_id: s });
    this._options = e.options ?? {}, this._look = this._options.look === "classic" ? "classic" : "glass", t && (this._view = !L(this._options) || w(this._options) ? "settings" : "card"), this._entryId = s;
  }
  async _toggleView() {
    this._view === "settings" && this._entryId ? (await this._select(this._entryId, !1), this._view = "card") : this._view = "settings";
  }
  updated(s) {
    const t = this.renderRoot.querySelector("#card"), e = `${this._entryId}|${this._look}`;
    t && this._entryId && (t !== this._host || e !== this._cardKey) ? (this._host = t, this._cardKey = e, this._mountCard(t, this._entryId, this._look)) : s.has("hass") && this._card && (this._card.hass = this.hass);
    const i = this.renderRoot.querySelector("#graph");
    i && this._entryId && (i !== this._graphHost || this._entryId !== this._graphKey) ? (this._graphHost = i, this._graphKey = this._entryId, this._mountGraph(i, this._entryId)) : s.has("hass") && this._graph && (this._graph.hass = this.hass), this._card && (this._card.editMode = this._view === "settings", this._card.heading = this._view === "settings" ? void 0 : v);
  }
  async _mountCard(s, t, e) {
    const i = C[e];
    await customElements.whenDefined(i);
    const r = document.createElement(i);
    r.setConfig({ type: `custom:${i}`, entry_id: t }), r.hass = this.hass, r.editMode = this._view === "settings", r.heading = this._view === "settings" ? void 0 : v, s.replaceChildren(r), this._card = r;
  }
  /** The extension's module comes with the dashboards (a Lovelace resource), not
   *  with this page: when it is not loaded yet, load it from the resource list.
   *  Not installed: nothing is shown. */
  async _graphDefined() {
    if (customElements.get(c)) return !0;
    try {
      const t = (await this.hass.callWS({ type: "lovelace/resources" })).find((e) => E.test(e.url));
      return t ? (await import(
        /* @vite-ignore */
        t.url
      ), !!customElements.get(c)) : !1;
    } catch {
      return !1;
    }
  }
  async _mountGraph(s, t) {
    if (!await this._graphDefined() || s !== this._graphHost) return;
    const e = document.createElement(c);
    e.setConfig({ theme: "wattrio", wattrio_entry_id: t }), e.hass = this.hass, s.replaceChildren(e), this._graph = e;
  }
  render() {
    const s = this._view === "settings", t = o`<div class="controls">
      ${this.narrow ? o`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : h}
      ${this._entryId && !s && this.hass?.user?.is_admin !== !1 ? o`<button class="gear" data-tip="Einstellungen" aria-label="Einstellungen" @click=${() => void this._toggleView()}>
            <svg viewBox="0 0 24 24"><path d=${k} /></svg>
          </button>` : h}
      ${this._instances.length > 1 ? o`<select @change=${(e) => void this._select(e.target.value, !0)}>
            ${this._instances.map(
      (e) => o`<option value=${e.entry_id} ?selected=${e.entry_id === this._entryId}>${e.title}</option>`
    )}
          </select>` : h}
    </div>`;
    return this._loaded ? this._entryId ? s ? o`
      <div class="content ${this.narrow ? "narrow" : ""}">
        <div class="preview-col">
          ${t}
          <div id="card"></div>
          <p class="tip">Tipp: Klick auf ein Feld der Grafik öffnet rechts seine Einstellung.</p>
        </div>
        <energiefluss-editor .hass=${this.hass} .entryId=${this._entryId} closable></energiefluss-editor>
      </div>
    ` : o`<div class="view">${t}<div id="card"></div><div id="graph"></div></div>` : o`<div class="view">${t}<div class="empty">
        Noch keine Anlage angelegt. Unter Einstellungen → Geräte &amp; Dienste → Integration hinzufügen →
        „Wattrio“ eine Anlage anlegen.
      </div></div>` : o`<div class="view">${t}<div class="empty">Lade Wattrio …</div></div>`;
  }
};
p.styles = x`
    :host {
      display: block;
      min-height: 100vh;
      overflow-x: clip; /* not hidden: that would break position: sticky */
      background: var(--primary-background-color);
      color: var(--primary-text-color);
    }
    /* the controls float over the card's top left corner */
    .controls {
      position: absolute;
      top: 22px;
      left: 22px;
      z-index: 3;
      display: flex;
      align-items: center;
      gap: 6px;
      color: #eaf6ff;
    }
    .controls ha-menu-button {
      --mdc-icon-button-size: 34px;
      border-radius: 50%;
      background: rgba(13, 42, 71, 0.55);
    }
    select {
      font: inherit;
      font-size: 13px;
      padding: 3px 8px;
      border-radius: 8px;
      max-width: 160px;
      background: rgba(13, 42, 71, 0.7);
      color: #eaf6ff;
      border: 1px solid rgba(160, 215, 255, 0.35);
    }
    /* a small glass gear; its name shows on hover */
    .gear {
      position: relative;
      width: 30px;
      height: 30px;
      padding: 0;
      border-radius: 50%;
      border: 1px solid rgba(160, 215, 255, 0.35);
      background: rgba(13, 42, 71, 0.55);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 2px 6px rgba(0, 10, 25, 0.35);
      backdrop-filter: blur(4px);
      cursor: pointer;
      opacity: 0.7;
      transition: opacity 0.15s;
    }
    .gear:hover,
    .gear:focus-visible {
      opacity: 1;
    }
    .gear svg {
      width: 18px;
      height: 18px;
      display: block;
      margin: auto;
      fill: #eaf6ff;
    }
    .gear::after {
      content: attr(data-tip);
      position: absolute;
      left: calc(100% + 8px);
      top: 50%;
      transform: translateY(-50%);
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(13, 42, 71, 0.9);
      color: #eaf6ff;
      font-size: 12px;
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s;
    }
    .gear:hover::after,
    .gear:focus-visible::after {
      opacity: 1;
    }
    .view {
      position: relative;
      padding: 16px;
      max-width: 1500px;
      margin: 0 auto;
    }
    #graph:not(:empty) {
      margin-top: 16px;
    }
    .content {
      display: grid;
      grid-template-columns: minmax(0, 3fr) minmax(340px, 2fr);
      gap: 16px;
      padding: 16px;
      max-width: 1500px;
      margin: 0 auto;
    }
    .content.narrow {
      grid-template-columns: minmax(0, 1fr);
      padding: 8px;
    }
    .tip {
      margin: 6px 4px 0;
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }
    .preview-col {
      position: sticky;
      top: 16px;
      align-self: start;
    }
    .content.narrow .preview-col {
      position: relative;
    }
    /* beside the editor the card starts right at the column's edge */
    .preview-col .controls {
      top: 6px;
      left: 6px;
    }
    energiefluss-editor {
      --ef-actions-bg: var(--primary-background-color);
    }
    .empty {
      padding: 32px;
      text-align: center;
      color: var(--secondary-text-color);
    }
  `;
let a = p;
n([
  y({ attribute: !1 })
], a.prototype, "hass");
n([
  y({ type: Boolean })
], a.prototype, "narrow");
n([
  d()
], a.prototype, "_instances");
n([
  d()
], a.prototype, "_entryId");
n([
  d()
], a.prototype, "_loaded");
n([
  d()
], a.prototype, "_look");
n([
  d()
], a.prototype, "_view");
customElements.get("energiefluss-panel") || customElements.define("energiefluss-panel", a);
export {
  a as EnergieflussPanel
};
