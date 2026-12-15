# Hermes-API-Server — Doku für die HA-Karte (REST-Sensoren)

Stand: 2026-12-15 · Instanz: `HERMES_HOME=/opt/data`, Hermes 1.0.4, Gateway-PID 218 (Container `172.17.0.6`)
Quellen: Live-Probes in `research/probe/*.json` (HTTP-Codes unten), Quellcode `/opt/hermes/gateway/platforms/api_server.py` (Kurzform `api_server.py:Zeile`), offizielle Doku https://hermesagent.com/docs/user-guide/features/api-server

**Wichtige Korrektur zur Aufgabenstellung:** `API_SERVER_KEY** ist Weder in `/opt/data/.env` Noch in `/opt/data/config.yaml` (Abschnitt `gateway.api_server` existiert dort nicht). Die API-Server-Konfiguration kommt aus Container-Umgebungsvariablen des Gateway-Prozesses: `API_SERVER_ENABLED=true`, `API_SERVER_HOST=0.0.0.0`, `API_SERVER_PORT=8642`, `API_SERVER_MODEL_NAME=hermes`, `API_SERVER_KEY=*** Der Key wurde nur in Shell/Python-Variablen verarbeitet, nie ausgegeben oder gespeichert (Secret-Scan über alle 19 Probe-Dateien: 0 Treffer). Wo die Docker-Umgebung persistent definiert ist (compose-Datei auf dem Host), ist von innen nicht einsehbar → **UNVERIFIED** (Host-Seite prüfen).

---

## 1. Endpunkte

Vollständige Routenliste aus dem Quellcode (`api_server.py:1520-1558`; Auth-Flags-Tabelle `api_server.py:62-81`). Alle Endpunkte außer `/health` und `/v1/health` verlangen `Authorization: Bearer <API_SERVER_KEY>`.

### Read-only / status-relevant (für die Karte)

| Methode | Pfad | Auth | Antwortformat | Probe (Code) |
|---|---|---|---|---|
| GET | `/health` | **Nein** | `{"status":"ok","platform":"hermes-agent","version":"1.0.4"}` | `health.json` (200), `v1_health_noauth.json` (200) |
| GET | `/v1/health` | **Nein** (Alias von `/health`) | wie `/health` | `v1_health.json` (200) |
| GET | `/health/detailed` | Bearer | readiness + Plattformen + Metriken (Details §3) | `health_detailed.json` (200), ohne Key `health_detailed_noauth.json` (401) |
| GET | `/v1/capabilities` | Bearer | Feature-Flags + Endpunkt-Map | `capabilities.json` (200) |
| GET | `/v1/models` | Bearer | `{"object":"list","data":[{"id":"hermes",...}]}` | `models.json` (200) |
| GET | `/api/model/options` | Bearer | `{providers:[{slug,name,is_current,models:[...]}],model,provider}` | `model_options.json` (200) |
| GET | `/api/jobs` | Bearer | `{"jobs":[...]}` (Cron-Jobs, `?include_disabled=true` für pausierte) | `jobs.json` (200) |
| GET | `/api/jobs/{job_id}` | Bearer | Einzeljob | nicht geprobt (schreibnah gemieden) |
| GET | `/api/sessions` | Bearer | `{"object":"list","data":[...],"limit","offset","has_more"}` — **Kern-Endpunkt für Token-Frage (§4)** | `sessions.json` (200), `sessions_include_children.json` (200) |
| GET | `/api/sessions/{id}` | Bearer | `{"object":"hermes.session","session":{...}}` | `session_detail.json` (200) |
| GET | `/api/sessions/{id}/messages` | Bearer | `{"object","session_id","data":[...],"pagination"}` | `session_messages.json` (200) |
| GET | `/api/sessions/{id}/messages/{message_id}` | Bearer | Einzelmessage | nicht geprobt |
| GET | `/v1/skills` | Bearer | Skill-Liste | `skills.json` (200) |
| GET | `/v1/toolsets` | Bearer | Toolset-Liste | `toolsets.json` (200) |
| GET | `/v1/runs/{run_id}` | Bearer | `{"object":"hermes.run","run_id","status","session_id","model","output","usage":{...},"runtime":{...}}` | nur 404-Pfad geprobt: `run_404.json` (404); Live-Format aus Doku (läuft einen Run starten zu müssen → verboten) |
| GET | `/v1/runs/{run_id}/events` | Bearer | SSE-Stream | nicht geprobt |
| GET | `/v1/responses/{response_id}` | Bearer | gespeicherte Response | nicht geprobt |

### Schreibend (für die Karte NICHT nötig — nur der Vollständigkeit halber)

POST/PATCH/DELETE: `/api/sessions` (create/patch/delete), `/api/sessions/{id}/fork|chat|chat/stream|model`, `/api/jobs` (create/update/delete/pause/resume/run), `/api/cron/fire`, `/v1/chat/completions`, `/v1/responses`, `/v1/runs`, `/v1/runs/{id}/approval|steer|stop|resolve-unknown`, `/api/platforms/{platform}/events`. Quelle: `api_server.py:1528-1558`.

### Feldreferenz (aus Probe-JSONs)

**Session-Zeile** (`/api/sessions`-data[], `_session_response` in `api_server.py:2384-2410`):

| Feld | Typ | Beispiel | Bedeutung | Änderungsfrequenz |
|---|---|---|---|---|
| `id` | string | `local-a8d950...` bzw. `20261215_141526_7b2c63` | Session-/Run-ID | pro Lauf neu |
| `source` | string | `cron`\|`subagent`\|`tui`\|`local`\|`telegram`\|`api_server`\|`desktop` | **Aktivitätsquelle** (§4) | bei Erstellung |
| `title` | string\|null | `OpenGround calendar sync · Dec 15 13:04` | Anzeigetitel | bei Erstellung/Update |
| `model` | string | `auto` | angefragtes Modell | bei Erstellung |
| `started_at` | float (Epoch-Sekunden, UTC) | `1797342697.800535` | Start | bei Erstellung |
| `ended_at` | float\|null | `null` (läuft) / `1797345627.1` | Ende; **Dauer = ended_at − started_at** | bei Laufende |
| `last_active` | float | `1797345627.12` | letzte Aktivität (Sortierfeld der Liste!) | jede Aktivität |
| `message_count`, `tool_call_count`, `api_call_count` | int | `13`, `7`, `29` | Zähler | wachsend |
| `input_tokens`, `output_tokens` | int | `1356255`, `26372` | Token-Verbrauch der Session | wachsend |
| `cache_read_tokens`, `cache_write_tokens`, `reasoning_tokens` | int | `0`, `0`, `16920` | Cache-/Reasoning-Token | wachsend |
| `estimated_cost_usd`, `actual_cost_usd` | float\|null | `0.0`, `null` | Kosten — **hier unbrauchbar**, Pricing für Custom-Provider nicht konfiguriert (`cost_status=unknown`) | — |
| `end_reason` | string\|null | `null` | Beendigungsgrund | bei Laufende |
| `pinned`, `archived`, `hidden` | bool | `false` | Filter-Flags (SQLite 0/1 → bool) | selten |
| `is_internal_child` | bool | `false` | Delegation-Kind (in Listen nur mit `include_children=true`) | bei Erstellung |
| `preview`, `user_id`, `parent_session_id` | — | — | Vorschau/Metadaten | — |

**Message** (`/api/sessions/{id}/messages`, `session_messages.json`): `id`, `role`, `content`, `timestamp`, `token_count` (int, **Token pro Message!**), `tool_calls`, `tool_call_id`, `tool_name`, `finish_reason`, `reasoning`/`reasoning_content`, `display_kind`. Pagination: `limit` (def. 500), `offset`, `order=latest`, `has_more`, `next_cursor`.

**Job** (`/api/jobs`, `jobs.json`): `id`, `name`, `schedule`+`schedule_display` (Cron-Ausdruck), `state` (`scheduled`), `enabled`, `paused`, `last_run_at` (ISO), `last_status` (`ok`), `next_run_at` (ISO, inkl. TZ), `last_dispatch` `{scheduled_at, dispatched_at, lateness_seconds, kind}`, `failure_streak`, `latest_execution` `{id, status, started_at, finished_at, claimed_at, ...}`, `live_execution` (null oder laufend), `model`, `deliver`, `origin`.

**/v1/capabilities** (`capabilities.json`): `features{chat_completions, responses_api, run_submission, run_status, run_events_sse, run_stop, run_steer, run_approval_response, reasoning_streaming, session_chat, session_fork, model_options, skills_api, jobs_admin:false, admin_config_rw:false, cors:false, runs_idempotency{durable:true, retention_seconds:86400}, ...}` + `endpoints{...}`-Map (Maschinenlesbare Endpunktliste).

---

## 2. Auth

- Scheme: `Authorization: Bearer <API_SERVER_KEY>`; Prüfung in `api_server.py:1383-1397` (`_check_auth`, konstanter Zeitvergleich via `secrets_match`).
- Öffentlich (kein Key): nur `GET /health` und `GET /v1/health` (`api_server.py:1520-1522`).
- Fehler ohne/falschen Key: **HTTP 401**, Body `{"error":{"message":"Invalid gateway API key (API_SERVER_KEY)","type":"gateway_auth_error","code":"gateway_auth_failed",...}}` (Proben: `sessions_noauth.json`, `sessions_wrongkey.json`, `health_detailed_noauth.json` — alle 401).
- Kein Key konfiguriert + Netzwerk-Bind → Start-Up-Warnung (`hermes_cli/security_audit_startup.py:122-139`); hier ist ein Key gesetzt.
- Multi-Profil: Routen unter `/p/<profile>/...` (`api_server.py:3853-3857`); geteilter Key über Profilkontexte hinweg wird jetzt mit 401 abgelehnt (Doku, Abschnitt "Multi-agent routing").
- Für HA: Key in `secrets.yaml` (z. B. `!secret hermes_api_key`) → REST-Sensor-Header. **Wo der Key persistent definiert ist: UNVERIFIED** (Container-Env; nicht in `/opt/data/.env`, nicht in `config.yaml`).

## 3. Readiness-/Status-Werte (wichtig: degraded kommt mit HTTP 200)

`GET /health/detailed` (Bearer) liefert (Probe `health_detailed.json`, Logik `hermes_cli/../gateway/readiness.py:82-115` bzw. `/opt/hermes/gateway/readiness.py`):

```
status: "ok" | "degraded"        ← HTTP 200 in BEIDEN Fällen!
readiness.checks: {
  state_db:          {status: ok|degraded|unavailable, detail?}   (detail="corrupt" → unavailable)
  session_store:     {status: ok|unavailable|retrying}
  config:            {status: ok|degraded, detail?}
  model:             {status: ok|degraded}                        (kein Modell konfiguriert → degraded)
  disk:              {status: ok|degraded, used_percent, free_bytes}  (degraded ab ≥90 % belegt)
  gateway:           {status: ok|degraded, state, connected_platforms, platforms}
  background_queues: {status: ok, active_api_runs, process_completions, active_delegations}
}
```

- Gesamtstatus `ok` nur wenn **alle** Checks `ok`, sonst `degraded` (`readiness.py:113-115`). **Karte darf nicht nur auf HTTP-200 prüfen, sondern muss `status`/`readiness.status` auswerten.**
- Weitere Top-Level-Felder: `gateway_state` (`running`), `platforms{name:{state, error_code, updated_at, needs_attention, listener_base, metrics}}` (z. B. `api_server`, `telegram` — je `connected`), `active_agents` (int), `gateway_busy` (bool), `gateway_drainable` (bool), `metrics_today{day, requests, messages, tokens, latency_p95_ms}` — **nur API-Server-Eigene Anfrage-Zähler des Tages, kein globaler Token-Spiegel**, `last_heartbeat`, `updated_at` (RFC3339|null), `pid`, `exit_reason`.
- Run-Statuswerte (`GET /v1/runs/{id}`, Doku + Code): `queued`, `running`, `completed`, `failed`, `cancelled`, `interrupted` (Drain), `unknown` (nach Neustart, nicht-terminal). Quelle: Doku-Abschnitt "Runs API", `api_server_runs.py:270-275`.
- Änderungsfrequenz: `/health` statisch; `health_detailed` heartbeat-basiert (`last_heartbeat`); `platforms.*.updated_at` aktualisieren sich laufend.

## 4. Token-Verbrauch (Kernfrage)

**WO gespeichert:**
1. **`/opt/data/state.db` (SQLite)** — Tabelle `sessions` mit Spalten `input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, reasoning_tokens, estimated_cost_usd, actual_cost_usd, cost_status, cost_source, api_call_count, message_count, tool_call_count, started_at, ended_at, source, model, title, last_activity_at` (verifiziert per Direkt-Lesezugriff). Zusätzlich `session_model_usage` (Tokens pro Session **und Modell**/Aufgabe), `messages` (einzelne Nachrichten). **Keine Session-JSONLs für Nutzung** — `/opt/data/sessions/` enthält nur `request_dump_*.json` (Fehler-Dumps bei Provider-Fehlern, 12 Dateien, enthalten u. a. Request-Header → nicht für Karte geeignet).
2. **API:** dieselben Werte über `GET /api/sessions` (aggregiert pro Session).
3. **Cron einzeln:** `/opt/data/cron/usage_audit.jsonl` (Zeile pro Fire: `job_id, fire_id, prompt_tokens, completion_tokens, total_tokens, duration_ms, model, error`) — lokale Datei, nicht über API.

**Liste vergangener Runs?** Runs (`/v1/runs/{id}`) gibt es **nur per ID** (keine Listen-Endpunkte; Retention 86400 s laut `capabilities.json`). **Aber:** Jede Aktivität erzeugt eine Session-Zeile, und `GET /api/sessions` ist genau die Liste.

**JA — mit EINER Abfrage sind die letzten Läufe da:**
`GET /api/sessions?limit=20` (Sortierung: `last_active` absteigend, `api_server.py:2463-2517`) liefert pro Zeile: **Titel** (`title`), **Startzeit** (`started_at`, Epoch), **Dauer** (`ended_at − started_at`; `null` = läuft), **Modell** (`model`), **Quelle** (`source`), **Tokens ein/aus** (`input_tokens`/`output_tokens`), **Cache** (`cache_read_tokens`/`cache_write_tokens`), dazu `reasoning_tokens`, `api_call_count`, `message_count`.

 caveats (alle live verifiziert):
- **Subagent-/Delegations-Sessions sind standardmäßig ausgeblendet.** Mit `?include_children=true` erscheinen sie (`source=subagent`, `is_internal_child=true`): Probe ohne children: cron 15, local 4, telegram 1; mit children: + subagent 6, tui 2, api_server 1 (`sessions.json` vs. `sessions_include_children.json`).
- `source`-Werte in dieser Instanz (state.db, 69 Sessions): `cron` 44, `subagent` 7, `tui` 6, `local` 5, `telegram` 5, `api_server` 4, `desktop` 2 → **alle Aktivitätsarten (API-Runs, Telegram, CLI/TUI, Cron, Delegationen) erscheinen als Sessions mit unterscheidbarem `source`.**
- **Summen heute/7 Tage: kein API-Endpunkt.** `metrics_today` in `/health/detailed` zählt nur API-Server-Requests (aktuell 0/0/0 — Karte macht ja nur GETs). 7-Tage-Summen nur durch Aggregation von `/api/sessions?limit=200` clientseitig oder Direkt-SQLite-Query (`SELECT sum(input_tokens)... WHERE started_at >= ...`; Verifikation: heute 19 Sessions / 14,73 M in / 0,38 M out; 7 Tage 42 Sessions / 21,5 M in / 0,6 M out).
- **Kosten:** Felder existieren (`estimated_cost_usd`, `actual_cost_usd`), sind hier aber `0.0`/`null` mit `cost_status=unknown` — der Custom-Provider (Melli, `http://192.168.178.55:4000/v1`) hat keine Pricing-Tabelle. Karten-Cost-Anzeige hier sinnlos.
- Pro Message zusätzlich `token_count` via `/api/sessions/{id}/messages` (feinmästig, aber 2 Requests).

## 5. Netzwerk

- **Tatsächlicher Bind: `0.0.0.0:8642`** — verifiziert via `/proc/net/tcp` (local_hex `00000000`, Port 8642) und Env `API_SERVER_HOST=0.0.0.0` + `api_server.metrics.host="0.0.0.0"` in `health_detailed.json`. **Nicht** nur 127.0.0.1 wie in der Aufgabenstellung angenommen. (Die Config-Sektion `gateway.api_server` fehlt in `/opt/data/config.yaml` komplett; Env-var-Pfad gewinnt.)
- Container hat IP `172.17.0.6` (Docker-Bridge). Ob Port 8642 auf den Host / direkt vom HA-Gerät (192.168.178.55) erreichbar ist, hängt von der Docker-Portveröffentlichung auf dem Host ab — **von innen UNVERIFIED**. Erster Test von HA: `curl http://<docker-host>:8642/health` (öffentlich, kein Key).
- Da an alle Interfaces gebunden ist, ist der Bearer-Key das **einzige** Tor; Key muss geheim bleiben (secrets.yaml). Firewall-/Tailscale-Aspekte host-seitig: UNVERIFIED (Container-Sicht). Hinweis: Tailscale wäre optional; bei LAN-Bind reicht Docker-Portmapping ans LAN.
- Webapp lauscht zusätzlich auf `0.0.0.0:9119` (`config.yaml` → `webapp`, `/proc/net/tcp`) — nicht Thema der Karte, aber bekannt zu melden.
- nichts wurde geändert.

## 6. Existierende Hermes-HA-Integrationen

| Repo | Typ | Status-Entities (entity_id → Zustand/Attribute) | Nutzt 8642-REST? |
|---|---|---|---|
| **WolframRavenwolf/hermes-ha-integration** (`hermes_conversation`) | Conversation-Agent + Diagnostics, Poll 60 s | `binary_sensor.hermes_agent_api_connectivity` (on/off; authentifzierter Probe via `/v1/health`+`/v1/models`), `sensor.hermes_agent_health` (**`ok`\|`degraded`** — README: "HTTP 200 can still be degraded"; unavailable bei 404/405/501/malformed), `sensor.hermes_agent_api_latency` (ms), `sensor.hermes_agent_last_successful_connection` (UTC); + 4 Conversation-Aktiv-Entities (`..._processing_conversation`, `..._active_conversation_requests`, `..._last_conversation_duration`, `..._last_conversation_result` completed\|partial\|failed\|cancelled) | **Ja** (`/v1/chat/completions`, `/health/detailed`, `/v1/models`) |
| **TopherMayor/hermes-home-assistant** (`hermes_assistant`) | Assist-Agent + 9 Health-Sensoren, Poll `/health/detailed` 30 s | Sensoren: Hermes Model (enum), Context Usage (percentage), Context Limit (data_size), Gateway Uptime (duration), Active Threads, Memory Usage (data_size), Error Count (enum), Hermes Version (enum), LLM Provider (enum); `binary_sensor` online/offline+quality; Events `hermes_assistant_run_started/completed/failed/approval_required`, `..._gateway_healthy/unhealthy`; Buttons | **Ja** (`/health`, `/health/detailed`, `/v1/runs`, `/v1/responses`) |
| **rusty4444/hermes-voice-ha-integration** (`hermes`) | Voice-Stack (Wake Word→STT→LLM→TTS), eigener **WebSocket-Receiver auf Port 7860** | `sensor.hermes_gateway_status`, `sensor.hermes_uptime_hours`, `sensor.hermes_total_interactions`, `sensor.hermes_total_errors` | **Nein** (WS `/api/hermes/ws`, Token `HERMES_HA_WS_TOKEN` bzw. Fallback `API_SERVER_KEY`/`HERMES_API_KEY`) |

Quelle: READMEs der drei Repos (raw.githubusercontent.com, abgerufen 2026-12-15). **Keine der Integrationen exponiert Token-Verbrauch/Run-Historie als Entität** → genau die Lücke, die die eigene Karte schließt. Keine der Integrationen ist auf diesem System installiert (repo-Weite Suche; локал install geprüft: keine `custom_components` unter /opt/data).

## 7. Probe-Index (alle read-only, 2026-12-15, Verzeichnis `research/probe/`)

| Datei | Endpunkt | Auth | HTTP |
|---|---|---|---|
| `health.json` | GET /health | nein | 200 |
| `v1_health.json` | GET /v1/health | nein | 200 |
| `v1_health_noauth.json` | GET /v1/health | nein | 200 |
| `health_detailed.json` | GET /health/detailed | Bearer | 200 |
| `health_detailed_noauth.json` | GET /health/detailed | — | 401 |
| `capabilities.json` | GET /v1/capabilities | Bearer | 200 |
| `models.json` | GET /v1/models | Bearer | 200 |
| `model_options.json` | GET /api/model/options | Bearer | 200 |
| `jobs.json` | GET /api/jobs | Bearer | 200 |
| `sessions.json` | GET /api/sessions?limit=20 | Bearer | 200 |
| `sessions_include_children.json` | GET /api/sessions?limit=50&include_children=true | Bearer | 200 |
| `session_detail.json` | GET /api/sessions/{id} (id aus sessions.json) | Bearer | 200 |
| `session_messages.json` | GET /api/sessions/{id}/messages | Bearer | 200 |
| `skills.json` | GET /v1/skills | Bearer | 200 |
| `toolsets.json` | GET /v1/toolsets | Bearer | 200 |
| `run_404.json` | GET /v1/runs/nonexistent-probe-id | Bearer | 404 |
| `session_404.json` | GET /api/sessions/nonexistent-probe-id | Bearer | 404 |
| `sessions_noauth.json` | GET /api/sessions?limit=1 | — | 401 |
| `sessions_wrongkey.json` | GET /api/sessions?limit=1 | Bearer ***| 401 |

Secret-Prüfung: alle 19 Dateien gegen API_SERVER_KEY + alle Key/Token/Secret/Password-Werte aus `.env` und Prozess-Env gescannt → **0 Treffer**. (Ein Texttreffer für das Wort "API_SERVER_KEY" in `session_messages.json` ist eine Transkript-Nachricht ohne Key-Wert.)

## 8. Offene Punkte

1. **Key-Persistenz UNVERIFIED:** `API_SERVER_KEY` hängt an der Container-Umgebung (nicht `.env`/`config.yaml`). Für `secrets.yaml` der HA muss der Wert vom Host aus (docker compose / `docker inspect`) beschafft werden — außerhalb dieser Container-Sicht.
2. **Erreichbarkeit von HA (192.168.178.55) UNVERIFIED:** Docker-Portmapping von 8642 (und Bind 0.0.0.0 im Container) host-seitig prüfen; simplestes Smoke-Test: `curl http://<host>:8642/health` von HA.
3. **`GET /v1/runs/{id}` live-Format nicht geprobt** (würde einen Run starten → verboten); Format aus offizieller Doku übernommen (`usage` mit `input_tokens/output_tokens/total_tokens/cache_read_tokens/cache_write_tokens` + `runtime{provider,model,route_source}`).
4. **Kostenfelder unbrauchbar** (`cost_status=unknown`, Provider Melli ohne Pricing) — Karten-Spalte "Kosten" würde nur 0 zeigen.
5. **7-Tage-/Kosten-Summen ohne API** — nur clientseitige Aggregation über `/api/sessions?limit=200` oder Direkt-Zugriff auf `state.db` (für HA-REST-Sensoren nicht vorgesehen).
6. `started_at`/`ended_at` sind **Epoch-Floats**, Job-Zeitstempel dagegen **ISO-8601 mit TZ** — Karten-Template muss beides behandeln.
7. Subagent-Läufe ausgeblendet → für "letzte 10–20 Läufe" inkl. Delegationen `include_children=true` verwenden.