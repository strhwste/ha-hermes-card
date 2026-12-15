/**
 * Unit-Tests der reinen Logik (src/status.ts) MIT den Fixture-JSONs.
 * Fixtures: tests/fixtures/*.json (sanitisiert, strukturell echt).
 */

import { describe, expect, it } from "vitest";

import healthDetailedFixture from "./fixtures/health_detailed.json";
import sessionsFixture from "./fixtures/sessions.json";

import {
  buildRunList,
  deriveStatus,
  formatClock,
  formatNumber,
  formatTokensCompact,
  parseTime,
  relativeTime,
  resolveEntities,
  serializedSizeBytes,
  sparklineValues,
  summarizePlatforms,
  type HassLike,
} from "../src/status";
import { pickLang, translate } from "../src/i18n";

function healthDetailed(): Record<string, unknown> {
  return healthDetailedFixture as unknown as Record<string, unknown>;
}

function sessions(): Record<string, unknown> {
  return sessionsFixture as unknown as Record<string, unknown>;
}

/* ------------------------------------------------------------------ */
/* parseTime / Formate                                                 */
/* ------------------------------------------------------------------ */

describe("parseTime", () => {
  it("behandelt Epoch-Floats (Sekunden, UTC) wie die Sessions-API", () => {
    expect(parseTime(1797342697.8)).toBe(1797342697800);
  });

  it("behandelt ISO-8601 mit TZ wie die Jobs-API", () => {
    expect(parseTime("2026-12-20T08:00:00+01:00")).toBe(Date.parse("2026-12-20T07:00:00Z"));
  });

  it("liefert null für Müll", () => {
    expect(parseTime(null)).toBeNull();
    expect(parseTime(undefined)).toBeNull();
    expect(parseTime("kein datum")).toBeNull();
    expect(parseTime(NaN)).toBeNull();
  });
});

describe("formatTokensCompact", () => {
  it("kompakt + lokalisiert (de)", () => {
    expect(formatTokensCompact(48200, "de")).toBe("48,2k");
    expect(formatTokensCompact(999, "de")).toBe("999");
    expect(formatTokensCompact(1500000, "de")).toBe("1,5M");
  });

  it("kompakt + lokalisiert (en)", () => {
    expect(formatTokensCompact(48200, "en")).toBe("48.2k");
  });

  it("Null/NaN -> 0", () => {
    expect(formatTokensCompact(0, "de")).toBe("0");
    expect(formatTokensCompact(NaN, "de")).toBe("0");
  });
});

describe("formatNumber", () => {
  it("lokalisiert", () => {
    expect(formatNumber(1234, "de")).toBe("1.234");
    expect(formatNumber(1234, "en")).toBe("1,234");
  });
});

describe("relativeTime", () => {
  const now = Date.parse("2026-12-15T15:00:00Z");

  it("vergangene Zeiten relativ, in HA-Sprache", () => {
    expect(relativeTime(now - 30_000, now, "de")).toBe("gerade");
    expect(relativeTime(now - 5 * 60_000, now, "de")).toBe("vor 5 Min.");
    expect(relativeTime(now - 3 * 3_600_000, now, "de")).toBe("vor 3 Std.");
    expect(relativeTime(now - 2 * 86_400_000, now, "de")).toBe("vor 2 Tg.");
    expect(relativeTime(now - 5 * 60_000, now, "en")).toBe("5 min ago");
  });

  it("zukünftige Zeiten (nächster Job)", () => {
    expect(relativeTime(now + 2 * 3_600_000, now, "de")).toBe("in 2 Std.");
  });

  it("akzeptiert Epoch-Floats und ISO", () => {
    expect(relativeTime(1797342697.8, now, "de")).toContain("vor");
    expect(relativeTime("2026-12-15T14:55:00Z", now, "de")).toBe("vor 5 Min.");
  });

  it("null bei unparsebarem Wert", () => {
    expect(relativeTime(null, now, "de")).toBeNull();
  });
});

describe("formatClock", () => {
  it("HH:MM lokalisiert", () => {
    const t = Date.parse("2026-12-15T14:02:30Z");
    expect(formatClock(t, "de")).toMatch(/14|15|16/);
    expect(formatClock(t, "en")).toMatch(/:/);
  });
});

/* ------------------------------------------------------------------ */
/* deriveStatus                                                        */
/* ------------------------------------------------------------------ */

describe("deriveStatus", () => {
  const base = {
    now: Date.parse("2026-12-15T15:00:00Z"),
    lang: "de" as const,
    onlineState: "on",
    healthState: "ok",
    readinessStatus: "ok",
    staleAfterMs: 4 * 60_000,
  };

  it("ok-Status aus health_detailed.json", () => {
    const hd = healthDetailed();
    const readiness = hd["readiness"] as {
      status: string;
      checks: Record<string, { status: string }>;
    };
    const s = deriveStatus({
      ...base,
      healthState: hd["status"] as string,
      readinessStatus: readiness.status,
      checks: readiness.checks,
    });
    expect(s.kind).toBe("online");
    expect(s.reason).toBeNull();
    expect(s.stale).toBe(false);
  });

  it("degraded-Mutation: ein Check auf degraded -> degraded mit Grund", () => {
    const hd = healthDetailed();
    const readiness = hd["readiness"] as {
      status: string;
      checks: Record<string, { status: string; used_percent?: number }>;
    };
    readiness.checks["disk"] = { status: "degraded", used_percent: 93 };
    const s = deriveStatus({
      ...base,
      healthState: "degraded",
      readinessStatus: "degraded",
      checks: readiness.checks,
    });
    expect(s.kind).toBe("degraded");
    expect(s.reason).toContain("93");
  });

  it("degraded mit Klartext-Grund aus sensor.hermes_health_reason", () => {
    const s = deriveStatus({
      ...base,
      healthState: "degraded",
      readinessStatus: "degraded",
      reasonText: "Push-Adapter nicht verfügbar",
    });
    expect(s.kind).toBe("degraded");
    expect(s.reason).toBe("Push-Adapter nicht verfügbar");
  });

  it("degraded kommt mit HTTP 200: Status-Feld zählt, nicht der Code", () => {
    // health_detailed liefert status:'ok' nur wenn ALLE checks ok sind;
    // eine Mutation eines Checks auf degraded muss den Gesamtauschlag kippen.
    const hd = healthDetailed();
    const readiness = hd["readiness"] as {
      checks: Record<string, { status: string }>;
    };
    expect(hd["status"]).toBe("ok");
    readiness.checks["model"] = { status: "degraded" };
    const anyDegraded = Object.values(readiness.checks).some((c) => c.status !== "ok");
    const s = deriveStatus({
      ...base,
      healthState: anyDegraded ? "degraded" : "ok",
      readinessStatus: anyDegraded ? "degraded" : "ok",
      checks: readiness.checks,
    });
    expect(s.kind).toBe("degraded");
  });

  it("offline: Binary-Sensor off", () => {
    const s = deriveStatus({ ...base, onlineState: "off" });
    expect(s.kind).toBe("offline");
    expect(s.offlineSince).toBeNull();
  });

  it("offline: Entity fehlt / unavailable / unknown", () => {
    expect(deriveStatus({ ...base, onlineState: null }).kind).toBe("offline");
    expect(deriveStatus({ ...base, onlineState: undefined }).kind).toBe("offline");
    expect(deriveStatus({ ...base, onlineState: "unavailable" }).kind).toBe("offline");
    expect(deriveStatus({ ...base, onlineState: "unknown" }).kind).toBe("offline");
  });

  it("offline mit 'seit HH:MM' aus last_changed", () => {
    const lastChanged = Date.parse("2026-12-15T14:02:00Z");
    const s = deriveStatus({ ...base, onlineState: "off", onlineLastChanged: lastChanged });
    expect(s.kind).toBe("offline");
    expect(s.offlineSince).toMatch(/^\d{2}:\d{2}$/);
  });

  it("Daten veraltet, wenn last_updated älter als stale_after", () => {
    const fresh = base.now - 60_000;
    const old = base.now - 10 * 60_000;
    expect(deriveStatus({ ...base, lastUpdatedMs: fresh }).stale).toBe(false);
    expect(deriveStatus({ ...base, lastUpdatedMs: old }).stale).toBe(true);
    expect(deriveStatus({ ...base, lastUpdatedMs: null }).stale).toBe(false);
  });

  it("wirft nie für fehlende Felder", () => {
    expect(() => deriveStatus({ now: base.now, lang: "de", staleAfterMs: 1 })).not.toThrow();
  });
});

/* ------------------------------------------------------------------ */
/* buildRunList                                                        */
/* ------------------------------------------------------------------ */

describe("buildRunList", () => {
  it("baut die Liste aus den Sessions-Fixtures (Sortierung + Trimmen)", () => {
    const data = (sessions()["data"] as unknown[]);
    const runs = buildRunList(data, 12);
    expect(runs).toHaveLength(12);
    for (let i = 1; i < runs.length; i++) {
      expect((runs[i - 1].started_at ?? 0)).toBeGreaterThanOrEqual(runs[i].started_at ?? 0);
    }
  });

  it("total_tokens = input + output (keine Doppelzählung von Cache/Reasoning)", () => {
    const runs = buildRunList(sessions()["data"], 20);
    const r = runs[0];
    expect(r.total_tokens).toBe(r.input_tokens + r.output_tokens);
  });

  it("läuft-Zeile: ended_at == null -> running", () => {
    const data = sessions()["data"] as Array<Record<string, unknown>>;
    const running = data.filter((r) => r["ended_at"] == null);
    const runs = buildRunList(data, 20);
    expect(runs.some((r) => r.running)).toBe(running.length > 0);
    for (const r of runs.filter((x) => x.running)) {
      expect(r.ended_at).toBeNull();
    }
  });

  it("fehlende/null Token-Felder -> 0, kein Crash", () => {
    const mutated = [
      { id: "a", started_at: 100.0, ended_at: 200.0, title: "x", source: "cron" },
      { id: "b", started_at: 300.0, ended_at: null, input_tokens: null, output_tokens: undefined },
    ];
    const runs = buildRunList(mutated, 10);
    // Sortierung ist started_at-absteigend: Zeile b (300) steht vorn.
    expect(runs[0].id).toBe("b");
    expect(runs[0].total_tokens).toBe(0);
    expect(runs[0].input_tokens).toBe(0);
    expect(runs[0].running).toBe(true);
    expect(runs[1].input_tokens).toBe(0);
  });

  it("leerer Verlauf (data: []) -> []", () => {
    expect(buildRunList([], 12)).toEqual([]);
    expect(buildRunList(null, 12)).toEqual([]);
    expect(buildRunList(undefined, 12)).toEqual([]);
  });

  it("max_runs-Grenzen 10–20 werden erzwungen", () => {
    const data = sessions()["data"] as unknown[];
    expect(buildRunList(data, 5)).toHaveLength(10);
    expect(buildRunList(data, 20)).toHaveLength(20);
    expect(buildRunList(data, 99)).toHaveLength(20);
  });

  it("Größenbudget: 20 Einträge < 16 KiB serialisiert", () => {
    const data = sessions()["data"] as unknown[];
    const runs = buildRunList(data, 20);
    const bytes = serializedSizeBytes(runs);
    expect(runs).toHaveLength(20);
    expect(bytes).toBeLessThan(16 * 1024);
  });

  it("sparklineValues chronologisch (älteste zuerst)", () => {
    const runs = buildRunList(sessions()["data"], 12);
    const vals = sparklineValues(runs);
    expect(vals).toHaveLength(runs.length);
    const chronological = [...runs].sort((a, b) => (a.started_at ?? 0) - (b.started_at ?? 0));
    expect(vals).toEqual(chronological.map((r) => r.total_tokens));
  });
});

/* ------------------------------------------------------------------ */
/* summarizePlatforms                                                  */
/* ------------------------------------------------------------------ */

describe("summarizePlatforms", () => {
  it("zählt connected und sammelt needs_attention (Probe-Fall: push fatal)", () => {
    const hd = healthDetailed();
    const summary = summarizePlatforms(hd["platforms"]);
    expect(summary.connected).toBe(2); // api_server + telegram
    expect(summary.attention).toContain("push");
  });

  it("mildert bei fehlenden Attributen", () => {
    expect(summarizePlatforms(null)).toEqual({ connected: 0, attention: [] });
    expect(summarizePlatforms("quatsch")).toEqual({ connected: 0, attention: [] });
  });
});

/* ------------------------------------------------------------------ */
/* resolveEntities (Auto-Erkennung)                                    */
/* ------------------------------------------------------------------ */

function hassWith(ids: string[]): HassLike {
  const states: HassLike["states"] = {};
  for (const id of ids) {
    states[id] = { entity_id: id, state: "on", attributes: {} };
  }
  return { states };
}

describe("resolveEntities", () => {
  it("Paket-Defaults werden gefunden", () => {
    const hass = hassWith([
      "binary_sensor.hermes_online",
      "sensor.hermes_health",
      "sensor.hermes_runs",
      "sensor.hermes_last_run_tokens",
      "sensor.hermes_version",
    ]);
    const ents = resolveEntities(hass, {});
    expect(ents.online).toBe("binary_sensor.hermes_online");
    expect(ents.health).toBe("sensor.hermes_health");
    expect(ents.runs).toBe("sensor.hermes_runs");
    expect(ents.tokens).toBe("sensor.hermes_last_run_tokens");
    expect(ents.version).toBe("sensor.hermes_version");
    expect(ents.anyFound).toBe(true);
  });

  it("konfigurierte IDs gewinnen", () => {
    const hass = hassWith([
      "binary_sensor.hermes_online",
      "binary_sensor.mein_hermes",
      "sensor.hermes_health",
      "sensor.mein_hermes_health",
    ]);
    const ents = resolveEntities(hass, {
      entity_online: "binary_sensor.mein_hermes",
      entity_health: "sensor.mein_hermes_health",
    });
    expect(ents.online).toBe("binary_sensor.mein_hermes");
    expect(ents.health).toBe("sensor.mein_hermes_health");
  });

  it("Fremd-Integration: WolframRavenwolf-Mapping", () => {
    const hass = hassWith([
      "binary_sensor.hermes_agent_api_connectivity",
      "sensor.hermes_agent_health",
    ]);
    const ents = resolveEntities(hass, {});
    expect(ents.online).toBe("binary_sensor.hermes_agent_api_connectivity");
    expect(ents.health).toBe("sensor.hermes_agent_health");
  });

  it("Fremd-Integration: TopherMayor-Mapping (Modell/Version/aktive Threads)", () => {
    const hass = hassWith([
      "sensor.hermes_model",
      "sensor.hermes_version",
      "sensor.hermes_active_threads",
    ]);
    const ents = resolveEntities(hass, {});
    expect(ents.model).toBe("sensor.hermes_model");
    expect(ents.version).toBe("sensor.hermes_version");
    expect(ents.active).toBe("sensor.hermes_active_threads");
  });

  it("Fremd-Integration: rusty4444-Mapping (Gateway-Status)", () => {
    const hass = hassWith(["sensor.hermes_gateway_status"]);
    const ents = resolveEntities(hass, {});
    expect(ents.health).toBe("sensor.hermes_gateway_status");
  });

  it("nichts gefunden -> alles null, anyFound false, KEIN Wurf", () => {
    const ents = resolveEntities(hassWith(["sensor. unrelated"]), {});
    expect(ents.online).toBeNull();
    expect(ents.health).toBeNull();
    expect(ents.anyFound).toBe(false);
    expect(() => resolveEntities(null, {})).not.toThrow();
    expect(resolveEntities(undefined, {}).anyFound).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* i18n                                                                */
/* ------------------------------------------------------------------ */

describe("i18n", () => {
  it("pickLang: de* -> de, sonst en", () => {
    expect(pickLang("de")).toBe("de");
    expect(pickLang("de-AT")).toBe("de");
    expect(pickLang("en")).toBe("en");
    expect(pickLang(undefined)).toBe("en");
    expect(pickLang("nl")).toBe("en");
  });

  it("translate mit Platzhaltern", () => {
    expect(translate("de", "offline_since", { time: "14:02" })).toBe(
      "Offline — seit 14:02 nicht erreichbar",
    );
    expect(translate("en", "runs_active", { n: 2 })).toBe("2 active runs");
  });
});