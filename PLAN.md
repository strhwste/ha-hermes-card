# PLAN.md — Hermes-Statuskarte für Home Assistant (Phase-3-Konzept)

Stand: 2026-12-15 · Baut auf `research/HA-RULES.md` und `research/HERMES-API.md` (beide quellenbelegt) auf.
Grundsatz erfüllt: Die Karte liest **nur HA-Entities**, spricht Hermes nie direkt an, kein API-Key im Browser.

---

## 0. Entscheidungsfassung (TL;DR)

| Frage | Entscheidung |
|---|---|
| Datenquelle | YAML-Paket `hermes_status.yaml`: **4 REST-Ressourcen** (health ohne Key, detailed, sessions, jobs) + Template-Sensoren. Reicht. |
| Token-Verbrauch | **Geht mit EINER Abfrage**: `GET /api/sessions?limit=…&include_children=true` (Titel, Start/Ende, Dauer, Modell, Quelle, Tokens ein/aus/Cache). Live verifiziert (Probe-JSONs). |
| 16-KiB-Problem | Raw-Attribut der Sessions-REST-Ressource ist bei 20 Zeilen ~15–16 KB → **limit=12 (konfigurierbar 10–20)** + getrimmte Verlaufsliste als Template-Attribut (~2–3 KB) + Recorder-Exclude-Snippet im Paket. |
| Mini-Integration | **Nicht nötig für v1**, später nur für bestimmte Fälle (§3). Wird wie gefordert NICHT gebaut. |
| Offene Punkte an dich | Key-Beschaffung, Port-Erreichbarkeit vom HA-Gerät, HA-Installationsart, 4 kleine Design-Entscheidungen (§9). |

---

## 1. Datenquelle: YAML-Paket `packages/hermes_status.yaml`

Minimale HTTP-Last: **4 Ressourcen**, saubere Intervalle, kein Polling-Overhead.

### 1.1 Ressource A — `/health` (ÖFFENTLICH, kein Key!)
Scan-Intervall 30 s. Dient als Online-Detektor, auch wenn der Key falsch ist.

| Entity | Quelle | Wert |
|---|---|---|
| `binary_sensor.hermes_online` | `value_json.status == 'ok'` | on/off |
| `sensor.hermes_version` | `value_json.version` | `1.0.4` |

### 1.2 Ressource B — `/health/detailed` (Bearer)
Scan-Intervall 60 s. Payload ~2,5 KB → Attribute unproblematisch (< 16 KiB).

| Entity | Quelle | Wert |
|---|---|---|
| `sensor.hermes_health` | state = `value_json.status` | `ok` \| `degraded` \| `unavailable`; Attribute: `readiness` (alle 7 Checks), `platforms`, `active_agents`, `gateway_busy`, `metrics_today`, `last_heartbeat`, `updated_at` |
| `sensor.hermes_health_reason` (template) | aus `states('sensor.hermes_health')` | Klartext-Grund, z. B. „Festplatte ≥ 90 % (93 % belegt)" oder „Push-Adapter nicht verfügbar" |
| `sensor.hermes_active` (template) | aus Health + Runs | state = Anzahl aktiver Agents/Läufe (`active_agents`, `gateway_busy`, Sessions mit `ended_at == null`); Attribute: `active_delegations`, `active_api_runs` |

Wichtige Fakten aus der Probe (alle live verifiziert):
- **`degraded` kommt mit HTTP 200** → Karte wertet `status`/`readiness` aus, nie nur den HTTP-Code.
- Checks: `state_db`, `session_store`, `config`, `model`, `disk` (degraded ab ≥ 90 %), `gateway`, `background_queues`.
- Plattformen haben eigenen Zustand inkl. `needs_attention` — Probe zeigt real `push: fatal` + `needs_attention: true` → die Karte muss das als Warnhinweis können (Test-Fixture gratis).

### 1.3 Ressource C — `/api/sessions?limit=12&include_children=true` (Bearer) — Kern
Scan-Intervall 60 s (Karten-Option 30–300 s).

| Entity | Quelle | Wert |
|---|---|---|
| `sensor.hermes_runs` | state = `running` wenn irgendeine Session `ended_at == null`, sonst `idle` | Attribut `data` = raw-Zeilen (limit×~800 B ≈ 9–10 KB bei 12 → unter 16 KiB) |
| `sensor.hermes_last_run_tokens` (template) | aus `state_attr('sensor.hermes_runs','data')` | **state = Gesamt-Tokens des letzten Laufs** (input+output); Attribute: `runs` = getrimmte Liste (s. §2), `last_title`, `last_source`, `running` |
| `sensor.hermes_last_activity` (template) | dito | state = relativer Alter-Wert (Minuten), Attribute: `title`, `started_at`, `ended_at`, `duration_s` |

Warum `include_children=true`: Ohne den Flag sind Subagent-/Delegations-Läufe ausgeblendet (Probe: 26 → 35 Zeilen). Quelle der Deckung: jede Aktivitätsart (API-Run, Telegram, CLI/TUI, Cron, Delegation) erscheint als Session mit unterscheidbarem `source`-Feld (`cron|subagent|tui|local|telegram|api_server|desktop`).

### 1.4 Ressource D — `/api/jobs?include_disabled=true` (Bearer)
Scan-Intervall 300 s. Raw-Payload ist ~33 KB → **keine** Roh-Liste als Attribut (würde das Recorder-Limit sprengen und Log-Warnungen erzeugen). Stattdessen nur Skalar-Sensoren aus derselben Ressource (das kann REST nativ: mehrere Sensoren pro Ressource):

| Entity | value_template |
|---|---|
| `sensor.hermes_jobs_active` | Anzahl `enabled && !paused` |
| `sensor.hermes_jobs_paused` | Anzahl `paused` |
| `sensor.hermes_next_job` | Name des Jobs mit frühestem `next_run_at` (State ≤ 255 Z.) |
| `sensor.hermes_next_job_time` | dessen `next_run_at` (ISO mit TZ) |
| `sensor.hermes_jobs_failing` | Anzahl `failure_streak > 0` oder `last_status != 'ok'` |

### 1.5 Optional: `rest_command` (schreibend, nur wenn inaktiv nicht störend)
- `rest_command.hermes_job_run_now` — `POST /api/jobs/{job_id}/run` (job_id als Service-Variable)
- `rest_command.hermes_run_stop` — `POST /api/v1/runs/{run_id}/stop` — **Einschränkung ehrlich**: stoppt nur API-Server-Runs, keine Cron-/Telegram-Sessions. Standardmäßig im Paket auskommentiert (siehe offene Frage §9.6).

### 1.6 Recorder-Abschnitt im Paket
```yaml
recorder:
  exclude:
    entity_globs:
      - sensor.hermes_runs        # ~10-KB-Attribut, nur Live-Lesen
      - sensor.hermes_*           # keine Historie/Bloat nötig
```
Begründung: Der Recorder verwirft Attribute > 16 KiB komplett (mit Log-Warnung) und schreibt ändernde Attribute bei jedem State-Change in die DB — für eine Live-Karte ohne Historie-Bedarf ist Exclude der saubere Weg. Sparkline kommt aus dem Attribut-Verlauf des Templates-Sensors, nicht aus HA-History. **Achtung (UNVERIFIED in HA-RULES §3.6):** Ob Packages den `recorder:`-Block in UI-verwalteter Konfiguration treffen, ist nicht belegt — im Zweifel muss der Exclude manuell in `configuration.yaml`.

### 1.7 Platzhalter
- URL: `http://__HERMES_HOST__:8642` (im Paket commented + `!secret`-Hinweis)
- Key: `headers: Authorization: !secret hermes_api_key` (offizielles Muster inkl. „Bearer" im Secret-Wert)

---

## 2. Sensor `sensor.hermes_last_run_tokens` im Detail

- **State**: Gesamt-Tokens des letzten Laufs = `input_tokens + output_tokens` (Kompaktformat in der Karte: `48,2k`; reasoning/cache separat als Attribute, da nicht in input ausgeblieben — Doppelzählung vermeiden).
- **Attribute**:
  - `runs`: Liste der letzten N (Default 12, einstellbar 10–20) Einträge, getrimmt:
    `{title (≤ 60 Z.), started_at, ended_at, duration_s, model, source, input_tokens, output_tokens, cache_read_tokens, reasoning_tokens}`
    Größenbudget: 20 × ~150 B ≈ **3 KB** ✓ (< 16 KiB)
  - `last_title`, `last_source`, `running` (bool)
- **Zeitformate**: Sessions = Epoch-Floats (UTC), Jobs = ISO-8601 mit TZ → beide im Karten-Code behandeln (verifiziert in HERMES-API §8.6).
- **Fallback-Verhalten**: fehlende/`null`-Token-Felder → 0 + fehlendes Feld markieren (Testfall „fehlende Token-Felder"); leerer Verlauf → state `unknown`, Karte blendet Verlaufszeile aus.

### Bewertung der Alternativen (wie gefordert, keine Implementierung)
| Variante | Pro | Contra | Urteil |
|---|---|---|---|
| **A: REST + Template (gewählt)** | reines YAML, kein Host-Zugriff, eine Abfrage, 16-KiB-sicher durch Trimmen | Raw-Attribut bleibt ~10 KB (durch Recorder-Exclude entschärft); limit ≤ 20 | **Reicht für v1** |
| B: `command_line`-Sensor mit kleinem Skript | exakte Feld-Trimming, kein Roh-Attribut | braucht Skript + curl/jq auf dem HA-Host (HA-OS-Einschränkungen!), `command_line` hat dokumentierte Template-Limits (keine Pipes/Redirects), mehr Bruchstellen | Nur Fallback, wenn A bei dir zickt |
| C: Mini-Status-Integration | sauberes `_unrecorded_attributes`, Webhook-Push möglich, eigene Device-Klasse | Code + Tests + Release-Zyklus; für reine Anzeige overkill | **Später**, siehe §3 |

---

## 3. Ehrliche Einschätzung: Reicht das YAML-Paket?

**Ja, für alles was die Aufgabe verlangt** (Status, degraded-Grund, aktive Läufe, Jobs, Plattformen, Token-Verbrauch des letzten Laufs + 10–20 Läufe Verlauf). Eine Mini-Integration würde sich erst lohnen für:
1. Verlauf **über Wochen** als echte HA-Historie/Statistik (aktuell: Verlauf lebt nur im Attribut, Recorder ist ausgeschlossen);
2. **7-Tage-Summen/Kosten als native Entities** — es gibt keinen API-Endpunkt dafür; ohne Integration nur Aggregation über `limit=200` (ein größerer Query) oder Direkt-SQLite (für HA nicht vorgesehen);
3. Push statt Polling (Webhook-Routes eingehend; Status-Push gibt es nicht);
4. Multi-Profil-Routing (`/p/<profile>/...`).
Kosten-Spalte ist zudem hier sinnlos (`cost_status=unknown`, Provider ohne Pricing — verifiziert).

---

## 4. Karten-Konfiguration

```yaml
type: custom:hermes-status-card
# Alle Entities optional — Auto-Erkennung, sonst manuell zuweisbar:
entity_online: binary_sensor.hermes_online
entity_health: sensor.hermes_health
entity_runs: sensor.hermes_runs
entity_tokens: sensor.hermes_last_run_tokens
entity_jobs_active: sensor.hermes_jobs_active
entity_next_job: sensor.hermes_next_job
entity_version: sensor.hermes_version
entity_active: sensor.hermes_active
mode: auto            # auto | compact | expanded
history: true
max_runs: 12          # 10–20
sparkline: true
buttons: false        # zeigt rest_command.* nur wenn Entities existieren
stale_after_minutes: 4   # Default = 2 × Scan-Intervall
extra_entities:       # optional, z. B. System Monitor
  - sensor.cpu_percent
  - sensor.memory_percent
```

- **Auto-Erkennung** in dieser Reihenfolge:
  1. konfigurierte Entity-IDs,
  2. Paket-Defaults (`sensor.hermes_*`, `binary_sensor.hermes_online`),
  3. vorhandene Fremd-Integrationen (Mapping-Tabelle, s. u.),
  4. nichts gefunden → betroffener Bereich wird **ausgeblendet** (nie ein Fehler).
- **Mapping für existierende Integrationen** (aus HERMES-API §6):
  | Fremd-Integration | Mapping |
  |---|---|
  | WolframRavenwolf/hermes-ha-integration | online ← `binary_sensor.hermes_agent_api_connectivity`, health ← `sensor.hermes_agent_health` (ok/degraded, HTTP-200-Caveat bekannt) |
  | TopherMayor/hermes-home-assistant | Modell ← `sensor.hermes_model`, Version ← `sensor.hermes_version`, aktive Threads ← `sensor.hermes_active_threads`, online ← deren `binary_sensor` |
  | rusty4444/hermes-voice-ha-integration | health ← `sensor.hermes_gateway_status` (eigener WS-Port 7860) |
- Entity-Namen in der UI über `hass.formatEntityName()` ausgeben (Namensmodell 2026.11; `entity_name`-Selector-Wert direkt durchreichen).

---

## 5. Layout (ASCII-Skizzen)

### Kompakt (ca. 6 Spalten)
```
┌──────────────────────────────────┐
│ ● Online          Hermes 1.0.4   │  ← Punkt nur als Akzent + Text (Barrierefreiheit)
│ Modell: auto                     │
│ Läuft: 1 Delegation              │  ← active_agents / gateway_busy / ended_at==null
│ Nächster Job: Morgen-Brief 07:00 │
│ Zuletzt: OpenGround-Sync ·       │
│         48,2k Tokens ▾           │  ← Tipp/Klick klappt Verlauf auf (§5.3)
└──────────────────────────────────┘
```
`getGridOptions(): { columns: 6, min_columns: 4, rows: "auto", min_rows: 2 }`
`getCardSize(): 2` (Masonry, 1 = 50 px)

### Erweitert (12 Spalten)
```
┌───────────────────────────────────────────────────────────────┐
│ ● Online · Hermes 1.0.4 · Modell auto          ⚠ degraded (falls zutreffend) │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌──────────┐ ┌─────────┐  │
│ │ Runs    │ │Delegatn.│ │ Jobs    │ │Plattformen│ │ Warnung │  │
│ │ 12 heute│ │ 1 aktiv │ │ 5 (1 paus)│ 3 verb.  │ │ disk 93%│  │
│ └─────────┘ └─────────┘ └─────────┘ └──────────┘ └─────────┘  │
│ [CPU 12 %] [RAM 43 %] …        ← extra_entities, optional     │
│ Zuletzt: OpenGround-Sync · 48,2k Tokens ▾   ▁▃▂▅▇▂  (Sparkline)│
└───────────────────────────────────────────────────────────────┘
```
`getGridOptions(): { columns: 12, min_columns: 6, rows: "auto" }` · `getCardSize(): 4`
`mode: auto` → kompakt unter ~6Spalten-Breite, erweitert darüber (gemessen via `offsetWidth`/Sections-Breite).

### 5.3 Verlaufs-Dropdown (aufgeklappt)
```
│ ┌───────────────────────────────────────────────────────────┐ │
│ │ OpenGround-Sync   13:04 · cron      48,2k  (46,1in/2,1out)│ │
│ │ Loch-Sync         12:30 · cron      12,0k                 │ │
│ │ Telegram-Anfrage  11:58 · telegram   3,4k                 │ │
│ │ … bis max_runs Einträge · Quelle als Icon+Text            │ │
│ └───────────────────────────────────────────────────────────┘ │
```

### Zustände (immer Farbe + Text/Icon)
| Zustand | Anzeige |
|---|---|
| online | success-Punkt + „Online" |
| degraded | warning-Punkt + „Eingeschränkt — <Klartext-Grund>" (aus `readiness.checks`) |
| offline | **ruhig grau** + „Offline — seit 14:02 nicht erreichbar" (Zeit aus `last_changed` des Online-Binary-Sensors; kein Error-Rot) |
| Run läuft | Puls/Spinner bei „Läuft: …" |
| Daten veraltet | Hinweis „Daten veraltet (seit …)" wenn `last_updated` > `stale_after` (2 Intervalle) |
| Plattform-Warnung | ⚠-Chip bei `needs_attention` (z. B. der reale `push: fatal`-Fall der Probe) |

---

## 6. Interaktion
- **Tap auf Bereich** → offizieller `hass-action`-Event (`detail.config.entity` + `tap_action: more-info`) — dokumentierter Weg seit 2023.7, kein inoffizielles DOM-Event.
- **Dropdown tastaturbedienbar**: `<button aria-expanded>` + Liste; Enter/Space toggelt, ↑/↓ wandert, Esc schließt; Focus-Ring erhalten (`:focus-visible`), `aria-label` an Icon-Buttons.
- **Buttons** (optional): rufen `rest_command.*` nur auf, wenn die Entities existieren; „Run stoppen" mit Bestätigungsdialog (`loadCardHelpers().showConfirmationDialog`, mit Feature-Detection für ältere HA).
- **card-mod**: Wurzel ist `ha-card` → Standard-Kompatibilität; keine festen Farben/Radien/Schriften; eigene Variablen nur als `--hermes-card-*`-Overrides mit HA-Fallback.

---

## 7. Editor & Picker
- `getConfigForm()` mit Feldern aus §4 (entity-Selectors, `mode`-Select, toggles, `max_runs`-Number 10–20, `extra_entities`-Mehrfach-Selector); Labels de/en über `hass.language` + lokalisiertes Wörterbuch; `assertConfig` schaltet den visuellen Editor ab, wenn YAML manuell widersprüchlich gesetzt ist.
- `getStubConfig()`: `{}` ohne `type` (Auto-Erkennung greift).
- `getEntitySuggestion(hass, entityId)`: Schlägt die Karte nur für Entities mit `hermes` im entity_id + passender Domain vor; defensiv try/catch (Community-Bericht: werfende Implementierung killt die ganze Community-Sektion im Picker).
- `window.customCards`: type `hermes-status-card`, name, description, `preview: true`, `documentationURL` → README.

---

## 8. Teststrategie, Risiken

### Tests (Phase 4)
- **Fixtures**: die echten Probe-JSONs aus `research/probe/` (ok, `push: fatal`/needs_attention, leerer Verlauf durch `data: []`-Mutation) + synthetische Varianten: degraded (Check auf `degraded`), offline (keine Antwort), veraltet (alte `last_updated`), fehlende Token-Felder (`null`/fehlend), 0 Läufe.
- **Unit-Tests** der reinen Logik: `deriveStatus()`, `buildRunList()` (Trimming, Größenbudget-Check < 16 KiB als Test!), Token-Kompaktformatung (`48,2k`, lokalisiert via `hass.language`/`Intl`), relative Zeiten.
- **Render-Smoke-Test**: Karte mit Fixture-`hass`-Stubs instantiieren (Lit + `@open-wc/testing`), Key-Text pro Zustand asserten.
- **CI**: GitHub Actions — Build (Single-File-Bundle), Lint (eslint + `tsc --noEmit`), Tests, `hacs/action@main` mit `category: "plugin"`; Release hängt `.js` **und** `.zip` an (ZIP erst ab 2026.12 wirksam, Single-File-Fallback für älter).
- **Screenshot-Matrix** (README, wie gefordert): Default hell/dunkel, dieter-Theme, Glas/transparent; Sections + Masonry; Verlauf auf/zugeklappt.

### Risiken
1. **Docker-Portmapping** host-seitig UNVERIFIED → ggf. nicht erreichbar (§9.2).
2. **`hass.formatEntityName`/Helper-Versionsabhängigkeit**: `computeCssColor` erst ab 2026.12 → Feature-Detection, Degradation.
3. **REST-Fehlerverhalten bei 4xx/5xx** offiziell nur bis Timeout→`unavailable` dokumentiert (UNVERIFIED) → Karte behandelt `unavailable`/`unknown` generisch.
4. **Recorder-Paket-Exclude** in UI-verwalteter Config möglich UNVERIFIED → README-Anleitung für manuellen Weg.
5. **`getEntitySuggestion`-Robustheit** (Picker) → try/catch.
6. **card-mod-Kompatibilität 2026.12** nicht offiziell bestätigt → Karte funktioniert ohne card-mod.

---

## 9. Offene Fragen an dich (vor Phase 4)

1. **Key-Beschaffung**: `API_SERVER_KEY` hängt an der Container-Umgebung des Hermes-Gateway (weder `.env` noch `config.yaml`). Du musst den Wert host-seitig (`docker inspect`/compose) für `secrets.yaml` beschaffen. Soll ich dafür eine genause Anleitung ins README schreiben?
2. **Erreichbarkeit**: Container bindet `0.0.0.0:8642`, aber ob der Port auf dem Host für das HA-Gerät (192.168.178.55) veröffentlicht ist, ist von innen nicht prüfbar. Bitte auf dem HA-Gerät testen: `curl http://<hermes-host>:8642/health`. Falls nein: Port-Publishing oder Tailscale — **Änderung an der Hermes-/Docker-Konfig nur nach deiner Freigabe.**
3. **HA-Installationsart** (HA OS? Container? VM?) — beeinflusst Recorder-Exclude-Weg und ob der command_line-Fallback überhaupt eine Option ist.
4. **Verlauf inkl. Delegationen?** `include_children=true` zeigt Subagent-Läufe als eigene Zeilen (mit `source=subagent`). Zeigen (mit Quell-Label) oder filtern? Empfehlung: zeigen.
5. **7-Tage-Summen**: gibt es keinen API-Endpunkt für. v1 lassen (Verlauf reicht) oder Aggregation über `limit=200` als zusätzlichen Sensor (ein größerer Query alle 15 min)? Empfehlung: v1 lassen.
6. **„Run stoppen"-Button**: endpoint stoppt nur API-Server-Runs, keine Cron-/Telegram-Sessions. Trotzdem ins Paket (auskommentiert) oder ganz weglassen? Empfehlung: auskommentiert mitlassen.
7. **Sparkline**: nur aus dem Attribut-Verlauf (v1, keine Historie nötig) — ok?

---

## Phase-4-Reihenfolge (erst nach deinem OK)
Repo `strhwste/ha-hermes-card` (Branch + PR, nicht direkt main) → 1. YAML-Paket + Entities, 2. Karte kompakt, 3. erweitert, 4. Token-Verlauf + Dropdown, 5. Editor + Feinschliff — nach jedem Schritt lauffähig. Lit + TypeScript, Bundle als eine JS-Datei, Übersetzungen de/en, README de/en inkl. Beispiel-Automation „Hermes offline → Benachrichtigung", Marketplace-Katalog-PR (`hacs/default`, Kategorie Dashboard/`plugin`) nach erstem Release.
