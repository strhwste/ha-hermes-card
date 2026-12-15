/**
 * Kleines de/en-Wörterbuch für die Hermes-Statuskarte.
 * Auswahl über hass.language ('de*' -> de, sonst en).
 * Pure Funktionen, kein DOM/hass — unit-testbar.
 */

export type Lang = "de" | "en";

export const translations = {
  de: {
    // Zustände
    online: "Online",
    no_entities: "Keine Hermes-Entities gefunden",
    offline: "Offline",
    offline_since: "Offline — seit {time} nicht erreichbar",
    degraded: "Eingeschränkt",
    degraded_reason: "Eingeschränkt — {reason}",
    unknown: "Unbekannt",
    attention: "Plattform-Warnung",
    stale: "Daten veraltet (seit {time})",
    // Aktivität
    running: "Läuft:",
    running_generic: "Aktivität läuft",
    runs_active: "{n} aktive Läufe",
    delegations_active: "{n} aktive Delegationen",
    idle: "Kein aktiver Lauf",
    // Modell / Jobs
    model: "Modell",
    next_job: "Nächster Job:",
    no_next_job: "Kein Job geplant",
    // Verlauf
    last: "Zuletzt:",
    tokens: "Tokens",
    untitled: "(ohne Titel)",
    no_runs: "Keine Läufe aufgezeichnet",
    history_open: "Verlauf anzeigen",
    history_close: "Verlauf ausblenden",
    // Kacheln (erweitert)
    tile_runs: "Runs",
    tile_delegations: "Delegationen",
    tile_jobs: "Jobs",
    tile_platforms: "Plattformen",
    today: "heute",
    paused_count: "{n} pausiert",
    failing_count: "{n} fehlerhaft",
    connected_count: "{n} verbunden",
    none: "—",
    // Quellen
    source_cron: "Cron",
    source_telegram: "Telegram",
    source_subagent: "Delegation",
    source_api_server: "API",
    source_tui: "CLI",
    source_local: "Lokal",
    source_desktop: "Desktop",
    // Aktionen
    run_now: "Run starten",
    run_stop: "Run stoppen",
    run_stop_confirm: "Run wirklich stoppen? (nur API-Runs)",
    confirm: "Bestätigen",
    cancel: "Abbrechen",
    // Relative Zeiten
    just_now: "gerade",
    minutes_ago: "vor {n} Min.",
    hours_ago: "vor {n} Std.",
    days_ago: "vor {n} Tg.",
    in_minutes: "in {n} Min.",
    in_hours: "in {n} Std.",
    in_days: "in {n} Tg.",
    // Editor-Labels
    label_entity_online: "Online-Binary-Sensor",
    label_entity_health: "Health-Sensor",
    label_entity_health_reason: "Health-Grund-Sensor",
    label_entity_active: "Aktivitäts-Sensor",
    label_entity_runs: "Runs-Sensor",
    label_entity_tokens: "Token-Sensor (letzter Lauf)",
    label_entity_last_activity: "Letzte Aktivität",
    label_entity_version: "Versions-Sensor",
    label_entity_model: "Modell-Sensor",
    label_entity_jobs_active: "Aktive Jobs",
    label_entity_jobs_paused: "Pausierte Jobs",
    label_entity_jobs_failing: "Fehlerhafte Jobs",
    label_entity_next_job: "Nächster Job (Name)",
    label_entity_next_job_time: "Nächster Job (Zeit)",
    label_entity_run_now: "rest_command: Run starten",
    label_entity_run_stop: "rest_command: Run stoppen",
    label_mode: "Darstellung",
    mode_auto: "Auto",
    mode_compact: "Kompakt",
    mode_expanded: "Erweitert",
    label_history: "Verlauf anzeigen",
    label_max_runs: "Runs im Verlauf (10–20)",
    label_sparkline: "Mini-Sparkline",
    label_buttons: "Aktionstasten",
    label_stale: "Veraltet-nach (Minuten)",
    label_extra_entities: "Extra-Entities",
    helper_entities: "Leer lassen für automatische Erkennung.",
  },
  en: {
    online: "Online",
    no_entities: "No Hermes entities found",
    offline: "Offline",
    offline_since: "Offline — unreachable since {time}",
    degraded: "Degraded",
    degraded_reason: "Degraded — {reason}",
    unknown: "Unknown",
    attention: "Platform warning",
    stale: "Data stale (since {time})",
    running: "Running:",
    running_generic: "Activity in progress",
    runs_active: "{n} active runs",
    delegations_active: "{n} active delegations",
    idle: "No active run",
    model: "Model",
    next_job: "Next job:",
    no_next_job: "No jobs scheduled",
    last: "Last:",
    tokens: "tokens",
    untitled: "(untitled)",
    no_runs: "No runs recorded",
    history_open: "Show history",
    history_close: "Hide history",
    tile_runs: "Runs",
    tile_delegations: "Delegations",
    tile_jobs: "Jobs",
    tile_platforms: "Platforms",
    today: "today",
    paused_count: "{n} paused",
    failing_count: "{n} failing",
    connected_count: "{n} connected",
    none: "—",
    source_cron: "Cron",
    source_telegram: "Telegram",
    source_subagent: "Delegation",
    source_api_server: "API",
    source_tui: "CLI",
    source_local: "Local",
    source_desktop: "Desktop",
    run_now: "Start run",
    run_stop: "Stop run",
    run_stop_confirm: "Really stop the run? (API runs only)",
    confirm: "Confirm",
    cancel: "Cancel",
    just_now: "just now",
    minutes_ago: "{n} min ago",
    hours_ago: "{n} h ago",
    days_ago: "{n} d ago",
    in_minutes: "in {n} min",
    in_hours: "in {n} h",
    in_days: "in {n} d",
    label_entity_online: "Online binary sensor",
    label_entity_health: "Health sensor",
    label_entity_health_reason: "Health reason sensor",
    label_entity_active: "Activity sensor",
    label_entity_runs: "Runs sensor",
    label_entity_tokens: "Token sensor (last run)",
    label_entity_last_activity: "Last activity",
    label_entity_version: "Version sensor",
    label_entity_model: "Model sensor",
    label_entity_jobs_active: "Active jobs",
    label_entity_jobs_paused: "Paused jobs",
    label_entity_jobs_failing: "Failing jobs",
    label_entity_next_job: "Next job (name)",
    label_entity_next_job_time: "Next job (time)",
    label_entity_run_now: "rest_command: start run",
    label_entity_run_stop: "rest_command: stop run",
    label_mode: "Layout",
    mode_auto: "Auto",
    mode_compact: "Compact",
    mode_expanded: "Expanded",
    label_history: "Show history",
    label_max_runs: "Runs in history (10–20)",
    label_sparkline: "Mini sparkline",
    label_buttons: "Action buttons",
    label_stale: "Stale after (minutes)",
    label_extra_entities: "Extra entities",
    helper_entities: "Leave empty for automatic detection.",
  },
} as const;

export type MsgKey = keyof (typeof translations)["de"];

/** 'de'/'de-DE'/… -> de, alles andere -> en. */
export function pickLang(language?: string | null): Lang {
  return typeof language === "string" && language.toLowerCase().startsWith("de")
    ? "de"
    : "en";
}

/** Übersetzt mit einfacher {placeholder}-Ersetzung. */
export function translate(
  lang: Lang,
  key: MsgKey,
  values?: Record<string, string | number>,
): string {
  const table: Record<string, string> = translations[lang] as unknown as Record<string, string>;
  let text = table[key] ?? (translations.en as unknown as Record<string, string>)[key] ?? key;
  if (values) {
    for (const [k, v] of Object.entries(values)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}