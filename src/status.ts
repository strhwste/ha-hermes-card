/**
 * Pure Logik der Hermes-Statuskarte — KEIN DOM, KEIN hass-Zugriff
 * (nur normale Objekte), damit alles unit-testbar ist.
 *
 * Zeitformate: Sessions tragen Epoch-Floats (Sekunden, UTC),
 * Jobs/Entities ISO-8601 mit TZ — parseTime() behandelt beides.
 */

import { type Lang, translate } from "./i18n";

/* ------------------------------------------------------------------ */
/* Typen                                                               */
/* ------------------------------------------------------------------ */

export interface StateObject {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
  last_changed?: string;
  last_updated?: string;
}

export interface HassLike {
  states: Record<string, StateObject | undefined>;
  language?: string;
  config?: { language?: string; timezone?: string };
  callService?: (
    domain: string,
    service: string,
    data?: Record<string, unknown>,
    target?: Record<string, unknown>,
  ) => Promise<unknown>;
  formatEntityName?: (stateObj: StateObject) => string;
  formatEntityState?: (stateObj: StateObject) => string;
}

export interface RunItem {
  id: string | null;
  title: string | null;
  source: string | null;
  model: string | null;
  started_at: number | null; // Epoch-ms
  ended_at: number | null; // Epoch-ms oder null (läuft)
  duration_s: number | null;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  reasoning_tokens: number;
  total_tokens: number; // input + output (Cache/Reasoning bewusst NICHT mitgezählt)
  running: boolean;
}

export interface StatusInput {
  now: number; // Epoch-ms
  lang: Lang;
  /** State des Online-Binary-Sensors; fehlt/undefined/off/unavailable/unknown -> offline */
  onlineState?: string | null;
  /** last_changed des Online-Binary-Sensors (Epoch-ms) */
  onlineLastChanged?: number | null;
  /** State des Health-Sensors ("ok" | "degraded" | ...) */
  healthState?: string | null;
  /** readiness.status aus den Health-Attributen */
  readinessStatus?: string | null;
  /** Klartext-Grund aus sensor.hermes_health_reason */
  reasonText?: string | null;
  /** readiness.checks (Name -> {status, detail?, used_percent?}) */
  checks?: Record<string, ReadinessCheck> | null;
  /** Maximale last_updated aller hermes-Entities (Epoch-ms) */
  lastUpdatedMs?: number | null;
  /** Veraltedatum in ms (stale_after_minutes * 60000) */
  staleAfterMs: number;
}

export interface ReadinessCheck {
  status?: string;
  detail?: string;
  used_percent?: number;
  [key: string]: unknown;
}

export interface DerivedStatus {
  kind: "online" | "degraded" | "offline";
  /** Klartext-Grund bei degraded */
  reason: string | null;
  /** Lokализierte Uhrzeit (HH:MM) ab wann offline, sonst null */
  offlineSince: string | null;
  /** Daten älter als stale_after */
  stale: boolean;
}

/* ------------------------------------------------------------------ */
/* Zeit + Zahlen (rein, lokalisiert)                                   */
/* ------------------------------------------------------------------ */

/** Epoch-Sekunden (Float), ISO-String oder Date -> Epoch-ms. null wenn unparsebar. */
export function parseTime(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    // Hermes nutzt Epoch-Sekunden; Werte ab 1e12 bereits ms annehmen.
    return value < 1e12 ? value * 1000 : value;
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") {
    const t = Date.parse(value);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

/** Lokalisierte Uhrzeit HH:MM. */
export function formatClock(ms: number, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

/** Relative Zeit in der HA-Sprache; null wenn unparsebar. */
export function relativeTime(value: unknown, nowMs: number, lang: Lang): string | null {
  const ms = parseTime(value);
  if (ms == null) return null;
  const diff = nowMs - ms;
  const abs = Math.abs(diff);
  if (abs < 60_000) return translate(lang, "just_now");
  const min = Math.max(1, Math.round(abs / 60_000));
  if (abs < 3_600_000) {
    return translate(lang, diff >= 0 ? "minutes_ago" : "in_minutes", { n: min });
  }
  const h = Math.max(1, Math.round(abs / 3_600_000));
  if (abs < 86_400_000) {
    return translate(lang, diff >= 0 ? "hours_ago" : "in_hours", { n: h });
  }
  const d = Math.max(1, Math.round(abs / 86_400_000));
  return translate(lang, diff >= 0 ? "days_ago" : "in_days", { n: d });
}

/** Kompakte, lokalisierte Token-Zahl: 48200 -> "48,2k" (de) / "48.2k" (en). */
export function formatTokensCompact(n: number, lang: Lang): string {
  const locale = lang === "de" ? "de-DE" : "en-US";
  if (!Number.isFinite(n)) return "0";
  const fmt = (v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v);
  const abs = Math.abs(n);
  if (abs < 1_000) return fmt(n);
  if (abs < 1_000_000) return `${fmt(n / 1_000)}k`;
  return `${fmt(n / 1_000_000)}M`;
}

/** Serialisierte Größe in Bytes (fürs 16-KiB-Budget). */
export function serializedSizeBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

/** Lokalisierte Zahl für Kacheln/Tiles. */
export function formatNumber(n: number, lang: Lang): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US").format(n);
}

/* ------------------------------------------------------------------ */
/* Runs                                                                */
/* ------------------------------------------------------------------ */

function numOr0(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function strOrNull(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

function toRunItem(row: unknown): RunItem | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const started = parseTime(r.started_at);
  const ended = parseTime(r.ended_at);
  const input = numOr0(r.input_tokens);
  const output = numOr0(r.output_tokens);
  return {
    id: strOrNull(r.id),
    title: strOrNull(r.title),
    source: strOrNull(r.source),
    model: strOrNull(r.model),
    started_at: started,
    ended_at: ended,
    duration_s: started != null && ended != null ? Math.max(0, (ended - started) / 1000) : null,
    input_tokens: input,
    output_tokens: output,
    cache_read_tokens: numOr0(r.cache_read_tokens),
    reasoning_tokens: numOr0(r.reasoning_tokens),
    total_tokens: input + output,
    running: ended == null,
  };
}

/**
 * Rohzeilen (Sessions-API `data` oder getrimmtes `runs`-Attribut) ->
 * sortierte, getrimmte RunList. Fehlende/null Token-Felder werden zu 0.
 */
export function buildRunList(raw: unknown, maxRuns: number): RunItem[] {
  const rows = Array.isArray(raw) ? raw : [];
  const limit = Math.min(20, Math.max(10, Math.trunc(maxRuns) || 12));
  const items: RunItem[] = [];
  for (const row of rows) {
    const item = toRunItem(row);
    if (item) items.push(item);
  }
  items.sort((a, b) => (b.started_at ?? 0) - (a.started_at ?? 0));
  return items.slice(0, limit);
}

/** Token-Werte chronologisch (älteste zuerst) für die Sparkline. */
export function sparklineValues(runs: RunItem[]): number[] {
  return [...runs].sort((a, b) => (a.started_at ?? 0) - (b.started_at ?? 0)).map((r) => r.total_tokens);
}

/* ------------------------------------------------------------------ */
/* Status-Ableitung                                                    */
/* ------------------------------------------------------------------ */

const CHECK_LABELS: Record<Lang, Record<string, string>> = {
  de: { disk: "Festplatte", state_db: "Datenbank", model: "Modell", gateway: "Gateway" },
  en: { disk: "Disk", state_db: "Database", model: "Model", gateway: "Gateway" },
};

function deriveReasonFromChecks(checks: Record<string, ReadinessCheck> | null | undefined, lang: Lang): string | null {
  if (!checks || typeof checks !== "object") return null;
  for (const [name, check] of Object.entries(checks)) {
    if (!check || typeof check !== "object") continue;
    const s = typeof check.status === "string" ? check.status : null;
    if (!s || s === "ok") continue;
    const label = CHECK_LABELS[lang][name] ?? name;
    if (typeof check.used_percent === "number") {
      return `${label} ${Math.round(check.used_percent)} %`;
    }
    if (typeof check.detail === "string" && check.detail.length > 0) {
      return `${label}: ${check.detail}`;
    }
    return `${label}: ${s}`;
  }
  return null;
}

/**
 * Kern-Zustandsableitung.
 * - Online-Binary-Sensor fehlt oder ist off/unavailable/unknown -> offline
 *   (ruhig grau; offlineSince = last_changed als HH:MM).
 * - online + Health "degraded" (HTTP 200 Caveat!) oder readiness.status degraded -> degraded.
 * - sonst online.
 * - stale, wenn lastUpdatedMs älter als staleAfterMs.
 */
export function deriveStatus(input: StatusInput): DerivedStatus {
  const { now, lang, onlineState, staleAfterMs } = input;
  const offline =
    onlineState == null ||
    onlineState === "off" ||
    onlineState === "unavailable" ||
    onlineState === "unknown";
  if (offline) {
    return {
      kind: "offline",
      reason: null,
      offlineSince:
        input.onlineLastChanged != null && Number.isFinite(input.onlineLastChanged)
          ? formatClock(input.onlineLastChanged, lang)
          : null,
      stale: false,
    };
  }
  const degraded = input.healthState === "degraded" || input.readinessStatus === "degraded";
  let reason: string | null = null;
  if (degraded) {
    reason =
      (typeof input.reasonText === "string" && input.reasonText.length > 0 ? input.reasonText : null) ??
      deriveReasonFromChecks(input.checks, lang);
  }
  const stale =
    input.lastUpdatedMs != null &&
    Number.isFinite(input.lastUpdatedMs) &&
    now - input.lastUpdatedMs > staleAfterMs;
  return { kind: degraded ? "degraded" : "online", reason, offlineSince: null, stale };
}

/* ------------------------------------------------------------------ */
/* Plattformen                                                         */
/* ------------------------------------------------------------------ */

export interface PlatformSummary {
  connected: number;
  attention: string[];
}

/** Zählt verbundene Plattformen und sammelt needs_attention-Namen. */
export function summarizePlatforms(platforms: unknown): PlatformSummary {
  const out: PlatformSummary = { connected: 0, attention: [] };
  if (!platforms || typeof platforms !== "object") return out;
  for (const [name, p] of Object.entries(platforms as Record<string, unknown>)) {
    if (!p || typeof p !== "object") continue;
    const plat = p as { state?: unknown; needs_attention?: unknown };
    if (plat.state === "connected") out.connected += 1;
    if (plat.needs_attention === true) out.attention.push(name);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Entity-Auflösung (Auto-Erkennung)                                   */
/* ------------------------------------------------------------------ */

export interface EntityMap {
  online: string | null;
  health: string | null;
  healthReason: string | null;
  active: string | null;
  runs: string | null;
  tokens: string | null;
  lastActivity: string | null;
  version: string | null;
  model: string | null;
  jobsActive: string | null;
  jobsPaused: string | null;
  jobsFailing: string | null;
  nextJob: string | null;
  nextJobTime: string | null;
  runNow: string | null;
  runStop: string | null;
  /** True, wenn mindestens eine Hermes-Entity gefunden wurde */
  anyFound: boolean;
}

export interface CardConfigLike {
  entity_online?: string;
  entity_health?: string;
  entity_health_reason?: string;
  entity_active?: string;
  entity_runs?: string;
  entity_tokens?: string;
  entity_last_activity?: string;
  entity_version?: string;
  entity_model?: string;
  entity_jobs_active?: string;
  entity_jobs_paused?: string;
  entity_jobs_failing?: string;
  entity_next_job?: string;
  entity_next_job_time?: string;
  entity_run_now?: string;
  entity_run_stop?: string;
}

function pick(hass: HassLike | null | undefined, ...candidates: (string | undefined)[]): string | null {
  for (const c of candidates) {
    if (typeof c === "string" && c.length > 0 && hass?.states && hass.states[c]) return c;
  }
  return null;
}

/**
 * Reihenfolge (PLAN §4): konfigurierte IDs -> Paket-Defaults ->
 * Fremd-Integrationen (WolframRavenwolf / TopherMayor / rusty4444) -> null.
 * Fehlende Entity => null (Bereich wird ausgeblendet, nie ein Fehler).
 */
export function resolveEntities(hass: HassLike | null | undefined, config: CardConfigLike): EntityMap {
  const states = hass?.states ?? {};
  const fuzzy = (predicate: (id: string) => boolean): string | null => {
    for (const id of Object.keys(states)) {
      if (predicate(id)) return id;
    }
    return null;
  };

  // Online: Paket-Default, WolframRavenwolf, dann beliebiges hermes-Binary-Sensor-Item.
  const online =
    pick(hass, config.entity_online, "binary_sensor.hermes_online", "binary_sensor.hermes_agent_api_connectivity") ??
    fuzzy((id) => id.startsWith("binary_sensor.") && id.includes("hermes") && /(online|connectivity)/.test(id)) ??
    fuzzy((id) => id.startsWith("binary_sensor.") && id.includes("hermes"));

  const health =
    pick(hass, config.entity_health, "sensor.hermes_health", "sensor.hermes_agent_health", "sensor.hermes_gateway_status") ??
    fuzzy((id) => id.startsWith("sensor.") && id.includes("hermes") && id.includes("health"));

  const model =
    pick(hass, config.entity_model, "sensor.hermes_model") ??
    fuzzy((id) => id.startsWith("sensor.") && id.includes("hermes") && id.endsWith("model"));

  const map: EntityMap = {
    online,
    health,
    healthReason: pick(hass, config.entity_health_reason, "sensor.hermes_health_reason"),
    active:
      pick(hass, config.entity_active, "sensor.hermes_active", "sensor.hermes_active_threads") ??
      fuzzy((id) => id.startsWith("sensor.") && id.includes("hermes") && /(active|running)/.test(id)),
    runs: pick(hass, config.entity_runs, "sensor.hermes_runs"),
    tokens: pick(hass, config.entity_tokens, "sensor.hermes_last_run_tokens"),
    lastActivity: pick(hass, config.entity_last_activity, "sensor.hermes_last_activity"),
    version: pick(hass, config.entity_version, "sensor.hermes_version"),
    model,
    jobsActive: pick(hass, config.entity_jobs_active, "sensor.hermes_jobs_active"),
    jobsPaused: pick(hass, config.entity_jobs_paused, "sensor.hermes_jobs_paused"),
    jobsFailing: pick(hass, config.entity_jobs_failing, "sensor.hermes_jobs_failing"),
    nextJob: pick(hass, config.entity_next_job, "sensor.hermes_next_job"),
    nextJobTime: pick(hass, config.entity_next_job_time, "sensor.hermes_next_job_time"),
    runNow: pick(hass, config.entity_run_now, "rest_command.hermes_job_run_now"),
    runStop: pick(hass, config.entity_run_stop, "rest_command.hermes_run_stop"),
    anyFound: false,
  };
  map.anyFound = Object.entries(map).some(([k, v]) => k !== "anyFound" && v != null);
  return map;
}

/* ------------------------------------------------------------------ */
/* Hilfsleser (rein, mit hass.states als单纯es Objekt)                 */
/* ------------------------------------------------------------------ */

export function getState(hass: HassLike | null | undefined, id: string | null): StateObject | null {
  if (!hass || !id) return null;
  return hass.states?.[id] ?? null;
}

/** Number aus Entity-State (NaN -> null). */
export function stateNumber(so: StateObject | null): number | null {
  if (!so) return null;
  const n = Number(so.state);
  return Number.isFinite(n) ? n : null;
}

/** Attribut als Number (fehlend/null/NaN -> 0). */
export function numAttr(so: StateObject | null, attr: string): number {
  const v = so?.attributes?.[attr];
  return numOr0(v);
}