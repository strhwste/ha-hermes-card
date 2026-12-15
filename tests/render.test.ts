/**
 * Render-Smoke-Tests: Karte mit Fixture-hass-Stubs instantiieren,
 * Key-Texte pro Zustand asserten. jsdom-Umgebung (vitest.config.ts).
 */

import { beforeAll, describe, expect, it, vi } from "vitest";

import healthDetailedFixture from "./fixtures/health_detailed.json";
import sessionsFixture from "./fixtures/sessions.json";
import { HermesStatusCard } from "../src/hermes-status-card";
import type { HassLike } from "../src/status";

const FIXED_NOW = Date.parse("2026-12-15T15:00:00Z");

function fixtureHass(overrides: {
  onlineState?: string;
  onlineLastChanged?: string;
  healthState?: string;
  runsAttr?: unknown;
  staleLastUpdated?: boolean;
} = {}): HassLike {
  const hd = healthDetailedFixture as Record<string, unknown>;
  const readiness = hd["readiness"] as Record<string, unknown>;
  const nowIso = new Date(
    overrides.staleLastUpdated ? FIXED_NOW - 30 * 60_000 : FIXED_NOW - 60_000,
  ).toISOString();

  const states: HassLike["states"] = {
    "binary_sensor.hermes_online": {
      entity_id: "binary_sensor.hermes_online",
      state: overrides.onlineState ?? "on",
      attributes: {},
      last_changed: overrides.onlineLastChanged ?? new Date(FIXED_NOW - 3_600_000).toISOString(),
      last_updated: nowIso,
    },
    "sensor.hermes_health": {
      entity_id: "sensor.hermes_health",
      state: overrides.healthState ?? (hd["status"] as string),
      attributes: { readiness, platforms: hd["platforms"], active_agents: 1, gateway_busy: false },
      last_updated: nowIso,
    },
    "sensor.hermes_version": {
      entity_id: "sensor.hermes_version",
      state: "1.0.4",
      attributes: {},
      last_updated: nowIso,
    },
    "sensor.hermes_next_job": {
      entity_id: "sensor.hermes_next_job",
      state: "Morning news briefing",
      attributes: {},
      last_updated: nowIso,
    },
    "sensor.hermes_next_job_time": {
      entity_id: "sensor.hermes_next_job_time",
      state: "2026-12-16T07:00:00+01:00",
      attributes: {},
      last_updated: nowIso,
    },
    "sensor.hermes_last_run_tokens": {
      entity_id: "sensor.hermes_last_run_tokens",
      state: "1382627",
      attributes: {
        runs: Array.isArray(overrides.runsAttr)
          ? overrides.runsAttr
          : ((sessionsFixture as Record<string, unknown>)["data"] as unknown[]).slice(0, 5),
        last_title: "Check loch-wuppertal.de/programm as event source",
      },
      last_updated: nowIso,
    },
  };
  return { states, language: "de" };
}

async function renderCard(config: Record<string, unknown> = {}, hass?: HassLike): Promise<HermesStatusCard> {
  const card = document.createElement("hermes-status-card") as HermesStatusCard;
  card.setConfig({ type: "custom:hermes-status-card", ...config });
  card.hass = hass ?? fixtureHass();
  document.body.appendChild(card);
  await card.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await card.updateComplete;
  return card;
}

function shadowText(card: HermesStatusCard): string {
  return (card.shadowRoot?.textContent ?? "").replace(/\s+/g, " ").trim();
}

beforeAll(() => {
  // Deterministische Zeit (mockt Date.now ohne echte Timer zu blockieren).
  vi.setSystemTime(FIXED_NOW);
  if (!customElements.get("hermes-status-card")) {
    customElements.define("hermes-status-card", HermesStatusCard);
  }
});

describe("Render-Smoke: online", () => {
  it("zeigt Online + Version + Modell + letzten Lauf", async () => {
    const card = await renderCard();
    const text = shadowText(card);
    expect(text).toContain("Online");
    expect(text).toContain("Hermes 1.0.4");
    expect(text).toContain("Zuletzt:");
    expect(card.getCardSize()).toBeGreaterThanOrEqual(2);
    expect(card.getGridOptions().columns).toBeGreaterThanOrEqual(6);
  });

  it("de/en über hass.language", async () => {
    const de = await renderCard({}, fixtureHass());
    expect(shadowText(de)).toContain("Online");
    const en = await renderCard({}, { ...fixtureHass(), language: "en" });
    expect(shadowText(en)).toContain("Online");
    expect(shadowText(en)).toContain("Next job:");
  });
});

describe("Render-Smoke: degraded", () => {
  it("zeigt Warnhinweis + Grund statt Online", async () => {
    const hd = structuredClone(healthDetailedFixture) as Record<string, unknown>;
    const readiness = hd["readiness"] as Record<string, Record<string, unknown>>;
    readiness["disk"] = { status: "degraded", used_percent: 93 };

    const hass = fixtureHass({ healthState: "degraded" });
    const healthSo = hass.states["sensor.hermes_health"];
    expect(healthSo).toBeDefined();
    healthSo!.attributes["readiness"] = {
      status: "degraded",
      checks: readiness,
    };

    const card = await renderCard({ mode: "expanded" }, hass);
    const text = shadowText(card);
    expect(text).toContain("Eingeschränkt");
    expect(text).not.toContain("● Online");
  });
});

describe("Render-Smoke: offline", () => {
  it("zeigt Offline (grau) mit 'seit HH:MM'", async () => {
    const card = await renderCard(
      {},
      fixtureHass({ onlineState: "off", onlineLastChanged: "2026-12-15T14:02:00Z" }),
    );
    const text = shadowText(card);
    expect(text).toContain("Offline");
    expect(text).toMatch(/1[45]:0[0-9]/);
  });

  it("fehlende Entities -> Hinweis, KEIN Wurf", async () => {
    const emptyHass: HassLike = { states: {}, language: "de" };
    const card = await renderCard({}, emptyHass);
    expect(shadowText(card)).toContain("Keine Hermes-Entities gefunden");
  });
});

describe("Render-Smoke: veraltet", () => {
  it("zeigt Hinweis, wenn last_updated > stale_after", async () => {
    const card = await renderCard({ stale_after_minutes: 4 }, fixtureHass({ staleLastUpdated: true }));
    expect(shadowText(card)).toContain("Daten veraltet");
  });

  it("kein Hinweis bei frischen Daten", async () => {
    const card = await renderCard({}, fixtureHass());
    expect(shadowText(card)).not.toContain("Daten veraltet");
  });
});

describe("Render-Smoke: Verlauf", () => {
  it("leerer Verlauf (data: []) -> keine Verlaufszeile", async () => {
    const card = await renderCard({}, fixtureHass({ runsAttr: [] }));
    expect(shadowText(card)).not.toContain("Zuletzt:");
  });

  it("Dropdown klappt auf und listet Läufe", async () => {
    const card = await renderCard();
    const toggle = card.shadowRoot?.querySelector<HTMLButtonElement>(".history-toggle");
    expect(toggle).toBeTruthy();
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    toggle?.click();
    await card.updateComplete;
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    const items = card.shadowRoot?.querySelectorAll("ul.history li") ?? [];
    expect(items.length).toBeGreaterThan(0);
    // Esc schließt wieder
    toggle?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await card.updateComplete;
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("Static-Config-API", () => {
  it("getStubConfig ohne type", () => {
    const stub = HermesStatusCard.getStubConfig();
    expect(stub).not.toHaveProperty("type");
  });

  it("setConfig wirft bei ungültiger Config", () => {
    const card = document.createElement("hermes-status-card") as HermesStatusCard;
    expect(() => card.setConfig({ type: "custom:hermes-status-card", mode: "quatsch" } as never)).toThrow();
    expect(() => card.setConfig({ type: "custom:hermes-status-card", max_runs: 5 } as never)).toThrow();
    expect(() => card.setConfig({ type: "custom:hermes-status-card", stale_after_minutes: 0 } as never)).toThrow();
  });

  it("getConfigForm liefert Schema + computeLabel + assertConfig", () => {
    const form = HermesStatusCard.getConfigForm();
    expect(Array.isArray(form.schema)).toBe(true);
    expect(typeof form.computeLabel).toBe("function");
    expect(typeof form.assertConfig).toBe("function");
    expect(() => form.assertConfig({ mode: "auto" })).not.toThrow();
    expect(() => form.assertConfig({ mode: "quatsch" })).toThrow();
  });

  it("Registrierung in window.customCards", () => {
    const entry = window.customCards?.find((c) => c.type === "hermes-status-card");
    expect(entry).toBeTruthy();
    expect(entry?.preview).toBe(true);
    expect(typeof entry?.getEntitySuggestion).toBe("function");
  });
});