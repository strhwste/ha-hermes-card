# Hermes Status Card for Home Assistant

[![Validate](https://github.com/strhwste/ha-hermes-card/actions/workflows/validate.yaml/badge.svg)](https://github.com/strhwste/ha-hermes-card/actions/workflows/validate.yaml)
[![CI](https://github.com/strhwste/ha-hermes-card/actions/workflows/ci.yaml/badge.svg)](https://github.com/strhwste/ha-hermes-card/actions/workflows/ci.yaml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Eine Lovelace-Karte, die den Status eines selbst gehosteten **Hermes Agent** (Nous Research) anzeigt: online/degraded/offline, laufende Runs, nächste Cron-Jobs und den Token-Verbrauch des letzten Laufs samt aufklappbarem Verlauf.

**Die Karte liest ausschließlich Home-Assistant-Entities.** Sie spricht Hermes nie direkt an — der API-Key bleibt in `secrets.yaml` und verlässt den HA-Server nie.

English version: see [English](#english) below.

## Features

- **Ampel-Status** (ok / degraded / offline) — der Hermes-API-Server liefert `degraded` mit HTTP 200, die Karte wertet deshalb den Status-Wert aus und zeigt den **Klartext-Grund** (z. B. „disk: 93 % belegt" oder „Plattform push: adapter_unavailable"). Offline wird ruhig grau angezeigt („seit 14:02 nicht erreichbar"), nie in Rot.
- **„Läuft gerade etwas?"** — aktive Agents, Läufe und Delegationen aus den Readiness-Daten.
- **Nächster Cron-Job** + Zeit (relativ, in der HA-Sprache).
- **„Zuletzt: <Titel> · 48,2k Tokens ▾"** — Klick oder Tippen klappt die letzten 10–20 Läufe auf (Titel, Zeit, Quelle, Tokens ein/aus); vollständig **tastaturbedienbar** (Enter/Space, ↑/↓, Esc). Optional: Mini-Sparkline.
- **Optional**: Kacheln für CPU/RAM/GPU o. ä. (`extra_entities`), Buttons („Job jetzt starten") via `rest_command` — erscheinen nur, wenn die zugehörigen Entities existieren.
- **Auto-Erkennung** für dieses YAML-Paket *und* vorhandene Hermes-Integrationen (Mapping unten). Fehlende Entities blenden einzelne Bereiche aus, erzeugen nie Fehler.
- **Theme-sicher**: nur HA-Theme-Variablen (hell/dunkel automatisch), Statusfarben nur als Akzent (success/warning/error) — immer zusätzlich Text/Icon. Passend zu ruhigen Themes wie [dieter](https://github.com/strhwste/dieter).
- **Kompakt** (≈ 6 Spalten) und **erweitert** (12 Spalten), Sections- und Masonry-Ansicht.

## Voraussetzungen

- Home Assistant ≥ **2026.6**
- Hermes Agent mit aktiviertem API-Server (Standard-Port **8642**)
- Netzwerk-Erreichbarkeit vom HA-Gerät zum Hermes-Host

## Installation

### 1. Hermes-API-Server aktivieren und Key beschaffen

API-Server im Hermes-Setup aktivieren (`API_SERVER_ENABLED=true`, Port 8642). Der Bearer-Key (`API_SERVER_KEY`) hängt bei Docker-Installationen an der **Container-Umgebung** des Gateway-Prozesses — nicht in `~/.hermes/.env` oder `config.yaml`. Beschaffen host-seitig, z. B.:

```bash
docker inspect <hermes-gateway-container> \
  --format '{{range .Config.Env}}{{println .}}{{end}}' | grep API_SERVER_KEY
```

> ⚠️ Den Key niemals committen, loggen oder screenshotten.

### 2. Netzwerk prüfen

Der API-Server bindet `0.0.0.0:8642`. Ob das HA-Gerät ihn erreicht, hängt von der Docker-Portveröffentlichung auf dem Hermes-Host ab. Test **auf dem HA-Gerät**:

```bash
curl http://<hermes-host>:8642/health
# → {"status":"ok","platform":"hermes-agent",...}
```

Falls nicht erreichbar: Port 8642 veröffentlichen (compose: `ports: "8642:8642"`) oder Tailscale nutzen. Da an alle Interfaces gebunden wird, ist der Bearer-Key das einzige Tor — Key geheim halten, LAN oder Tailscale bevorzugen.

### 3. API-Key in `secrets.yaml`

```yaml
hermes_api_key: "***"
```

(Das Wort „Bearer" gehört in den Secret-Wert — so erwartet es die REST-Integration.)

### 4. YAML-Paket einbinden

1. [`packages/hermes_status.yaml`](packages/hermes_status.yaml) aus diesem Repo nach `<HA-config>/packages/hermes_status.yaml` kopieren.
2. Alle Vorkommen von `__HERMES_HOST__` ersetzen (Host des Hermes-Docker-Hosts, z. B. `192.168.178.42`).
3. Sicherstellen, dass Packages eingebunden sind:

```yaml
# configuration.yaml
homeassistant:
  packages: !include_dir_named packages
```

4. Home Assistant neu starten (einmalig).

Das Paket erzeugt 16 Entities (`binary_sensor.hermes_online`, `sensor.hermes_*`) mit nur **4 HTTP-Abfragen** (Intervalle 30–300 s) und schließt die Hermes-Entities vom Recorder aus (verhindert Attribut-Bloat; der Verlauf lebt im Attribut des Token-Sensors, nicht in der Historie). Alle Details stehen kommentiert in der Datei.

### 5. Karte installieren

**Über den Marketplace (HA ≥ 2026.11):** Einstellungen → Marketplace → Repository hinzufügen → `strhwste/ha-hermes-card` → „Hermes Status Card" installieren.

**Manuell:** Die Datei `hermes-status-card.js` aus einem [Release](https://github.com/strhwste/ha-hermes-card/releases) nach `<HA-config>/www/community/ha-hermes-card/` legen und als Dashboard-Ressource (Typ **JavaScript-Modul**) registrieren:
`/local/community/ha-hermes-card/hermes-status-card.js`

### 6. Karte hinzufügen

Kompakt (halbe Breite):

```yaml
type: custom:hermes-status-card
mode: compact
```

Erweitert (alle Bereiche, Verlauf + Sparkline):

```yaml
type: custom:hermes-status-card
mode: expanded
history: true
sparkline: true
buttons: true            # zeigt Buttons nur wenn rest_command-Entities existieren
extra_entities:          # optional: beliebige Zusatz-Entities als Kacheln
  - sensor.cpu_percent
  - sensor.memory_percent
```

Ohne `mode` entscheidet die Kartenbreite (auto).

## Konfiguration

| Schlüssel | Default | Bedeutung |
|---|---|---|
| `mode` | `auto` | `auto` \| `compact` \| `expanded` |
| `history` | `true` | Verlaufszeile + Dropdown anzeigen |
| `max_runs` | `12` | Einträge im Verlauf (10–20) |
| `sparkline` | `true` | Mini-Sparkline der letzten Läufe |
| `buttons` | `false` | `rest_command`-Buttons anzeigen (nur wenn Entities existieren) |
| `stale_after_minutes` | `4` | „Daten veraltet"-Schwelle (2 × Scan-Intervall) |
| `extra_entities` | — | Liste weiterer Entity-IDs als Kacheln |
| `entity_online` … | Auto | Entity-Zuweisungen (siehe unten), überschreiben die Auto-Erkennung |

Entity-Zuweisungen: `entity_online`, `entity_health`, `entity_health_reason`, `entity_active`, `entity_runs`, `entity_tokens`, `entity_last_activity`, `entity_version`, `entity_model`, `entity_jobs_active`, `entity_jobs_paused`, `entity_next_job`, `entity_next_job_time`, `entity_jobs_failing`.

Ohne Angaben erkennt die Karte automatisch: erst die Entities dieses Pakets, dann die gängigen Fremd-Integrationen (siehe Kompatibilität).

## Theme-Variablen

Die Karte setzt keine eigenen Farben — nur HA-Theme-Variablen mit Fallback. Vier Overrides können per Theme oder card-mod angepasst werden:

| Variable | Standard | Bedeutung |
|---|---|---|
| `--hermes-card-status-online` | `var(--success-color, #43a047)` | Punkt „Online" |
| `--hermes-card-status-degraded` | `var(--warning-color, #ffa600)` | Punkt „Eingeschränkt" |
| `--hermes-card-status-offline` | `var(--disabled-color, #bdbdbd)` | Punkt „Offline" (ruhig grau) |
| `--hermes-card-stale` | `var(--secondary-text-color)` | Hinweis „Daten veraltet" |

Beispiel (Theme-YAML):

```yaml
# <config>/themes/hermes-accent.yaml
hermes-accent:
  hermes-card-status-online: "#2e7d32"
```

## Kompatibilität mit vorhandenen Hermes-Integrationen

| Integration | Erkannte Entities |
|---|---|
| [WolframRavenwolf/hermes-ha-integration](https://github.com/WolframRavenwolf/hermes-ha-integration) | `binary_sensor.hermes_agent_api_connectivity`, `sensor.hermes_agent_health` |
| [TopherMayor/hermes-home-assistant](https://github.com/TopherMayor/hermes-home-assistant) | Modell, Version, aktive Threads, Online-Status |
| [rusty4444/hermes-voice-ha-integration](https://github.com/rusty4444/hermes-voice-ha-integration) | `sensor.hermes_gateway_status` |

Keine dieser Integrationen liefert Token-Verbrauch oder Run-Historie — dafür wird das YAML-Paket aus Schritt 4 benötigt. Mit nur einer Integration ohne Paket zeigt die Karte entsprechend weniger an (ausgeblendet statt Fehler).

## Beispiel-Automation: Hermes offline → Benachrichtigung

```yaml
automation:
  - alias: "Hermes offline melden"
    trigger:
      - platform: state
        entity_id: binary_sensor.hermes_online
        to: "off"
        for: "00:05:00"
    action:
      - service: notify.notify        # ggf. eigenen Notify-Service einsetzen
        data:
          title: "Hermes Agent offline"
          message: >-
            Seit {{ as_datetime(state_attr('binary_sensor.hermes_online',
            'last_changed')) | strftime('%H:%M') }} nicht erreichbar.

  - alias: "Hermes wieder online"
    trigger:
      - platform: state
        entity_id: binary_sensor.hermes_online
        to: "on"
        for: "00:02:00"
    action:
      - service: notify.notify
        data:
          title: "Hermes Agent wieder online"
```

## Fehlersuche

| Symptom | Wahrscheinliche Ursache | Lösung |
|---|---|---|
| Karte zeigt nichts / „keine Entities" | Paket nicht geladen oder `__HERMES_HOST__` nicht ersetzt | `configuration.yaml` → Developer-Tools → YAML neu laden; Host-Placeholder prüfen |
| Status „offline", Hermes läuft | Port von HA-Gerät aus nicht erreichbar | `curl http://<host>:8642/health` auf dem HA-Gerät; Docker-Portmapping/Tailscale |
| „Eingeschränkt — …" | Ein Readiness-Check ist degraded | Grund in der Karte respektive `sensor.hermes_health` (Attribute `readiness`) ansehen |
| 401 in HA-Log | `hermes_api_key` falsch/abgelaufen | Secret-Wert inkl. „Bearer "-Präfix prüfen |
| „Daten veraltet" | Scan-Intervall verstrichen / Hermes antwortet langsam | `scan_interval` im Paket prüfen; Hermes-Logs |
| Verlauf leer | Noch keine Sessions aufgezeichnet | Erst laufenden Lauf abwarten; `sensor.hermes_runs` prüfen |

## Screenshots

Renders aus dem mitgelieferten Demo-Harness (`demo/harness.html`, Mock-Daten — keine echten Sessions); Harness-Start: `python3 -m http.server` im Repo-Root, dann `http://localhost:8000/demo/harness.html`. Abnahme auf einem echten System steht noch aus.

**a — kompakt · Default-Theme hell**

![kompakt hell](docs/screenshots/a-compact-light.png)

**b — erweitert · Default-Theme dunkel · degraded mit Klartext-Grund**

![erweitert dunkel degraded](docs/screenshots/b-expanded-dark-degraded.png)

**c — erweitert · dieter-Theme · Verlauf aufgeklappt**

![dieter verlauf](docs/screenshots/c-expanded-dieter-history.png)

**d — erweitert · Glas-Theme · offline**

![glas offline](docs/screenshots/d-expanded-glass-offline.png)

**e — kompakt · Run läuft**

![kompakt running](docs/screenshots/e-compact-light-running.png)

**f — erweitert · Buttons + Sparkline**

![erweitert buttons](docs/screenshots/f-expanded-light-buttons.png)

## Entwicklung

```bash
npm ci
npm run typecheck && npm run lint && npm test
npm run build          # dist/hermes-status-card.js (einzelne ESM-Datei, Lit inline)
```

Tests nutzen sanitisierte Fixtures aus `tests/fixtures/` (Struktur der echten API-Antworten, Inhalte geschwärzt). Research-Dokumente mit Quellenangaben: [`research/HA-RULES.md`](research/HA-RULES.md), [`research/HERMES-API.md`](research/HERMES-API.md), Konzept: [`PLAN.md`](PLAN.md).

## License

[MIT](LICENSE)

---

<a name="english"></a>

# English

A Lovelace card showing the status of a self-hosted **Hermes Agent** (Nous Research): online/degraded/offline, running runs, upcoming cron jobs, and the token usage of the last run with an expandable history.

**The card reads Home Assistant entities only.** It never talks to Hermes directly — the API key stays in `secrets.yaml` and never reaches the browser.

## Features

- **Traffic-light status** (ok / degraded / offline) — the Hermes API server returns `degraded` with HTTP 200, so the card evaluates the status value and shows the **plain-text reason** (e.g. "disk: 93 % used"). Offline renders calmly grey ("unreachable since 14:02"), never red.
- **"Is something running?"** — active agents, runs and delegations from the readiness data.
- **Next cron job** + time (relative, in the HA language).
- **"Last: <title> · 48.2k tokens ▾"** — click/tap expands the last 10–20 runs (title, time, source, tokens in/out); fully **keyboard operable** (Enter/Space, ↑/↓, Esc). Optional mini-sparkline.
- **Optional**: CPU/RAM/GPU tiles (`extra_entities`), buttons ("run job now") via `rest_command` — shown only when the entities exist.
- **Auto-detection** for this YAML package *and* existing Hermes integrations (mapping above). Missing entities hide individual sections, never error.
- **Theme-safe**: HA theme variables only (light/dark automatic), status colors only as accents (success/warning/error) — always with text/icon as well.
- **Compact** (~6 columns) and **expanded** (12 columns), Sections and Masonry views.

## Setup (summary)

1. Enable the Hermes API server (`API_SERVER_ENABLED=true`, port 8642). The bearer key (`API_SERVER_KEY`) lives in the gateway container's environment for Docker installs — fetch it host-side (`docker inspect <container> | grep API_SERVER_KEY`). Never commit it.
2. Network: the server binds `0.0.0.0:8642`; verify reachability from the HA device: `curl http://<hermes-host>:8642/health`. Publish the Docker port or use Tailscale if needed.
3. `secrets.yaml`: `hermes_api_key: "***"` (the word "Bearer" belongs in the secret value).
4. Copy [`packages/hermes_status.yaml`](packages/hermes_status.yaml) to `<config>/packages/`, replace all `__HERMES_HOST__`, ensure `homeassistant: packages: !include_dir_named packages` in `configuration.yaml`, restart HA. The package creates 16 entities with only 4 HTTP requests (30–300 s intervals) and excludes them from the recorder.
5. Install the card via the Marketplace (HA ≥ 2026.11, add repository `strhwste/ha-hermes-card`) or manually from a release asset as a `/local/community/...` module resource.
6. Add `type: custom:hermes-status-card` to a dashboard. Full config reference, theme variables, integration compatibility, and the offline-notification automation example: see the German section above (identical structure).

## Development / License

`npm ci && npm run typecheck && npm run lint && npm test && npm run build` — tests use sanitized fixtures mirroring real API responses. Research documents with sources: [`research/HA-RULES.md`](research/HA-RULES.md), [`research/HERMES-API.md`](research/HERMES-API.md), concept: [`PLAN.md`](PLAN.md). [MIT](LICENSE)
