/**
 * Hermes-Statuskarte für Home Assistant (Lovelace Custom Card).
 *
 * Liest NUR HA-Entities (REST-Sensoren kommen aus dem separaten YAML-Paket) —
 * kein fetch, keine Hermes-URL, keine Secrets.
 *
 * Theme-Regeln:
 * - Wurzel ist <ha-card> (card-mod-kompatibel), keine festen Farben/Radien/Schriften.
 * - Statusfarben NUR über success/warning/error-Variablen + immer Text/Icon daneben.
 *
 * Eigene Overrides (mit HA-Fallbacks), per --hermes-card-* überschreibbar:
 * - --hermes-card-status-online:  var(--success-color, #43a047)
 * - --hermes-card-status-degraded: var(--warning-color, #ffa600)
 * - --hermes-card-status-offline: var(--disabled-color, #bdbdbd)  (ruhig GRAU, kein Rot)
 * - --hermes-card-stale:          var(--secondary-text-color)
 */

import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { pickLang, translate, type Lang, type MsgKey } from "./i18n";
import {
  buildRunList,
  deriveStatus,
  formatClock,
  formatNumber,
  formatTokensCompact,
  getState,
  numAttr,
  parseTime,
  relativeTime,
  resolveEntities,
  sparklineValues,
  stateNumber,
  summarizePlatforms,
  type CardConfigLike,
  type EntityMap,
  type HassLike,
  type RunItem,
  type StateObject,
} from "./status";

/* ------------------------------------------------------------------ */
/* Globale-Typen                                                       */
/* ------------------------------------------------------------------ */

declare global {
  interface Window {
    customCards?: Array<{
      type: string;
      name?: string;
      description?: string;
      preview?: boolean;
      documentationURL?: string;
      getEntitySuggestion?: (hass: unknown, entityId: string) => unknown;
    }>;
    loadCardHelpers?: () => Promise<Record<string, unknown>>;
  }
}

export interface HermesCardConfig extends CardConfigLike {
  type: "custom:hermes-status-card";
  mode?: "auto" | "compact" | "expanded";
  history?: boolean;
  max_runs?: number;
  sparkline?: boolean;
  buttons?: boolean;
  stale_after_minutes?: number;
  extra_entities?: string[];
}

type EffectiveMode = "compact" | "expanded";

/* ------------------------------------------------------------------ */
/* Editor-Sprache (computeLabel ist statisch, kein hass verfügbar)     */
/* ------------------------------------------------------------------ */

function editorLang(): Lang {
  const nav = typeof document !== "undefined" ? document.documentElement.lang : "";
  return pickLang(nav || "de");
}

/* ------------------------------------------------------------------ */
/* Karte                                                               */
/* ------------------------------------------------------------------ */

@customElement("hermes-status-card")
export class HermesStatusCard extends LitElement {
  static styles = css`
    /* Theme-Variablen mit Fallbacks; eigene Overrides nur als --hermes-card-*
       (siehe Datei-Header-Kommentar). Keine festen Farben/Radien/Schriften. */
    :host {
      --hermes-card-status-online: var(--success-color, #43a047);
      --hermes-card-status-degraded: var(--warning-color, #ffa600);
      --hermes-card-status-offline: var(--disabled-color, #bdbdbd);
      display: block;
    }

    ha-card {
      padding: var(--ha-space-4, 16px);
      color: var(--primary-text-color, #212121);
      font-family: var(--ha-font-family-body, inherit);
      box-sizing: border-box;
    }

    .row {
      display: flex;
      align-items: center;
      gap: var(--ha-space-2, 8px);
      flex-wrap: wrap;
    }

    .status-line {
      cursor: pointer;
    }

    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex: 0 0 auto;
      background: var(--hermes-card-status-offline);
    }
    .dot.online {
      background: var(--hermes-card-status-online);
    }
    .dot.degraded {
      background: var(--hermes-card-status-degraded);
    }

    .status-text {
      font-weight: 500;
    }
    .muted {
      color: var(--secondary-text-color, #727272);
    }
    .small {
      font-size: 0.85em;
    }

    .spinner {
      display: inline-block;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 2px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-top-color: var(--primary-color, #03a9f4);
      animation: hermes-spin 1.2s linear infinite;
      flex: 0 0 auto;
    }
    @keyframes hermes-spin {
      to {
        transform: rotate(360deg);
      }
    }

    .stale-note {
      color: var(--hermes-card-stale, var(--secondary-text-color, #727272));
      font-size: 0.8em;
      margin-top: var(--ha-space-1, 4px);
    }

    .lines {
      margin-top: var(--ha-space-2, 8px);
      display: grid;
      gap: var(--ha-space-1, 4px);
    }
    .line {
      display: flex;
      gap: var(--ha-space-2, 8px);
      align-items: baseline;
      min-width: 0;
    }
    .line .label {
      color: var(--secondary-text-color, #727272);
      flex: 0 0 auto;
    }
    .line .value {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tappable {
      cursor: pointer;
    }

    .tiles {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: var(--ha-space-2, 8px);
      margin-top: var(--ha-space-3, 12px);
    }
    .tile {
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: var(--ha-border-radius-md, 8px);
      padding: var(--ha-space-2, 8px);
      min-width: 0;
    }
    .tile .tile-label {
      color: var(--secondary-text-color, #727272);
      font-size: 0.75em;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .tile .tile-value {
      font-size: 1.1em;
      font-weight: 500;
    }
    .tile.warn {
      border-color: var(--warning-color, #ffa600);
    }

    .extra-row {
      display: flex;
      gap: var(--ha-space-2, 8px);
      flex-wrap: wrap;
      margin-top: var(--ha-space-2, 8px);
    }
    .chip {
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: var(--ha-border-radius-sm, 4px);
      padding: 2px var(--ha-space-2, 8px);
      font-size: 0.85em;
    }

    .history-toggle {
      background: none;
      border: none;
      color: var(--primary-color, #03a9f4);
      cursor: pointer;
      padding: 2px 6px;
      font: inherit;
      border-radius: var(--ha-border-radius-sm, 4px);
    }
    .history-toggle:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .sparkline {
      display: block;
      margin-top: var(--ha-space-2, 8px);
      width: 100%;
      height: 24px;
    }
    .sparkline polyline {
      fill: none;
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 1.5;
    }

    ul.history {
      list-style: none;
      margin: var(--ha-space-2, 8px) 0 0;
      padding: 0;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      max-height: 260px;
      overflow-y: auto;
    }
    ul.history li {
      display: flex;
      gap: var(--ha-space-2, 8px);
      align-items: baseline;
      padding: var(--ha-space-1, 4px) var(--ha-space-2, 8px);
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      font-size: 0.9em;
      min-width: 0;
    }
    ul.history li:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: -2px;
    }
    ul.history .h-title {
      flex: 1 1 auto;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    ul.history .h-meta {
      color: var(--secondary-text-color, #727272);
      flex: 0 0 auto;
      white-space: nowrap;
    }

    .buttons {
      display: flex;
      gap: var(--ha-space-2, 8px);
      margin-top: var(--ha-space-3, 12px);
      flex-wrap: wrap;
    }
    button.action {
      font: inherit;
      color: var(--primary-text-color, #212121);
      background: transparent;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: var(--ha-border-radius-md, 8px);
      padding: var(--ha-space-1, 4px) var(--ha-space-3, 12px);
      cursor: pointer;
    }
    button.action:hover {
      border-color: var(--primary-color, #03a9f4);
    }
    button.action:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .empty {
      color: var(--secondary-text-color, #727272);
    }
  `;

  @property({ attribute: false })
  public hass?: HassLike;

  @property({ attribute: false })
  public config: HermesCardConfig = { type: "custom:hermes-status-card" };

  @state()
  private _historyOpen = false;

  private _entities: EntityMap | null = null;

  /* ---------------- Config ---------------- */

  public setConfig(config: HermesCardConfig): void {
    if (!config || typeof config !== "object") {
      throw new Error("Hermes status card: configuration must be an object");
    }
    const mode = config.mode ?? "auto";
    if (!["auto", "compact", "expanded"].includes(mode)) {
      throw new Error(`Hermes status card: invalid mode "${mode}" (auto|compact|expanded)`);
    }
    const maxRuns = config.max_runs ?? 12;
    if (typeof maxRuns !== "number" || !Number.isInteger(maxRuns) || maxRuns < 10 || maxRuns > 20) {
      throw new Error("Hermes status card: max_runs must be an integer between 10 and 20");
    }
    const stale = config.stale_after_minutes ?? 4;
    if (typeof stale !== "number" || !Number.isFinite(stale) || stale <= 0) {
      throw new Error("Hermes status card: stale_after_minutes must be a positive number");
    }
    if (config.extra_entities != null && !Array.isArray(config.extra_entities)) {
      throw new Error("Hermes status card: extra_entities must be a list of entity ids");
    }
    this.config = { ...config, mode, max_runs: maxRuns, stale_after_minutes: stale };
  }

  public getCardSize(): number {
    return this._effectiveMode() === "compact" ? 2 : 4;
  }

  public getGridOptions(): {
    columns: number;
    min_columns: number;
    rows: string;
    min_rows?: number;
  } {
    if (this._effectiveMode() === "compact") {
      return { columns: 6, min_columns: 4, rows: "auto", min_rows: 2 };
    }
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  public static getStubConfig(): Record<string, unknown> {
    // Ohne type — Auto-Erkennung greift.
    return {};
  }

  public static getConfigForm(): {
    schema: Array<Record<string, unknown>>;
    computeLabel: (schema: { name?: string }) => string;
    assertConfig: (config: Record<string, unknown>) => void;
  } {
    const entity = (domain?: string): Record<string, unknown> => ({
      entity: domain ? { domain } : {},
    });
    const entityList = (): Record<string, unknown> => ({
      entity: { multiple: true },
    });

    const labels: Record<Lang, Record<string, string>> = {
      de: {
        entity_online: "Online-Binary-Sensor",
        entity_health: "Health-Sensor",
        entity_health_reason: "Health-Grund-Sensor",
        entity_active: "Aktivitäts-Sensor",
        entity_runs: "Runs-Sensor",
        entity_tokens: "Token-Sensor (letzter Lauf)",
        entity_last_activity: "Letzte Aktivität",
        entity_version: "Versions-Sensor",
        entity_model: "Modell-Sensor",
        entity_jobs_active: "Aktive Jobs",
        entity_jobs_paused: "Pausierte Jobs",
        entity_jobs_failing: "Fehlerhafte Jobs",
        entity_next_job: "Nächster Job (Name)",
        entity_next_job_time: "Nächster Job (Zeit)",
        entity_run_now: "rest_command: Run starten",
        entity_run_stop: "rest_command: Run stoppen",
        mode: "Darstellung",
        history: "Verlauf anzeigen",
        max_runs: "Runs im Verlauf (10–20)",
        sparkline: "Mini-Sparkline",
        buttons: "Aktionstasten",
        stale_after_minutes: "Veraltet-nach (Minuten)",
        extra_entities: "Extra-Entities",
      },
      en: {
        entity_online: "Online binary sensor",
        entity_health: "Health sensor",
        entity_health_reason: "Health reason sensor",
        entity_active: "Activity sensor",
        entity_runs: "Runs sensor",
        entity_tokens: "Token sensor (last run)",
        entity_last_activity: "Last activity",
        entity_version: "Version sensor",
        entity_model: "Model sensor",
        entity_jobs_active: "Active jobs",
        entity_jobs_paused: "Paused jobs",
        entity_jobs_failing: "Failing jobs",
        entity_next_job: "Next job (name)",
        entity_next_job_time: "Next job (time)",
        entity_run_now: "rest_command: start run",
        entity_run_stop: "rest_command: stop run",
        mode: "Layout",
        history: "Show history",
        max_runs: "Runs in history (10–20)",
        sparkline: "Mini sparkline",
        buttons: "Action buttons",
        stale_after_minutes: "Stale after (minutes)",
        extra_entities: "Extra entities",
      },
    };

    return {
      schema: [
        { name: "entity_online", selector: entity("binary_sensor") },
        { name: "entity_health", selector: entity("sensor") },
        { name: "entity_health_reason", selector: entity("sensor") },
        { name: "entity_active", selector: entity("sensor") },
        { name: "entity_runs", selector: entity("sensor") },
        { name: "entity_tokens", selector: entity("sensor") },
        { name: "entity_last_activity", selector: entity("sensor") },
        { name: "entity_version", selector: entity("sensor") },
        { name: "entity_model", selector: entity("sensor") },
        { name: "entity_jobs_active", selector: entity("sensor") },
        { name: "entity_jobs_paused", selector: entity("sensor") },
        { name: "entity_jobs_failing", selector: entity("sensor") },
        { name: "entity_next_job", selector: entity("sensor") },
        { name: "entity_next_job_time", selector: entity("sensor") },
        { name: "entity_run_now", selector: entity("rest_command") },
        { name: "entity_run_stop", selector: entity("rest_command") },
        {
          name: "mode",
          selector: {
            select: {
              options: [
                { value: "auto", label: "Auto" },
                { value: "compact", label: "Compact" },
                { value: "expanded", label: "Expanded" },
              ],
              mode: "dropdown",
            },
          },
        },
        { name: "history", selector: { boolean: {} }, default: true },
        {
          name: "max_runs",
          selector: { number: { min: 10, max: 20, step: 1, mode: "box" } },
          default: 12,
        },
        { name: "sparkline", selector: { boolean: {} }, default: true },
        { name: "buttons", selector: { boolean: {} }, default: false },
        {
          name: "stale_after_minutes",
          selector: { number: { min: 1, step: 1, mode: "box" } },
          default: 4,
        },
        { name: "extra_entities", selector: entityList() },
      ],
      computeLabel: (schema) => {
        const lang = editorLang();
        const key = schema?.name;
        return key && labels[lang][key] ? labels[lang][key] : (key ?? "");
      },
      assertConfig: (config) => {
        if (config.mode != null && !["auto", "compact", "expanded"].includes(String(config.mode))) {
          throw new Error(`Invalid mode: ${String(config.mode)}`);
        }
        const maxRuns = config.max_runs;
        if (
          maxRuns != null &&
          (typeof maxRuns !== "number" || !Number.isInteger(maxRuns) || maxRuns < 10 || maxRuns > 20)
        ) {
          throw new Error("max_runs must be an integer between 10 and 20");
        }
        if (config.extra_entities != null && !Array.isArray(config.extra_entities)) {
          throw new Error("extra_entities must be a list");
        }
      },
    };
  }

  /* ---------------- Ableitung ---------------- */

  private _lang(): Lang {
    return pickLang(this.hass?.language ?? this.hass?.config?.language ?? "de");
  }

  private _t(key: MsgKey, values?: Record<string, string | number>): string {
    return translate(this._lang(), key, values);
  }

  private _width(): number {
    const host = (this.renderRoot as ShadowRoot).host;
    return (host as HTMLElement | null)?.offsetWidth || 0;
  }

  private _effectiveMode(): EffectiveMode {
    const mode = this.config?.mode ?? "auto";
    if (mode === "compact") return "compact";
    if (mode === "expanded") return "expanded";
    const w = this._width();
    // auto: unter ~400px (ca. 6 Spalten in einem schmalen Viewport) kompakt.
    return w > 0 && w < 400 ? "compact" : "expanded";
  }

  private _now(): number {
    return Date.now();
  }

  private _runsRaw(): unknown {
    const ents = this._entities;
    if (!ents) return [];
    const tok = getState(this.hass, ents.tokens);
    const runsAttr = tok?.attributes?.["runs"];
    if (Array.isArray(runsAttr)) return runsAttr;
    const runsSo = getState(this.hass, ents.runs);
    const dataAttr = runsSo?.attributes?.["data"];
    if (Array.isArray(dataAttr)) return dataAttr;
    return [];
  }

  private _maxLastUpdatedMs(ents: EntityMap): number | null {
    let max: number | null = null;
    for (const id of Object.values(ents)) {
      if (typeof id !== "string") continue;
      const so = this.hass?.states?.[id];
      const t = parseTime(so?.last_updated);
      if (t != null && (max == null || t > max)) max = t;
    }
    return max;
  }

  /* ---------------- Interaktion ---------------- */

  private _moreInfo(entityId: string | null): void {
    if (!entityId) return;
    // Offizieller hass-action-Weg (seit HA 2023.7), kein DOM-Event.
    this.dispatchEvent(
      new CustomEvent("hass-action", {
        detail: {
          config: { entity: entityId, tap_action: { action: "more-info" } },
          action: "tap",
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _toggleHistory(): void {
    this._historyOpen = !this._historyOpen;
  }

  private _onHistoryKeydown(event: KeyboardEvent): void {
    const items = Array.from(
      this.renderRoot.querySelectorAll<HTMLLIElement>("ul.history li"),
    );
    if (items.length === 0) return;
    const idx = items.findIndex((li) => li === (this.renderRoot as ShadowRoot).activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      (items[idx < 0 ? 0 : Math.min(items.length - 1, idx + 1)] as HTMLLIElement).focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (idx <= 0) {
        this._toggleHistory();
        this.renderRoot
          .querySelector<HTMLButtonElement>(".history-toggle")
          ?.focus();
      } else {
        items[idx - 1].focus();
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      this._toggleHistory();
      this.renderRoot.querySelector<HTMLButtonElement>(".history-toggle")?.focus();
    }
  }

  private _onToggleKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      if (this._historyOpen) this._toggleHistory();
      return;
    }
    if (event.key === "ArrowDown" && this._historyOpen) {
      event.preventDefault();
      this.renderRoot.querySelector<HTMLLIElement>("ul.history li")?.focus();
    }
  }

  private async _confirm(text: string): Promise<boolean> {
    // Bestätigungsdialog über Card-Helpers, mit Feature-Detection für ältere HA.
    try {
      if (typeof window.loadCardHelpers === "function") {
        const helpers = await window.loadCardHelpers();
        if (helpers && typeof helpers["showConfirmationDialog"] === "function") {
          const dlg = helpers["showConfirmationDialog"] as (opts: Record<string, unknown>) => Promise<boolean>;
          return await dlg({
            text,
            confirmText: this._t("confirm"),
            cancelText: this._t("cancel"),
          });
        }
      }
    } catch {
      // Fallback unten.
    }
    return window.confirm(text);
  }

  private async _callRestCommand(entityId: string | null): Promise<void> {
    if (!entityId || !this.hass?.callService) return;
    const [domain, service] = entityId.split(".");
    if (!domain || !service) return;
    try {
      await this.hass.callService(domain, service, {});
    } catch {
      // Fehler bleiben in HA-Logs; die Karte wirft nicht.
    }
  }

  private async _runStop(): Promise<void> {
    const ent = this._entities?.runStop;
    if (!ent) return;
    const ok = await this._confirm(this._t("run_stop_confirm"));
    if (ok) await this._callRestCommand(ent);
  }

  private _runNow(): void {
    void this._callRestCommand(this._entities?.runNow ?? null);
  }

  /* ---------------- Entity-Name (Feature-Detection) ---------------- */

  private _entityName(so: StateObject): string {
    const hass = this.hass as
      | (HassLike & { formatEntityName?: (stateObj: StateObject) => string })
      | undefined;
    if (typeof hass?.formatEntityName === "function") {
      try {
        return hass.formatEntityName(so);
      } catch {
        // Fallback unten.
      }
    }
    const friendly = so.attributes?.["friendly_name"];
    return typeof friendly === "string" && friendly.length > 0 ? friendly : so.entity_id;
  }

  /* ---------------- Rendering ---------------- */

  protected willUpdate(): void {
    this._entities = resolveEntities(this.hass, this.config ?? {});
  }

  protected render(): TemplateResult {
    const hass = this.hass;
    const config = this.config;
    if (!hass || !config) return html``;

    const ents = this._entities ?? resolveEntities(hass, config);
    this._entities = ents;
    if (!ents.anyFound) {
      return html`<ha-card><div class="empty">${this._t("no_entities")}</div></ha-card>`;
    }

    const lang = this._lang();
    const now = this._now();
    const mode = this._effectiveMode();

    const onlineSo = getState(hass, ents.online);
    const healthSo = getState(hass, ents.health);
    const reasonSo = getState(hass, ents.healthReason);
    const activeSo = getState(hass, ents.active);
    const versionSo = getState(hass, ents.version);
    const modelSo = getState(hass, ents.model);
    const nextJobSo = getState(hass, ents.nextJob);
    const nextJobTimeSo = getState(hass, ents.nextJobTime);
    const jobsActiveSo = getState(hass, ents.jobsActive);
    const jobsPausedSo = getState(hass, ents.jobsPaused);
    const jobsFailingSo = getState(hass, ents.jobsFailing);

    const healthAttrs = (healthSo?.attributes ?? {}) as Record<string, unknown>;
    const readiness = healthAttrs["readiness"] as
      | { status?: string; checks?: Record<string, { status?: string; detail?: string; used_percent?: number }> }
      | undefined;

    const runs = buildRunList(this._runsRaw(), config.max_runs ?? 12);
    const lastRun: RunItem | undefined = runs[0];
    const runningRun = runs.find((r) => r.running);

    const status = deriveStatus({
      now,
      lang,
      onlineState: onlineSo?.state ?? null,
      onlineLastChanged: parseTime(onlineSo?.last_changed),
      healthState: healthSo?.state ?? null,
      readinessStatus: readiness?.status ?? null,
      reasonText:
        typeof reasonSo?.state === "string" && reasonSo.state.length > 0 && reasonSo.state !== "unknown"
          ? reasonSo.state
          : null,
      checks: readiness?.checks ?? null,
      lastUpdatedMs: this._maxLastUpdatedMs(ents),
      staleAfterMs: (config.stale_after_minutes ?? 4) * 60_000,
    });

    // Aktive Läufe/Delegationen
    const activeCount = stateNumber(activeSo) ?? 0;
    const activeDelegations =
      numAttr(activeSo, "active_delegations") || numAttr(healthSo, "active_delegations");
    const activeApiRuns = numAttr(activeSo, "active_api_runs");
    const hasActivity =
      activeCount > 0 ||
      activeDelegations > 0 ||
      activeApiRuns > 0 ||
      runningRun != null ||
      healthAttrs["gateway_busy"] === true;

    const version = versionSo?.state ?? null;
    const model =
      modelSo?.state ??
      (typeof healthAttrs["model"] === "string" ? (healthAttrs["model"] as string) : null) ??
      lastRun?.model ??
      null;

    const platforms = summarizePlatforms(healthAttrs["platforms"]);
    const tokensText =
      lastRun != null ? formatTokensCompact(lastRun.total_tokens, lang) : null;
    const nextJobName =
      nextJobSo && nextJobSo.state !== "unknown" && nextJobSo.state !== "unavailable"
        ? nextJobSo.state
        : null;
    const nextJobTime = parseTime(nextJobTimeSo?.state ?? null);

    const showHistory = config.history !== false;
    const showSparkline = config.sparkline !== false;
    const showButtons =
      config.buttons === true && (ents.runNow != null || ents.runStop != null);

    const statusLabel =
      status.kind === "offline"
        ? status.offlineSince
          ? this._t("offline_since", { time: status.offlineSince })
          : this._t("offline")
        : status.kind === "degraded"
          ? status.reason
            ? this._t("degraded_reason", { reason: status.reason })
            : this._t("degraded")
          : this._t("online");

    return html`<ha-card>
      <div
        class="row status-line"
        role="button"
        tabindex="0"
        @click=${() => this._moreInfo(ents.online ?? ents.health)}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this._moreInfo(ents.online ?? ents.health);
          }
        }}
      >
        <span
          class="dot ${status.kind === "online" ? "online" : status.kind === "degraded" ? "degraded" : ""}"
          aria-hidden="true"
        ></span>
        <span class="status-text">${statusLabel}</span>
        ${version
          ? html`<span class="muted small">Hermes ${version}</span>`
          : nothing}
        ${hasActivity
          ? html`<span class="spinner" aria-hidden="true"></span>`
          : nothing}
      </div>

      ${status.stale
        ? html`<div class="stale-note">${this._t("stale", {
            time: formatClock(this._maxLastUpdatedMs(ents) ?? now, lang),
          })}</div>`
        : nothing}

      <div class="lines">
        ${model
          ? html`<div class="line">
              <span class="label">${this._t("model")}</span>
              <span class="value">${model}</span>
            </div>`
          : nothing}

        <div class="line">
          ${hasActivity
            ? html`<span class="label">${this._t("running")}</span>
                <span class="value">
                  ${activeDelegations > 0
                    ? this._t("delegations_active", { n: activeDelegations })
                    : activeCount > 0
                      ? this._t("runs_active", { n: activeCount })
                      : this._t("running_generic")}
                </span>`
            : html`<span class="value muted">${this._t("idle")}</span>`}
        </div>

        ${nextJobName
          ? html`<div
              class="line tappable"
              role="button"
              tabindex="0"
              @click=${() => this._moreInfo(ents.nextJob)}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  this._moreInfo(ents.nextJob);
                }
              }}
            >
              <span class="label">${this._t("next_job")}</span>
              <span class="value">
                ${nextJobName}${nextJobTime != null
                  ? ` · ${relativeTime(nextJobTime, now, lang) ?? formatClock(nextJobTime, lang)}`
                  : ""}
              </span>
            </div>`
          : html`<div class="line">
              <span class="label muted">${this._t("next_job")}</span>
              <span class="value muted">${this._t("no_next_job")}</span>
            </div>`}
      </div>

      ${mode === "expanded" ? this._renderTiles(ents, {
        runs,
        activeDelegations,
        jobsActive: stateNumber(jobsActiveSo),
        jobsPaused: stateNumber(jobsPausedSo),
        jobsFailing: stateNumber(jobsFailingSo),
        platforms,
        degradedReason: status.kind === "degraded" ? status.reason : null,
      }) : nothing}

      ${this._renderExtraEntities(config.extra_entities)}

      ${lastRun || tokensText
        ? html`<div class="lines" style="margin-top: var(--ha-space-2, 8px)">
            <div class="row">
              <span
                class="tappable"
                role="button"
                tabindex="0"
                @click=${() => this._moreInfo(ents.tokens ?? ents.runs)}
                @keydown=${(e: KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    this._moreInfo(ents.tokens ?? ents.runs);
                  }
                }}
              >
                ${this._t("last")} ${lastRun?.title ?? this._t("untitled")}${tokensText
                  ? html` · ${tokensText} ${this._t("tokens")}`
                  : nothing}
              </span>
              ${showHistory && runs.length > 0
                ? html`<button
                    type="button"
                    class="history-toggle"
                    aria-expanded=${this._historyOpen ? "true" : "false"}
                    aria-label=${this._historyOpen
                      ? this._t("history_close")
                      : this._t("history_open")}
                    @click=${this._toggleHistory}
                    @keydown=${this._onToggleKeydown}
                  >
                    ${this._historyOpen ? "▴" : "▾"}
                  </button>`
                : nothing}
            </div>
            ${showSparkline && runs.length > 1
              ? this._renderSparkline(runs)
              : nothing}
            ${showHistory && this._historyOpen && runs.length > 0
              ? this._renderHistory(runs, now, lang)
              : nothing}
          </div>`
        : nothing}

      ${showButtons
        ? html`<div class="buttons">
            ${ents.runNow
              ? html`<button type="button" class="action" @click=${this._runNow}>
                  ${this._t("run_now")}
                </button>`
              : nothing}
            ${ents.runStop
              ? html`<button type="button" class="action" @click=${this._runStop}>
                  ${this._t("run_stop")}
                </button>`
              : nothing}
          </div>`
        : nothing}
    </ha-card>`;
  }

  private _renderTiles(
    ents: EntityMap,
    data: {
      runs: RunItem[];
      activeDelegations: number;
      jobsActive: number | null;
      jobsPaused: number | null;
      jobsFailing: number | null;
      platforms: { connected: number; attention: string[] };
      degradedReason: string | null;
    },
  ): TemplateResult {
    const lang = this._lang();
    const now = new Date();
    const todayRuns = data.runs.filter((r) => {
      if (r.started_at == null) return false;
      const d = new Date(r.started_at);
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    }).length;

    const warn =
      data.degradedReason != null ||
      data.platforms.attention.length > 0 ||
      (data.jobsFailing ?? 0) > 0;

    return html`<div class="tiles">
      <div class="tile" @click=${() => this._moreInfo(ents.runs ?? ents.tokens)}>
        <div class="tile-label">${this._t("tile_runs")}</div>
        <div class="tile-value">${formatNumber(todayRuns, lang)} ${this._t("today")}</div>
      </div>
      <div class="tile" @click=${() => this._moreInfo(ents.active)}>
        <div class="tile-label">${this._t("tile_delegations")}</div>
        <div class="tile-value">${formatNumber(data.activeDelegations, lang)}</div>
      </div>
      ${ents.jobsActive
        ? html`<div class="tile" @click=${() => this._moreInfo(ents.jobsActive)}>
            <div class="tile-label">${this._t("tile_jobs")}</div>
            <div class="tile-value">
              ${data.jobsActive != null ? formatNumber(data.jobsActive, lang) : "—"}
              ${data.jobsPaused
                ? html`<span class="muted small">
                    (${this._t("paused_count", { n: data.jobsPaused })})</span>`
                : nothing}
            </div>
          </div>`
        : nothing}
      ${ents.health
        ? html`<div class="tile" @click=${() => this._moreInfo(ents.health)}>
            <div class="tile-label">${this._t("tile_platforms")}</div>
            <div class="tile-value">
              ${this._t("connected_count", { n: formatNumber(data.platforms.connected, lang) })}
            </div>
          </div>`
        : nothing}
      ${warn
        ? html`<div class="tile warn">
            <div class="tile-label">⚠ ${this._t("attention")}</div>
            <div class="tile-value small">
              ${data.degradedReason ??
                (data.jobsFailing
                  ? this._t("failing_count", { n: data.jobsFailing })
                  : data.platforms.attention.join(", "))}
            </div>
          </div>`
        : nothing}
    </div>`;
  }

  private _renderExtraEntities(ids: string[] | undefined): TemplateResult | typeof nothing {
    const hass = this.hass;
    if (!ids || ids.length === 0 || !hass) return nothing;
    const chips: TemplateResult[] = [];
    for (const id of ids) {
      const so = hass.states?.[id];
      if (!so) continue;
      const unit = typeof so.attributes?.["unit_of_measurement"] === "string"
        ? ` ${so.attributes["unit_of_measurement"]}`
        : "";
      chips.push(html`<span class="chip" @click=${() => this._moreInfo(id)}>
        ${this._entityName(so)}: ${so.state}${unit}
      </span>`);
    }
    return chips.length > 0 ? html`<div class="extra-row">${chips}</div>` : nothing;
  }

  private _renderSparkline(runs: RunItem[]): TemplateResult {
    const values = sparklineValues(runs);
    const max = Math.max(...values, 1);
    const w = 100;
    const h = 24;
    const pts = values
      .map((v, i) => {
        const x = values.length > 1 ? (i / (values.length - 1)) * w : w / 2;
        const y = h - (v / max) * (h - 2) - 1;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    return html`<svg
      class="sparkline"
      viewBox="0 0 ${w} ${h}"
      preserveAspectRatio="none"
      role="img"
      aria-label="Token-Verlauf"
    >
      <polyline points=${pts}></polyline>
    </svg>`;
  }

  private _renderHistory(runs: RunItem[], now: number, lang: Lang): TemplateResult {
    const items = runs.map((r) => {
      const time = relativeTime(r.started_at, now, lang) ?? "";
      const source = r.source ? this._t(`source_${r.source}` as MsgKey) : "";
      const tokens = formatTokensCompact(r.total_tokens, lang);
      return html`<li tabindex="0">
        <span class="h-title">${r.title ?? this._t("untitled")}</span>
        <span class="h-meta">${time}${source ? ` · ${source}` : ""} · ${tokens} ${this._t("tokens")}</span>
      </li>`;
    });
    return html`<ul class="history" @keydown=${this._onHistoryKeydown}>${items}</ul>`;
  }
}

/* ------------------------------------------------------------------ */
/* Registrierung                                                       */
/* ------------------------------------------------------------------ */

window.customCards = window.customCards || [];
window.customCards.push({
  type: "hermes-status-card",
  name: "Hermes status",
  description:
    "Status eines selbst gehosteten Hermes Agent: online/degraded/offline, aktueller Run, nächster Cron-Job, Token-Verbrauch und Verlauf. Liest nur HA-Entities.",
  preview: true,
  documentationURL: "https://github.com/strhwste/ha-hermes-card",
  // Nur für Entities mit 'hermes' in der ID + passender Domain vorschlagen.
  // Defensive try/catch: eine werfende Implementierung killt sonst die
  // komplette Community-Sektion im Card-Picker.
  getEntitySuggestion: (hass: unknown, entityId: string) => {
    try {
      if (typeof entityId !== "string" || !entityId.includes("hermes")) return null;
      const domain = entityId.split(".")[0];
      const states = (hass as { states?: Record<string, unknown> } | null)?.states;
      if (!states || !states[entityId]) return null;
      if (domain !== "binary_sensor" && domain !== "sensor" && domain !== "rest_command") {
        return null;
      }
      if (!entityId.includes("hermes")) return null;
      return {
        config: { type: "custom:hermes-status-card" },
        label: `Hermes status (${entityId})`,
      };
    } catch {
      return null;
    }
  },
});

declare global {
  interface HTMLElementTagNameMap {
    "hermes-status-card": HermesStatusCard;
  }
}