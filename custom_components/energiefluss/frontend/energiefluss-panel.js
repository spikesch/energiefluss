import { i as x, U as f, E as m, C as v, g as b, A as c, b as o, a as C, n as w, r as l } from "./energiefluss-shared-DtaWOYJw.js";
/*! Wattrio Energiefluss – Copyright (C) 2026 spikesch – GPL-3.0-or-later with additional terms (section 7 b, see ADDITIONAL-TERMS.md) – Based on Wattrio Energiefluss by spikesch – https://github.com/spikesch/energiefluss */
var E = Object.defineProperty, d = (h, e, t, s) => {
  for (var r = void 0, i = h.length - 1, n; i >= 0; i--)
    (n = h[i]) && (r = n(e, t, r) || r);
  return r && E(e, t, r), r;
};
const y = "Wattrio Energiefluss", k = { glass: "energiefluss-glass-card", classic: "energiefluss-card" }, p = "wattrio-energy-graph-card", L = /wattrio-energy-graph[^/]*\.js/, _ = "smartflow-preisampel-card", $ = "smartflow_preisampel", I = "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z";
function A(h) {
  const e = (t) => {
    const s = h[t];
    return Array.isArray(s) ? s.length > 0 : !!s;
  };
  return ["solar_strings", "solar_total", "grid_power", "grid_import_power", "grid_export_power", "batteries", "home_power"].some(e);
}
const g = class g extends x {
  constructor() {
    super(...arguments), this.narrow = !1, this._instances = [], this._loaded = !1, this._look = "glass", this._view = "card", this._options = {}, this._onUpdated = (e) => {
      const t = e.detail?.entry_id;
      t && t === this._entryId && this._select(t, !1);
    }, this._onEdit = (e) => {
      this.renderRoot.querySelector("energiefluss-editor")?.focusTarget?.(e.detail);
    }, this._onClose = () => {
      this._view === "settings" && this._toggleView();
    };
  }
  connectedCallback() {
    super.connectedCallback(), window.addEventListener(f, this._onUpdated), this.addEventListener(m, this._onEdit), this.addEventListener(v, this._onClose);
  }
  disconnectedCallback() {
    window.removeEventListener(f, this._onUpdated), this.removeEventListener(m, this._onEdit), this.removeEventListener(v, this._onClose), super.disconnectedCallback();
  }
  async firstUpdated() {
    if (!this.hass) return;
    this._instances = await this.hass.callWS({ type: "energiefluss/instances" });
    const e = new URLSearchParams(location.search).get("entry"), t = (this._instances.find((s) => s.entry_id === e) ?? this._instances[0])?.entry_id;
    t && await this._select(t, !0), this._loaded = !0;
  }
  async _select(e, t) {
    const s = await this.hass.callWS({ type: "energiefluss/get_options", entry_id: e });
    this._options = s.options ?? {}, this._look = this._options.look === "classic" ? "classic" : "glass", t && (this._view = !A(this._options) || b(this._options) ? "settings" : "card"), this._entryId = e;
  }
  async _toggleView() {
    this._view === "settings" && this._entryId ? (await this._select(this._entryId, !1), this._view = "card") : this._view = "settings";
  }
  updated(e) {
    const t = this.renderRoot.querySelector("#card"), s = `${this._entryId}|${this._look}`;
    t && this._entryId && (t !== this._host || s !== this._cardKey) ? (this._host = t, this._cardKey = s, this._mountCard(t, this._entryId, this._look)) : e.has("hass") && this._card && (this._card.hass = this.hass);
    const r = this.renderRoot.querySelector("#graph");
    r && this._entryId && (r !== this._graphHost || this._entryId !== this._graphKey) ? (this._graphHost = r, this._graphKey = this._entryId, this._mountGraph(r, this._entryId)) : e.has("hass") && this._graph && (this._graph.hass = this.hass);
    const i = this.renderRoot.querySelector("#ampel"), n = this._ampelEntity(), u = `${this._entryId}|${n}`;
    i && this._entryId && n && (i !== this._ampelHost || u !== this._ampelKey) ? (this._ampelHost = i, this._ampelKey = u, this._mountAmpel(i, this._entryId, n)) : e.has("hass") && this._ampel && (this._ampel.hass = this.hass), this._card && (this._card.editMode = this._view === "settings", this._card.heading = this._view === "settings" ? void 0 : y);
  }
  async _mountCard(e, t, s) {
    const r = k[s];
    await customElements.whenDefined(r);
    const i = document.createElement(r);
    i.setConfig({ type: `custom:${r}`, entry_id: t }), i.hass = this.hass, i.editMode = this._view === "settings", i.heading = this._view === "settings" ? void 0 : y, e.replaceChildren(i), this._card = i;
  }
  /** The extension's module comes with the dashboards (a Lovelace resource), not
   *  with this page: when it is not loaded yet, load it from the resource list.
   *  Not installed: nothing is shown. */
  async _graphDefined() {
    if (customElements.get(p)) return !0;
    try {
      const t = (await this.hass.callWS({ type: "lovelace/resources" })).find((s) => L.test(s.url));
      return t ? (await import(
        /* @vite-ignore */
        t.url
      ), !!customElements.get(p)) : !1;
    } catch {
      return !1;
    }
  }
  async _mountGraph(e, t) {
    if (!await this._graphDefined() || e !== this._graphHost) return;
    const s = document.createElement(p);
    s.setConfig({ theme: "wattrio", wattrio_entry_id: t }), s.hass = this.hass, e.replaceChildren(s), this._graph = s;
  }
  /** The price level sensor of the Preisampel; none when it is not set up. */
  _ampelEntity() {
    const e = this.hass?.entities;
    if (e)
      return Object.keys(e).filter((t) => e[t].platform === $ && t.startsWith("sensor.")).sort()[0];
  }
  /** The Preisampel loads its card with Home Assistant's frontend; wait for it a
   *  little, then give up quietly. */
  async _mountAmpel(e, t, s) {
    if (!await Promise.race([
      customElements.whenDefined(_).then(() => !0),
      new Promise((n) => setTimeout(() => n(!1), 15e3))
    ]) || e !== this._ampelHost) return;
    const i = document.createElement(_);
    i.setConfig({ type: `custom:${_}`, entity: s, theme: "wattrio", wattrio: !0, wattrio_entry_id: t }), i.hass = this.hass, e.replaceChildren(i), this._ampel = i;
  }
  render() {
    const e = this._view === "settings", t = o`<div class="controls">
      ${this.narrow ? o`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : c}
      ${this._entryId && !e && this.hass?.user?.is_admin !== !1 ? o`<button class="gear" data-tip="Einstellungen" aria-label="Einstellungen" @click=${() => void this._toggleView()}>
            <svg viewBox="0 0 24 24"><path d=${I} /></svg>
          </button>` : c}
      ${this._instances.length > 1 ? o`<select @change=${(s) => void this._select(s.target.value, !0)}>
            ${this._instances.map(
      (s) => o`<option value=${s.entry_id} ?selected=${s.entry_id === this._entryId}>${s.title}</option>`
    )}
          </select>` : c}
    </div>`;
    return this._loaded ? this._entryId ? e ? o`
      <div class="content ${this.narrow ? "narrow" : ""}">
        <div class="preview-col">
          ${t}
          <div id="card"></div>
          <p class="tip">Tipp: Klick auf ein Feld der Grafik öffnet rechts seine Einstellung.</p>
        </div>
        <energiefluss-editor .hass=${this.hass} .entryId=${this._entryId} closable></energiefluss-editor>
      </div>
    ` : o`<div class="view">${t}<div id="card"></div><div id="graph"></div><div id="ampel"></div></div>` : o`<div class="view">${t}<div class="empty">
        Noch keine Anlage angelegt. Unter Einstellungen → Geräte &amp; Dienste → Integration hinzufügen →
        „Wattrio“ eine Anlage anlegen.
      </div></div>` : o`<div class="view">${t}<div class="empty">Lade Wattrio …</div></div>`;
  }
};
g.styles = C`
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
    #graph:not(:empty),
    #ampel:not(:empty) {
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
let a = g;
d([
  w({ attribute: !1 })
], a.prototype, "hass");
d([
  w({ type: Boolean })
], a.prototype, "narrow");
d([
  l()
], a.prototype, "_instances");
d([
  l()
], a.prototype, "_entryId");
d([
  l()
], a.prototype, "_loaded");
d([
  l()
], a.prototype, "_look");
d([
  l()
], a.prototype, "_view");
customElements.get("energiefluss-panel") || customElements.define("energiefluss-panel", a);
export {
  a as EnergieflussPanel
};
