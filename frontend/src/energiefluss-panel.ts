// Copyright (C) 2026 spikesch
// SPDX-License-Identifier: GPL-3.0-or-later
// Additional terms (GPL-3.0 section 7 b): see ADDITIONAL-TERMS.md
// Sidebar page "Wattrio" (top of the sidebar after setup): shows the energy flow
// card in the chosen look, with no header bar: the card carries the name, a
// gear in its top left corner opens the shared editor (<energiefluss-editor>)
// next to a live preview.
//
// The page imports the cards itself: Home Assistant loads a panel's module when
// it is opened, so the card works right after the setup without reloading the
// browser (the extra_js_url of the integration only arrives with a reload).

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { CLOSE_EVENT, guideOpen, UPDATED_EVENT, type Hass, type Instance } from "./editor-core";
import "./editor-core";
import { EDIT_EVENT, type EditTarget } from "./edit-target";
import "./cards";

interface CardElement extends HTMLElement {
  hass?: Hass;
  editMode?: boolean;
  heading?: string;
  setConfig(config: Record<string, unknown>): void;
}

type Look = "glass" | "classic";
type View = "card" | "settings";

interface EntryOptions {
  title: string;
  options: Record<string, unknown>;
}

/** The name in glass letters at the top of the card on this page. */
const HEADING = "Wattrio Energiefluss";

const TAGS: Record<Look, string> = { glass: "energiefluss-glass-card", classic: "energiefluss-card" };

// Optional extension "Wattrio Energy Graph" (own repository): when it is
// installed as a dashboard resource, the page shows it below the card.
const GRAPH_TAG = "wattrio-energy-graph-card";
const GRAPH_FILE = /wattrio-energy-graph[^/]*\.js/;

let resourcesLoaded: Promise<void> | undefined;

interface CardHelpers {
  createCardElement(config: Record<string, unknown>): GraphElement;
}

/** Home Assistant's card helpers. They come with the dashboard code: on this
 *  page, load that code first through the panel resolver (as custom cards do). */
async function cardHelpers(): Promise<CardHelpers | undefined> {
  const w = window as unknown as { loadCardHelpers?: () => Promise<CardHelpers> };
  try {
    if (!w.loadCardHelpers) {
      await customElements.whenDefined("partial-panel-resolver");
      const resolver = document.createElement("partial-panel-resolver") as HTMLElement & {
        hass?: unknown;
        _updateRoutes(): void;
        routerOptions: { routes: Record<string, { load?: () => Promise<unknown> }> };
      };
      resolver.hass = { panels: [{ url_path: "tmp", component_name: "lovelace" }] };
      resolver._updateRoutes();
      await resolver.routerOptions.routes.tmp?.load?.();
    }
    return await w.loadCardHelpers?.();
  } catch {
    return undefined;
  }
}

/** Lovelace view as the dashboard config stores it (only what the page uses). */
interface ViewConfig {
  path?: string;
  cards?: Record<string, unknown>[];
  sections?: { cards?: Record<string, unknown>[] }[];
}

interface GraphElement extends HTMLElement {
  hass?: Hass;
  setConfig(config: Record<string, unknown>): void;
}

// mdi icon (Material Design Icons, Apache 2.0): cog
const ICON_COG =
  "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z";

/** Something assigned that the card can show. */
function configured(o: Record<string, unknown>): boolean {
  const filled = (k: string) => {
    const v = o[k];
    return Array.isArray(v) ? v.length > 0 : !!v;
  };
  return ["solar_strings", "solar_total", "grid_power", "grid_import_power", "grid_export_power", "batteries", "home_power"].some(filled);
}

export class EnergieflussPanel extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ type: Boolean }) narrow = false;

  @state() private _instances: Instance[] = [];
  @state() private _entryId?: string;
  @state() private _loaded = false;
  @state() private _look: Look = "glass";
  @state() private _view: View = "card";
  private _options: Record<string, unknown> = {};
  private _card?: CardElement;
  private _host?: Element;
  private _cardKey?: string;
  private _graph?: GraphElement;
  private _graphHost?: Element;
  private _graphKey?: string;
  private _below: GraphElement[] = [];
  private _belowHost?: Element;
  private _belowKey?: string;

  // the look is switched in the settings (Allgemein): follow it
  private _onUpdated = (ev: Event): void => {
    const id = (ev as CustomEvent<{ entry_id?: string }>).detail?.entry_id;
    if (id && id === this._entryId) void this._select(id, false);
  };

  // settings mode: a click on a field of the card opens it in the settings
  private _onEdit = (ev: Event): void => {
    const editor = this.renderRoot.querySelector("energiefluss-editor") as (Element & {
      focusTarget?: (t: EditTarget) => Promise<void>;
    }) | null;
    void editor?.focusTarget?.((ev as CustomEvent<EditTarget>).detail);
  };

  // "Speichern & schließen" in the settings: back to the graphic
  private _onClose = (): void => {
    if (this._view === "settings") void this._toggleView();
  };

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener(UPDATED_EVENT, this._onUpdated);
    this.addEventListener(EDIT_EVENT, this._onEdit);
    this.addEventListener(CLOSE_EVENT, this._onClose);
  }

  disconnectedCallback(): void {
    window.removeEventListener(UPDATED_EVENT, this._onUpdated);
    this.removeEventListener(EDIT_EVENT, this._onEdit);
    this.removeEventListener(CLOSE_EVENT, this._onClose);
    super.disconnectedCallback();
  }

  protected async firstUpdated(): Promise<void> {
    if (!this.hass) return;
    this._instances = await this.hass.callWS<Instance[]>({ type: "energiefluss/instances" });
    const wanted = new URLSearchParams(location.search).get("entry");
    const id = (this._instances.find((i) => i.entry_id === wanted) ?? this._instances[0])?.entry_id;
    if (id) await this._select(id, true);
    this._loaded = true;
  }

  private async _select(entryId: string, chooseView: boolean): Promise<void> {
    const res = await this.hass!.callWS<EntryOptions>({ type: "energiefluss/get_options", entry_id: entryId });
    this._options = res.options ?? {};
    this._look = this._options.look === "classic" ? "classic" : "glass";
    if (chooseView) this._view = !configured(this._options) || guideOpen(this._options) ? "settings" : "card";
    this._entryId = entryId;
  }

  private async _toggleView(): Promise<void> {
    if (this._view === "settings" && this._entryId) {
      // the editor may have saved: take its options (and the look) back
      await this._select(this._entryId, false);
      this._view = "card";
    } else {
      this._view = "settings";
    }
  }

  protected updated(changed: PropertyValues): void {
    const host = this.renderRoot.querySelector("#card");
    const key = `${this._entryId}|${this._look}`;
    if (host && this._entryId && (host !== this._host || key !== this._cardKey)) {
      this._host = host;
      this._cardKey = key;
      void this._mountCard(host, this._entryId, this._look);
    } else if (changed.has("hass") && this._card) {
      this._card.hass = this.hass;
    }
    const graphHost = this.renderRoot.querySelector("#graph");
    const graphKey = `${this._entryId}|${this._options.graph_below !== false}`;
    if (graphHost && this._entryId && (graphHost !== this._graphHost || graphKey !== this._graphKey)) {
      this._graphHost = graphHost;
      this._graphKey = graphKey;
      this._graph = undefined;
      graphHost.replaceChildren();
      // the user can switch the graph off in the settings (Allgemein); on when not set
      if (this._options.graph_below !== false) void this._mountGraph(graphHost, this._entryId);
    } else if (changed.has("hass") && this._graph) {
      this._graph.hass = this.hass;
    }
    const belowHost = this.renderRoot.querySelector("#below");
    const belowView = typeof this._options.below_view === "string" ? this._options.below_view : "";
    const belowKey = `${this._entryId}|${belowView}`;
    if (belowHost && this._entryId && (belowHost !== this._belowHost || belowKey !== this._belowKey)) {
      this._belowHost = belowHost;
      this._belowKey = belowKey;
      this._below = [];
      belowHost.replaceChildren();
      if (belowView) void this._mountBelow(belowHost, belowView);
    } else if (changed.has("hass")) {
      for (const card of this._below) card.hass = this.hass;
    }
    if (this._card) {
      this._card.editMode = this._view === "settings";
      this._card.heading = this._view === "settings" ? undefined : HEADING;
    }
  }

  private async _mountCard(host: Element, entryId: string, look: Look): Promise<void> {
    const tag = TAGS[look];
    await customElements.whenDefined(tag);
    const card = document.createElement(tag) as CardElement;
    card.setConfig({ type: `custom:${tag}`, entry_id: entryId });
    card.hass = this.hass;
    card.editMode = this._view === "settings";
    // the page has no header bar: the card carries the name (not in the
    // settings, where it is only the preview)
    card.heading = this._view === "settings" ? undefined : HEADING;
    host.replaceChildren(card);
    this._card = card;
  }

  /** The extension's module comes with the dashboards (a Lovelace resource), not
   *  with this page: when it is not loaded yet, load it from the resource list.
   *  Not installed: nothing is shown. */
  private async _graphDefined(): Promise<boolean> {
    if (customElements.get(GRAPH_TAG)) return true;
    try {
      const res = await this.hass!.callWS<{ url: string }[]>({ type: "lovelace/resources" });
      const found = res.find((r) => GRAPH_FILE.test(r.url));
      if (!found) return false;
      await import(/* @vite-ignore */ found.url);
      return !!customElements.get(GRAPH_TAG);
    } catch {
      return false;
    }
  }

  private async _mountGraph(host: Element, entryId: string): Promise<void> {
    if (!(await this._graphDefined()) || host !== this._graphHost) return;
    const graph = document.createElement(GRAPH_TAG) as GraphElement;
    graph.setConfig({ theme: "wattrio", wattrio_entry_id: entryId });
    graph.hass = this.hass;
    host.replaceChildren(graph);
    this._graph = graph;
  }

  /** The cards of the dashboard view the user picked, one below the other. The
   *  view stays the user's: what is in it and in which order is set there. */
  private async _mountBelow(host: Element, ref: string): Promise<void> {
    const cut = ref.indexOf("/");
    const board = ref.slice(0, cut);
    const key = ref.slice(cut + 1);
    let views: ViewConfig[] = [];
    try {
      const cfg = await this.hass!.callWS<{ views?: ViewConfig[] }>({
        type: "lovelace/config",
        url_path: board === "lovelace" ? null : board,
      });
      views = cfg.views ?? [];
    } catch {
      return; // dashboard gone or not readable: nothing below
    }
    const view = views.find((v) => v.path === key) ?? (/^\d+$/.test(key) ? views[Number(key)] : undefined);
    if (!view || host !== this._belowHost) return;
    const configs = view.sections ? view.sections.flatMap((s) => s.cards ?? []) : (view.cards ?? []);
    // this page is no dashboard: Home Assistant has not loaded the card helpers
    // and the dashboard resources (custom cards) yet
    await this._loadResources();
    const helpers = await cardHelpers();
    if (!helpers || host !== this._belowHost) return;
    const make = (config: Record<string, unknown>): GraphElement => {
      const card = helpers.createCardElement(config);
      card.hass = this.hass;
      // a custom card defined later: Home Assistant asks for a rebuild
      card.addEventListener("ll-rebuild", (ev) => {
        ev.stopPropagation();
        const fresh = make(config);
        card.replaceWith(fresh);
        this._below = this._below.map((c) => (c === card ? fresh : c));
      });
      return card;
    };
    const cards = configs.map(make);
    host.replaceChildren(...cards);
    this._below = cards;
  }

  /** Load the dashboard resources once, as a dashboard would. */
  private async _loadResources(): Promise<void> {
    if (resourcesLoaded) return resourcesLoaded;
    resourcesLoaded = (async () => {
      let res: { url: string; type: string }[] = [];
      try {
        res = await this.hass!.callWS<{ url: string; type: string }[]>({ type: "lovelace/resources" });
      } catch {
        return;
      }
      await Promise.all(
        res.map(async (r) => {
          try {
            if (r.type === "css") {
              const link = document.createElement("link");
              link.rel = "stylesheet";
              link.href = r.url;
              document.head.appendChild(link);
            } else if (r.type === "js") {
              await new Promise<void>((resolve) => {
                const script = document.createElement("script");
                script.src = r.url;
                script.onload = script.onerror = () => resolve();
                document.head.appendChild(script);
              });
            } else {
              await import(/* @vite-ignore */ r.url);
            }
          } catch {
            // a broken resource must not keep the other cards away
          }
        }),
      );
    })();
    return resourcesLoaded;
  }

  protected render() {
    const settings = this._view === "settings";
    // no header bar: the controls float in the card's top left corner
    const controls = html`<div class="controls">
      ${this.narrow ? html`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>` : nothing}
      ${this._entryId && !settings && this.hass?.user?.is_admin !== false
        ? html`<button class="gear" data-tip="Einstellungen" aria-label="Einstellungen" @click=${() => void this._toggleView()}>
            <svg viewBox="0 0 24 24"><path d=${ICON_COG} /></svg>
          </button>`
        : nothing}
      ${this._instances.length > 1
        ? html`<select @change=${(e: Event) => void this._select((e.target as HTMLSelectElement).value, true)}>
            ${this._instances.map(
              (i) => html`<option value=${i.entry_id} ?selected=${i.entry_id === this._entryId}>${i.title}</option>`,
            )}
          </select>`
        : nothing}
    </div>`;

    if (!this._loaded) return html`<div class="view">${controls}<div class="empty">Lade Wattrio …</div></div>`;
    if (!this._entryId) {
      return html`<div class="view">${controls}<div class="empty">
        Noch keine Anlage angelegt. Unter Einstellungen → Geräte &amp; Dienste → Integration hinzufügen →
        „Wattrio“ eine Anlage anlegen.
      </div></div>`;
    }
    if (!settings) {
      return html`<div class="view">${controls}<div id="card"></div><div id="graph"></div><div id="below"></div></div>`;
    }
    return html`
      <div class="content ${this.narrow ? "narrow" : ""}">
        <div class="preview-col">
          ${controls}
          <div id="card"></div>
          <p class="tip">Tipp: Klick auf ein Feld der Grafik öffnet rechts seine Einstellung.</p>
        </div>
        <energiefluss-editor .hass=${this.hass} .entryId=${this._entryId} closable></energiefluss-editor>
      </div>
    `;
  }

  static styles = css`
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
}

if (!customElements.get("energiefluss-panel")) {
  customElements.define("energiefluss-panel", EnergieflussPanel);
}
