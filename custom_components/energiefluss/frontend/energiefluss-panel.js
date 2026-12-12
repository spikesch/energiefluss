import { i as A, U as E, E as k, C as L, g as S, A as w, b as n, a as G, n as I, r as _ } from "./energiefluss-shared-BbShoJSL.js";
/*! Wattrio Energiefluss – Copyright (C) 2026 spikesch – GPL-3.0-or-later with additional terms (section 7 b, see ADDITIONAL-TERMS.md) – Based on Wattrio Energiefluss by spikesch – https://github.com/spikesch/energiefluss */
var R = Object.defineProperty, h = (d, e, t, s) => {
  for (var i = void 0, r = d.length - 1, o; r >= 0; r--)
    (o = d[r]) && (i = o(e, t, i) || i);
  return i && R(e, t, i), i;
};
const $ = "Wattrio Energiefluss", D = { glass: "energiefluss-glass-card", classic: "energiefluss-card" }, v = "wattrio-energy-graph-card", K = /wattrio-energy-graph[^/]*\.js/;
let f;
async function T() {
  const d = window;
  try {
    if (!d.loadCardHelpers) {
      await customElements.whenDefined("partial-panel-resolver");
      const e = document.createElement("partial-panel-resolver");
      e.hass = { panels: [{ url_path: "tmp", component_name: "lovelace" }] }, e._updateRoutes(), await e.routerOptions.routes.tmp?.load?.();
    }
    return await d.loadCardHelpers?.();
  } catch {
    return;
  }
}
const W = "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z";
function U(d) {
  const e = (t) => {
    const s = d[t];
    return Array.isArray(s) ? s.length > 0 : !!s;
  };
  return ["solar_strings", "solar_total", "grid_power", "grid_import_power", "grid_export_power", "batteries", "home_power"].some(e);
}
const y = class y extends A {
  constructor() {
    super(...arguments), this.narrow = !1, this._instances = [], this._loaded = !1, this._look = "glass", this._view = "card", this._options = {}, this._below = [], this._onUpdated = (e) => {
      const t = e.detail?.entry_id;
      t && t === this._entryId && this._select(t, !1);
    }, this._onEdit = (e) => {
      this.renderRoot.querySelector("energiefluss-editor")?.focusTarget?.(e.detail);
    }, this._onClose = () => {
      this._view === "settings" && this._toggleView();
    };
  }
  connectedCallback() {
    super.connectedCallback(), window.addEventListener(E, this._onUpdated), this.addEventListener(k, this._onEdit), this.addEventListener(L, this._onClose);
  }
  disconnectedCallback() {
    window.removeEventListener(E, this._onUpdated), this.removeEventListener(k, this._onEdit), this.removeEventListener(L, this._onClose), super.disconnectedCallback();
  }
  async firstUpdated() {
    if (!this.hass) return;
    this._instances = await this.hass.callWS({ type: "energiefluss/instances" });
    const e = new URLSearchParams(location.search).get("entry"), t = (this._instances.find((s) => s.entry_id === e) ?? this._instances[0])?.entry_id;
    t && await this._select(t, !0), this._loaded = !0;
  }
  async _select(e, t) {
    const s = await this.hass.callWS({ type: "energiefluss/get_options", entry_id: e });
    this._options = s.options ?? {}, this._look = this._options.look === "classic" ? "classic" : "glass", t && (this._view = !U(this._options) || S(this._options) ? "settings" : "card"), this._entryId = e;
  }
  async _toggleView() {
    this._view === "settings" && this._entryId ? (await this._select(this._entryId, !1), this._view = "card") : this._view = "settings";
  }
  updated(e) {
    const t = this.renderRoot.querySelector("#card"), s = `${this._entryId}|${this._look}`;
    t && this._entryId && (t !== this._host || s !== this._cardKey) ? (this._host = t, this._cardKey = s, this._mountCard(t, this._entryId, this._look)) : e.has("hass") && this._card && (this._card.hass = this.hass);
    const i = this.renderRoot.querySelector("#graph"), r = `${this._entryId}|${this._options.graph_below !== !1}`;
    i && this._entryId && (i !== this._graphHost || r !== this._graphKey) ? (this._graphHost = i, this._graphKey = r, this._graph = void 0, i.replaceChildren(), this._options.graph_below !== !1 && this._mountGraph(i, this._entryId)) : e.has("hass") && this._graph && (this._graph.hass = this.hass);
    const o = this.renderRoot.querySelector("#below"), l = typeof this._options.below_view == "string" ? this._options.below_view : "", g = `${this._entryId}|${l}`;
    if (o && this._entryId && (o !== this._belowHost || g !== this._belowKey))
      this._belowHost = o, this._belowKey = g, this._below = [], o.replaceChildren(), l && this._mountBelow(o, l);
    else if (e.has("hass"))
      for (const u of this._below) u.hass = this.hass;
    this._card && (this._card.editMode = this._view === "settings", this._card.heading = this._view === "settings" ? void 0 : $);
  }
  async _mountCard(e, t, s) {
    const i = D[s];
    await customElements.whenDefined(i);
    const r = document.createElement(i);
    r.setConfig({ type: `custom:${i}`, entry_id: t }), r.hass = this.hass, r.editMode = this._view === "settings", r.heading = this._view === "settings" ? void 0 : $, e.replaceChildren(r), this._card = r;
  }
  /** The extension's module comes with the dashboards (a Lovelace resource), not
   *  with this page: when it is not loaded yet, load it from the resource list.
   *  Not installed: nothing is shown. */
  async _graphDefined() {
    if (customElements.get(v)) return !0;
    try {
      const t = (await this.hass.callWS({ type: "lovelace/resources" })).find((s) => K.test(s.url));
      return t ? (await import(
        /* @vite-ignore */
        t.url
      ), !!customElements.get(v)) : !1;
    } catch {
      return !1;
    }
  }
  async _mountGraph(e, t) {
    if (!await this._graphDefined() || e !== this._graphHost) return;
    const s = document.createElement(v);
    s.setConfig({ theme: "wattrio", wattrio_entry_id: t }), s.hass = this.hass, e.replaceChildren(s), this._graph = s;
  }
  /** The cards of the dashboard view the user picked, one below the other. The
   *  view stays the user's: what is in it and in which order is set there. */
  async _mountBelow(e, t) {
    const s = t.indexOf("/"), i = t.slice(0, s), r = t.slice(s + 1);
    let o = [];
    try {
      o = (await this.hass.callWS({
        type: "lovelace/config",
        url_path: i === "lovelace" ? null : i
      })).views ?? [];
    } catch {
      return;
    }
    const l = o.find((c) => c.path === r) ?? (/^\d+$/.test(r) ? o[Number(r)] : void 0);
    if (!l || e !== this._belowHost) return;
    const g = l.sections ? l.sections.flatMap((c) => c.cards ?? []) : l.cards ?? [];
    await this._loadResources();
    const u = await T();
    if (!u || e !== this._belowHost) return;
    const m = (c) => {
      const p = u.createCardElement(c);
      return p.hass = this.hass, p.addEventListener("ll-rebuild", (H) => {
        H.stopPropagation();
        const x = m(c);
        p.replaceWith(x), this._below = this._below.map((C) => C === p ? x : C);
      }), p;
    }, b = g.map(m);
    e.replaceChildren(...b), this._below = b;
  }
  /** Load the dashboard resources once, as a dashboard would. */
  async _loadResources() {
    return f || (f = (async () => {
      let e = [];
      try {
        e = await this.hass.callWS({ type: "lovelace/resources" });
      } catch {
        return;
      }
      await Promise.all(
        e.map(async (t) => {
          try {
            if (t.type === "css") {
              const s = document.createElement("link");
              s.rel = "stylesheet", s.href = t.url, document.head.appendChild(s);
            } else t.type === "js" ? await new Promise((s) => {
              const i = document.createElement("script");
              i.src = t.url, i.onload = i.onerror = () => s(), document.head.appendChild(i);
            }) : await import(
              /* @vite-ignore */
              t.url
            );
          } catch {
          }
        })
      );
    })(), f);
  }
  render() {
    const e = this._view === "settings", t = n`<div class="controls">
      ${this.narrow ? n`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : w}
      ${this._entryId && !e && this.hass?.user?.is_admin !== !1 ? n`<button class="gear" data-tip="Einstellungen" aria-label="Einstellungen" @click=${() => void this._toggleView()}>
            <svg viewBox="0 0 24 24"><path d=${W} /></svg>
          </button>` : w}
      ${this._instances.length > 1 ? n`<select @change=${(s) => void this._select(s.target.value, !0)}>
            ${this._instances.map(
      (s) => n`<option value=${s.entry_id} ?selected=${s.entry_id === this._entryId}>${s.title}</option>`
    )}
          </select>` : w}
    </div>`;
    return this._loaded ? this._entryId ? e ? n`
      <div class="content ${this.narrow ? "narrow" : ""}">
        <div class="preview-col">
          ${t}
          <div id="card"></div>
          <p class="tip">Tipp: Klick auf ein Feld der Grafik öffnet rechts seine Einstellung.</p>
        </div>
        <energiefluss-editor .hass=${this.hass} .entryId=${this._entryId} closable></energiefluss-editor>
      </div>
    ` : n`<div class="view">${t}<div id="card"></div><div id="graph"></div><div id="below"></div></div>` : n`<div class="view">${t}<div class="empty">
        Noch keine Anlage angelegt. Unter Einstellungen → Geräte &amp; Dienste → Integration hinzufügen →
        „Wattrio“ eine Anlage anlegen.
      </div></div>` : n`<div class="view">${t}<div class="empty">Lade Wattrio …</div></div>`;
  }
};
y.styles = G`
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
    #below:not(:empty) {
      margin-top: 16px;
    }
    #below {
      display: grid;
      gap: 16px;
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
let a = y;
h([
  I({ attribute: !1 })
], a.prototype, "hass");
h([
  I({ type: Boolean })
], a.prototype, "narrow");
h([
  _()
], a.prototype, "_instances");
h([
  _()
], a.prototype, "_entryId");
h([
  _()
], a.prototype, "_loaded");
h([
  _()
], a.prototype, "_look");
h([
  _()
], a.prototype, "_view");
customElements.get("energiefluss-panel") || customElements.define("energiefluss-panel", a);
export {
  a as EnergieflussPanel
};
