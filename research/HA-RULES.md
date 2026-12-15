# Custom-Card-Bau in Home Assistant — Regelübersicht (Stand: Dezember 2026)

Recherche für eine Lovelace-Custom-Card (Lit + TypeScript, gebündelt zu einer JS-Datei) zur Anzeige eines selbst gehosteten Hermes Agent. Ziel-HA-Version: 2026.12. Alle Angaben mit Quelle und Zugriffsdatum (2026-12-15). Nicht Belegbares ist als **UNVERIFIED** markiert.

**Wichtiger Hinweis zur Quellenlage:** `developers.home-assistant.io` (GitHub-Repo `home-assistant/developers.home-assistant`) wurde am 16.10.2026 archiviert; die Entwickler-Dokumentation lebt unter `contributors.home-assistant.io` weiter. Die dortigen Frontend-Seiten wurden zuletzt am 04.12.2026 aktualisiert/verifiziert. Quelle: https://github.com/home-assistant/developers.home-assistant/blob/master/docs/frontend/custom-ui/custom-card.md (Repo-Banner „archived on Oct 16, 2026"; abgerufen 2026-12-15) und https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

---

## 1. Custom-Card-API

### 1.1 Grundstruktur: Web Component + `customElements.define`

Eine Custom-Card ist ein Custom Element (Web Component), das Home Assistant auf ein Dashboard legt; sie bekommt Konfiguration und `hass`-Objekt und rendert beliebigen Inhalt. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

- `customElements.define("state-card-example", StateCardExample)` — der Tag-Name ohne `custom:` wird zum Card-Typ `custom:state-card-example` im Dashboard-YAML. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).
- Registrierung als Dashboard-Ressource: URL `/local/state-card-example.js`, Typ **JavaScript module**. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).
- Für die Karten-Hintergrund/Border/Shadow das Element `ha-card` verwenden, damit die Karte aussieht wie die eingebauten und dem Theme folgt. `ha-card` ist ausdrücklich **keine zugesagte API** („Like every `ha-*` element, it is not a promised API"). Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).
- Ein Modul kann mehrere Dinge registrieren (Card + Card Features + Badge + Strategy); für jeden Picker-Typ eigenen Eintrag pushen (`window.customCards`, `window.customCardFeatures`, `window.customBadges`, `window.customStrategies`). Quelle: https://contributors.home-assistant.io/marketplace/guides/dashboard/ (abgerufen 2026-12-15).

### 1.2 `window.customCards` (Pickler-Metadaten)

```js
window.customCards = window.customCards || [];
window.customCards.push({
  type: "state-card-example",        // Pflicht: Tag-Name ohne "custom:"
  name: "State card",                // Name im Picker (Screenreader nutzen "name" oder "type")
  description: "Shows the state…",   // Kurzbeschreibung unter dem Namen
  preview: true,                     // Live-Preview im Picker (Default false)
  documentationURL: "https://…",     // Help-Link im Karten-Editor
  getEntitySuggestion: (hass, entityId) => ({…}) // optional, s. 1.7
});
```

Pflicht ist nur `type`. Es gibt **kein** Schlüsselbild/Icon-Feld: mit `preview: true` zeigt der Picker die Karte selbst (erstellt via `getStubConfig()` + `hass`; wirft `setConfig()` beim Stub, zeigt der Picker die Beschreibung statt Preview). Ohne `name` meldet Screenreader den `type`. Custom cards erscheinen im Picker in einem eigenen „Community"-Bereich. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/ (abgerufen 2026-12-15).

### 1.3 `setConfig(config)`

Wird bei der Kartenerstellung und bei Konfigurationsänderung aufgerufen (selten). Bei ungültiger Konfiguration eine `Error` werfen — HA zeigt die Fehlermeldung statt der Karte. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 1.4 `hass`-Objekt

- `set hass(hass)` wird bei **jeder** Zustandsänderung im Home mit einem neuen `hass`-Objekt gesetzt („That is often. Only update what changed."). Teile, die sich nicht geändert haben, behalten ihre Identität → Vergleich mit `!==` möglich. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ und https://contributors.home-assistant.io/frontend/reference/hass-object/ (abgerufen 2026-12-15).
- Wichtige Properties: `states` (per entity_id), `entities` (Registry: Name, Icon, Area, Device), `devices`, `areas`, `floors`, `services`, `config` (u. a. Version, Units, Timezone), `user`, `language`, `locale`, `themes`/`selectedTheme`, `panels`, `connection`, `connected`. Quelle: https://contributors.home-assistant.io/frontend/reference/hass-object/ (abgerufen 2026-12-15).
- Core-Aufrufe (alle Promise): `hass.callService(domain, service, data, target)`, `hass.callWS(cmd)`, `hass.callApi(method, path)`, `hass.fetchWithAuth(url)`, `hass.hassUrl(path)`. Quelle: https://contributors.home-assistant.io/frontend/reference/hass-object/ (abgerufen 2026-12-15).
- Text: `hass.localize(key, values)`, `hass.loadBackendTranslation(...)`. Quelle: https://contributors.home-assistant.io/frontend/reference/hass-object/ (abgerufen 2026-12-15).
- Formatter (Pflicht-Empfehlung für Anzeige): `hass.formatEntityState(stateObj)`, `hass.formatEntityAttributeValue(stateObj, attr)`, `hass.formatEntityAttributeName`, `…ToParts()`-Varianten für getrennte Zahl/Unit-Stilisierung. Quelle: https://contributors.home-assistant.io/frontend/reference/hass-object/ (abgerufen 2026-12-15).

### 1.5 `getCardSize()` (Masonry) und `getGridOptions()` (Sections)

- `getCardSize()`: Höhe der Karte in der Masonry-Ansicht, Zahl oder Promise; **1 = 50 Pixel**, Default 1. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).
- `getGridOptions()`: Größe in der Sections-Ansicht. **Ein Section ist ein 12-Spalten-Grid; Zeilen sind 56 px hoch, 8 px Abstand** (`rows: 2` = 120 px). Optionen: `columns` (Default 12, oder `"full"`), `rows` (Default `"auto"` → Höhe folgt Inhalt, keine Höhen-Resize), `min_columns`/`max_columns`, `min_rows`/`max_rows`. Empfehlung: Vielfache von 3 für Spalten (3/6/9/12). Ohne `getGridOptions()` nimmt die Karte volle Breite. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).
- Fremd-Elemente nach Größe fragen erst nach `await customElements.whenDefined(el.localName)` (Cards werden lazy geladen). Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 1.6 `getStubConfig()`, `getConfigForm()` vs. `getConfigElement()`

- `static getStubConfig(hass, entities, entitiesFallback)`: Startkonfiguration beim Auswählen im Picker; **ohne `type`** zurückgeben. `entities` = Entities nicht auf dem Dashboard, `entitiesFallback` = die dortigen; beide lassen unavailable/unknown Entities weg und können leer sein → Fallback wie `sun.sun` einbauen. Ohne Methode startet die Karte nur mit `type`. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/ (abgerufen 2026-12-15).
- `static getConfigForm()`: statische Methode, gibt ein Form-Schema zurück (`schema`, optional `computeLabel`, `computeHelper`, `assertConfig`); HA rendert dieselben Controls wie bei Built-in-Cards. Felder: `name`, `selector` (z. B. `entity`, `number`, `boolean`, `select`, `icon`, `theme`, `entity_name`), `required`, `default`, `context` (Feldverknüpfung), `visible`; Gruppierung via `type: "grid"` (spaltenweise, `column_min_width`) und `type: "expandable"`; `flatten: true`/leerer `name` legt Werte in die Hauptkonfiguration. `assertConfig` wirft eine Exception, um den visuellen Editor bei nicht darstellbarem YAML abzuschalten. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/ (abgerufen 2026-12-15).
- `static getConfigElement()`: eigenes Editor-Element (`document.createElement("my-card-editor")`); HA ruft darauf `setConfig()` und `hass` wie auf der Karte; bei Änderung `config-changed`-Event mit vollständiger neuer Konfiguration feuern (`bubbles: true, composed: true`). **Wenn beides vorhanden ist, gewinnt `getConfigElement()`.** Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/ (abgerufen 2026-12-15).
- Karte ohne Optionen: ohne `getConfigForm()`/`getConfigElement()` zeigt der Editor nur YAML und deaktiviert Visibility-/Layout-Tab; mit leerer Form (`{ schema: [] }`) bleibt der Config-Tab leer, Visibility/Layout funktionieren weiter. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/ (abgerufen 2026-12-15).

### 1.7 `getEntitySuggestion` (seit HA 2026.6)

Bestätigt: Seit **2026.6** kann eine Custom-Card im Card-Picker unter „By entity" vorgeschlagen werden. Opt-in über `getEntitySuggestion(hass, entityId)` auf dem `window.customCards`-Eintrag; Return: `null` (nicht passend), ein Vorschlag `{ config: { type: "custom:…", … }, label? }` oder ein Array davon. Nur vorschlagen, wenn Card zum Entity passt (Domain/Device-Class prüfen) — Vorschläge für alle Entities machen den Picker laut. Community-Erfahrung (nicht offiziell): wirft `getEntitySuggestion`, verwirft HA die gesamte Community-Sektion. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/, https://www.home-assistant.io/blog/2026/06/03/release-20266/ („2026.6: Pick a card, any card", Tip: `getEntitySuggestion` opt-in), https://github.com/alexpfau/calendar-card-pro/issues/373 (abgerufen 2026-12-15).

### 1.8 Entity-Namen: `hass.formatEntityName()` (Namensänderung 2026.11)

- Seit **HA 2026.4** exponiert das `hass`-Objekt `formatEntityName()` — dieselbe Funktion wie die Built-in-Cards. Quelle: https://contributors.home-assistant.io/blog/ („Format entity names in custom cards", Paul Bottein, 11.05.2026; abgerufen 2026-12-15).
- **2026.11: Namensmodell geändert.** Entities/Devices werden nur noch einmal benannt; `friendly_name` (Gerät + Entity-Name) wird abgebaut und soll deprecated werden. Karten/Badges/Rows ohne gesetzten Namen zeigen jetzt Gerätename + Entity-Name statt `friendly_name`. Templates sollen `entity_name()`, `device_name()`, `area_name()` verwenden. HA hat mit Dutzenden Custom-Card-Autoren zusammengearbeitet — „update your custom cards first". Quelle: https://www.home-assistant.io/blog/2026/11/04/release-202611/ und https://www.home-assistant.io/blog/2026/11/03/naming-things-in-home-assistant/ (abgerufen 2026-12-15).
- API: `hass.formatEntityName(stateObj, name, options)`. `name`: weglassen (friendly name), String (benutzergetippt), oder Name-Item(s) mit Typen `entity`, `device`, `parent_device`, `area`, `floor`, `text`; Items leerer Auflösung werden weggelassen; `options.separator`. Sicherer Vollname: `[{type:"parent_device"},{type:"device"},{type:"entity"}]` (Default des Frontends für composierte Namen). Quelle: https://contributors.home-assistant.io/frontend/reference/hass-object/ (abgerufen 2026-12-15).
- Im Card-Editor: `entity_name`-Selector liefert genau den Wert, den `formatEntityName()` akzeptiert → direkt durchreichen. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card-editor/ (abgerufen 2026-12-15).

### 1.9 More-Info-Dialog öffnen

- **Offizieller, dokumentierter Weg (seit HA 2023.7): `hass-action`-Event** feuern mit `detail = { config: { entity, tap_action: { action: "more-info" } }, action: "tap" }`, `bubbles: true, composed: true`. Damit stehen alle Card-Actions (more-info, assist, …) in Custom Cards zur Verfügung. Quelle: https://contributors.home-assistant.io/blog/2023/07/07/action-event-custom-cards/ (abgerufen 2026-12-15).
- Additionally existiert das direkte DOM-Event `hass-more-info` mit `detail = { entityId, view: "info" }` (`bubbles, composed`) — dokumentiert in der Community (Forenposting + Referenz auf `ha-more-info-dialog.ts` im Frontend-Repo), nicht in der offiziellen Doku als zugesagt. Quelle: https://community.home-assistant.io/t/canonical-way-to-show-a-more-info-dialog-from-a-custom-card/728075 (abgerufen 2026-12-15).
- Die Card-Helpers bieten `importMoreInfoControl` (Laden der More-Info-Controls). Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 1.10 Card Helpers (`window.loadCardHelpers()`)

Verfügbar, sobald das Dashboard-Panel geladen ist. Zurückgegeben werden u. a.: `createCardElement`, `createBadgeElement`, `createRowElement`, `createHeaderFooterElement`, `createHuiElement`; Dialoge `showAlertDialog`, `showConfirmationDialog`, `showPromptDialog`, `showEnterCodeDialog`; `importMoreInfoControl`; `computeCssColor`/`computeCssVariableName` (Theme-Farbnamen → CSS, **erst seit HA 2026.12**); `subscribeVisibility` (noch neuer). **Neuere Helpers fehlen in älteren HA-Versionen → auf Existenz prüfen und degradieren.** Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 1.11 `context-request` (nur die Daten abonnieren, die man braucht)

Statt vollem `hass` kann eine Card per `context-request`-CustomEvent (`bubbles`, `composed`) einen Context anfordern: `event.context = "states"`, `event.subscribe = true`, `event.callback = (value, unsubscribe) => …`. Keys (z. B. `states`, `entities`, `hassApi`, `hassInternationalization`) definiert in `src/data/context/index.ts`. Immer unsubscriben in `disconnectedCallback`. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 1.12 Deprecations: Frontend-Kontexte und -Komponenten

**Kontexte (internes Frontend):** Seit Mai 2026 werden Kontext-Gruppen (`registriesContext`, `internationalizationContext`, `connectionContext`, `uiContext`) bevorzugt; alte Einzel-Kontexte (`connectionSingleContext`, `localizeContext`, `localeContext`, `configSingleContext`, `themesContext`, `selectedThemeContext`, `userContext`, `userDataContext`, `panelsContext`, `authContext`) sind **deprecated und können jederzeit entfernt werden**. Für Custom Cards relevant: Built-in-Cards wandern von `hass`-Property zu Contexts ab (Referenzbeispiel `hui-button-card.ts`). Quelle: https://contributors.home-assistant.io/blog/2026/05/04/frontend-context-groups-decorators/ und https://contributors.home-assistant.io/frontend/architecture/hass-and-contexts/ (abgerufen 2026-12-15).

**Komponenten-Entfernungen (relevant, wenn die Card `ha-*`-Elemente nutzt):**
- **2026.11:** `ha-md-list`/`ha-md-list-item` entfernt (→ `ha-list-base`/`ha-list-item-base`/`ha-list-item-button`); `ha-formfield` entfernt (`ha-switch`/`ha-checkbox` rendern ihr Label selbst im Default-Slot); `--mdc-typography-*`-CSS-Properties haben keine Wirkung mehr (→ `--ha-font-*`); Chip- und Icon-Button-Properties umbenannt (`--md-*` → `--ha-*`); `ha-outlined-icon-button` basiert jetzt auf `ha-icon-button`. Themes können seit 2026.11 den Hintergrund jedes Panels setzen (`--ha-panel-background` etc.) — Custom Panels sollen eigenes `background-color: var(--primary-background-color)` vom Host entfernen. Quelle: https://contributors.home-assistant.io/blog/2026/10/28/frontend-component-updates-2026.11/ (abgerufen 2026-12-15).
- **2026.12:** `ha-list`, `ha-list-item`, `ha-check-list-item`, `ha-radio-list-item` entfernt — Frontend nutzt **keine Material Web Components mehr** (`mwc-*` raus). Ersatz: `ha-list-base` + `ha-list-item-base`/`ha-list-item-button`, `ha-list-nav`, `ha-list-selectable` + `ha-list-item-option` (Events: `ha-list-item-selected`/`ha-list-item-deselected`; `--ha-list-padding`, `--ha-list-gap`, `--ha-row-item-*` statt `--mdc-list-*`). Quelle: https://contributors.home-assistant.io/blog/2026/11/25/frontend-component-updates-2026.12/ (abgerufen 2026-12-15).
- **2026.9/2026.10:** Keinededizierte „Frontend component updates"-Posts für 2026.9 und 2026.10 gefunden (Blog-Liste springt von 2026.8 auf 2026.11) — **UNVERIFIED, dass es dort keine Component-Updates gab**. Aus den Frontend-Releases geht für Card-Entwickler Relevantes hervor: u. a. „Drop hass from the entity selector" (#55380), „Drop hass from the button, gauge, light, plant, picture and markdown cards" (#55329), „Drop hass from the clock, glance …" (#54901) — die Context-Migration läuft also weiter; „Load custom modules after the scoped registry polyfill" (#54444). Quelle: https://github.com/home-assistant/frontend/releases/tag/20261028.0 und https://contributors.home-assistant.io/blog/rss.xml (abgerufen 2026-12-15).
- Allg. Regel der Doku: `ha-*`-Elemente sind keine zugesagte API — bei Component-Änderungen kann sich das auswirken; eingebauter Code (`src/panels/lovelace/cards/`) ist das Referenzbeispiel. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 1.13 Barrierefreiheit (offizielle Anforderungen an Cards)

Native Controls verwenden (Keyboard + Screenreader), jedem Control einen accessible Namen geben (`aria-label` bei Icon-Buttons), Focus-Ring erhalten (`:focus-visible`), Farbkontraste in Hell- **und** Dunkel-Theme prüfen, Theme-Variablen bevorzugen. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

---

## 2. Theming

### 2.1 Zwei Variablen-Schichten

- **Klassische Theme-Variablen** ohne `--ha-`-Präfix (in Theme-Dateien ohne `--`, in CSS mit `--`): `primary-color`, `accent-color`, `card-background-color` etc. Definiert in `src/resources/theme/color/color.globals.ts`; das sind die Variablen, die die meisten User-Themes setzen. Quelle: https://contributors.home-assistant.io/frontend/architecture/theming/ (abgerufen 2026-12-15).
- **Design-Tokens** mit `ha-`-Präfix für neuere Komponenten:Spacing `--ha-space-1…20` (4-px-Schritte), Radien `--ha-border-radius-*`, Typography `--ha-font-*`, Farbpaletten `--ha-color-primary-40` etc. Definiert in `core.globals.ts`, `typography.globals.ts`, `color/core.globals.ts`, `color/semantic.globals.ts`. Quelle: https://contributors.home-assistant.io/frontend/architecture/theming/ (abgerufen 2026-12-15).
- **Warnung der Doku:** „Variables can be renamed or removed in any release, so test your theme with every beta." → Cards sollten Fallbacks setzen, z. B. `var(--primary-color, #03a9f4)`. Quelle: https://contributors.home-assistant.io/marketplace/reference/theme-variables/ (abgerufen 2026-12-15).

### 2.2 Wichtige aktuelle Werte (Hell/Dark)

Aus der generierten Referenz „Theme variables" (Stand Frontend `dev` @ `afcf7d4e08`, abgerufen 2026-12-15):

**Hauptfarben (Light | Dark):**

| Variable | Light | Dark |
|---|---|---|
| `primary-color` | `var(--ha-color-primary-40)` | gleich |
| `accent-color` | `#ff9800` | gleich |
| `error-color` | `#db4437` | gleich |
| `warning-color` | `#ffa600` | gleich |
| `success-color` | `#43a047` | gleich |
| `divider-color` | `rgba(0,0,0,0.12)` | `rgba(225,225,225,0.12)` |
| `outline-color` / `outline-hover-color` | `rgba(0,0,0,0.12)` / `rgba(0,0,0,0.24)` | `rgba(225,225,225,0.12)` / `rgba(225,225,225,0.24)` |
| `shadow-color` | `rgba(0,0,0,0.16)` | `rgba(0,0,0,0.48)` |
| `disabled-color` | `#bdbdbd` | `#464646` |

**Text (Light | Dark):** `primary-text-color` = `var(--ha-color-text-primary)` | `#e1e1e1`; `secondary-text-color` = `var(--ha-color-text-secondary)` | `#9b9b9b`; `text-primary-color` = `#ffffff`; `disabled-text-color` = `#bdbdbd` | `#6f6f6f`.

**Hintergründe (Light | Dark):** `card-background-color` `#ffffff` | `#1c1c1c`; `primary-background-color` `#fafafa` | `#111111`; `secondary-background-color` `#e5e5e5` | `#282828`; `clear-background-color` `#ffffff` | `#111111`.

**Schatten (Tokens):** `--ha-box-shadow-s/-m/-l` mit hellen und dunklen Varianten (z. B. `-s` Light: `0 1px 2px 0 rgba(0,0,0,0.08), 0 1px 3px 0 rgba(0,0,0,0.12)`).

**Semantic-Tokens (z. B. für Statusanzeigen einer Agent-Card):** `--ha-color-text-primary/secondary/disabled/link`, `--ha-color-border-{primary,neutral,danger,warning,success}-{quiet,normal,loud}`, `--ha-color-fill-{danger,warning,success,…}-{quiet,normal,loud}-{resting,hover,active}` — alle abgeleitet von Paletten `--ha-color-{red,orange,green,…}-NN`.

**Typography-Tokens:** `--ha-font-family-body` (`Roboto, Noto, sans-serif`), `--ha-font-family-code`, Gewichte `--ha-font-weight-{light,normal,medium,bold}`, Größen-Skala `--ha-font-size-scale`, `--ha-line-height-{condensed,normal,expanded}`.

**Radien/Spacing:** `--ha-border-width-{sm,md,lg}` (1/2/3 px), `--ha-border-radius-*`, `--ha-space-*`.

**RGB-Varianten:** `rgb-primary-color` etc. werden automatisch aus Hex-Werten abgeleitet, wenn ein Theme eine Variable setzt; nur bei Nicht-Hex-Werten manuell setzen.

Quelle für alle Tabellen: https://contributors.home-assistant.io/marketplace/reference/theme-variables/ (abgerufen 2026-12-15).

### 2.3 Hell/Dunkel-Verhalten

- Das Frontend setzt pro Modus eigene Werte („Dark"-Spalte); „Not set" heißt: Komponente nutzt eigenen Default. Viele Defaults zeigen auf andere Variablen (`var(--primary-color)`) und folgen dieser Kette. Quelle: https://contributors.home-assistant.io/marketplace/reference/theme-variables/ (abgerufen 2026-12-15).
- Empfehlung aus der Card-Doku: „Check every color pair for contrast in both light and dark themes. Prefer the theme variables so your card adapts to each theme." Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).
- Seit 2026.11: Panel-Hintergründe kommen aus `--ha-panel-background` (Default `--primary-background-color`); Karten-Hintergrund aus `--card-background-color` / `--ha-card-background` (Default `var(--card-background-color, white)`). Quelle: https://contributors.home-assistant.io/blog/2026/10/28/frontend-component-updates-2026.11/ und https://contributors.home-assistant.io/marketplace/reference/theme-variables/ (abgerufen 2026-12-15).
- `computeCssColor("red")` → `var(--red-color)` (Card-Helper, seit 2026.12); nicht Theme-Farbnamen (z. B. `#ff0000`) kommen unverändert zurück. Quelle: https://contributors.home-assistant.io/frontend/custom-ui/card/ (abgerufen 2026-12-15).

### 2.4 card-mod (Community-Plugin, nicht offiziell)

- card-mod injiziert CSS in Karten, die ein `hui-card`-Element enthalten oder ein `ha-card`-Element enthalten; Stylesite bei modernen Karten ist der Shadow-Root (unterstes Element `:host`, oft erstes Element `ha-card`). Karten ohne `ha-card` brauchen den `custom:mod-card`-Wrapper. Quelle: https://github.com/thomasloven/lovelace-card-mod (README; abgerufen 2026-12-15).
- Theme-CSS-Variablen können in card-mod sowohl gesetzt als auch verwendet werden (`--ha-card-background: teal; color: var(--primary-color);`). Quelle: https://github.com/thomasloven/lovelace-card-mod (abgerufen 2026-12-15).
- Kompatibilität/Versionierung: offizielle Tabelle nennt max. card-mod-Version pro HA-Version (2026.2.0 → 4.2.0); maintainierte Forks existieren für HA ≥ 2026.8 (z. B. trooperthorn/ha_card-mod, ab v4.2.1). **UNVERIFIED — aktuelle card-mod-Version für HA 2026.12 nicht in einer offiziellen Quelle bestätigt.** Quelle: https://github.com/thomasloven/lovelace-card-mod und https://github.com/trooperthorn/ha_card-mod (abgerufen 2026-12-15).
- Praxis-Folgerung für unsere Card: `ha-card` als Wurzel verwenden → card-mod-Kompatibilität „almost every card". Quelle: https://github.com/thomasloven/lovelace-card-mod (README; abgerufen 2026-12-15).

---

## 3. Datenanbindung (REST, Templates, Packages, command_line)

### 3.1 REST-Integration: mehrere Sensoren aus einer Ressource

- Die `rest:`-Integration (RESTful) pollt **eine** Ressource und kann daraus **mehrere** Sensoren (`sensor:`-Liste) und Binary Sensoren (`binary_sensor:`-Liste) erzeugen — „allows defining multiple sensors from a single HTTP endpoint, reducing the number of requests to the same service". Quelle: https://www.home-assistant.io/integrations/rest/ und https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).
- Configuration Variables (RESTful-Integration): `resource` **oder** `resource_template` (mit Template-Support), `method` (GET/POST), `payload`/`payload_template`, `headers` (List | Template), `params`, `verify_ssl`, `timeout` (Default 10 s), `authentication` (basic/digest), `username`/`password`, `scan_interval` (Default 30 s), `encoding`, `sensor`-/`binary_sensor`-Listen (alle Optionen des jeweiligen Sensor-Platforms erlaubt). **Wichtig: entweder `resource` oder `resource_template`.** Quelle: https://www.home-assistant.io/integrations/rest/ (abgerufen 2026-12-15).
- Pro Sensor in der Liste: `name`, `value_template`, `json_attributes` (Liste von Keys), `json_attributes_path` (JSONPath zur Position der `json_attributes` im JSON), `unit_of_measurement`, `device_class`, `state_class` etc. XML-Antworten (`text/xml`, `application/xml`, `application/xhtml+xml`) werden automatisch per xmltodict zu JSON konvertiert. Quelle: https://www.home-assistant.io/integrations/sensor.rest/ und https://www.home-assistant.io/integrations/rest/ (abgerufen 2026-12-15).
- Templates: eingehende Payloads werden mit `value_json` (JSON) bzw. `value` (Non-JSON) gerendert, z. B. `{{ value_json.temperature | round(1) }}`; zusätzlich `this` (aktueller Entity-State) verfügbar. Quelle: https://www.home-assistant.io/integrations/rest/ (abgerufen 2026-12-15).
- Beispiel „mehrere Sensoren aus einer Ressource": `rest: - resource: "http://…/endpoint" sensor: - name: Time / value_template: "{{ value_json.time }}" …`. Quelle: https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).

### 3.2 Fehler/Timeout-Verhalten bei REST

- `timeout`: „The maximum time in seconds to wait for data from the endpoint. **If the timeout is reached, the sensor will become `unavailable`.**" (Default 10 s). Quelle: https://www.home-assistant.io/integrations/rest/ und https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).
- Alle Entities: „When `available` is `False`, the state is `unavailable`"; State `None` → `unknown`. Quelle: https://contributors.home-assistant.io/core/entities/state-attributes/ (abgerufen 2026-12-15).
- `availability`-Template (Sensor-Plattform) erlaubt eigene Verfügbarkeitslogik. Quelle: https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).
- Manueller Refresh aus Automation/Script: `homeassistant.update_entity`-Aktionsaufruf auf den Sensor. `force_update` erzeugt Events auch bei unverändertem Wert (für Langzeit-Statistiken). Quelle: https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).
- **UNVERIFIED:** Genaues Verhalten bei HTTP-Fehlercodes (4xx/5xx) jenseits des Timeout-Texts — die offizielle Doku nennt explizit nur das Timeout-Ergebnis `unavailable`.

### 3.3 Bearer-/Header-Auth aus secrets.yaml

Offizielles Muster (sensor.rest): Token in `secrets.yaml` legen — **inklusive Wort „Bearer"** — und per `!secret` im Header referenzieren:

```yaml
sensor:
  - platform: rest
    resource: http://IP:5000/sensor
    headers:
      Authorization: !secret my_sensor_secret_token
# secrets.yaml:
# my_sensor_secret_token: Bearer ***
```

Alternativ `headers:` als Template, z. B. `Authorization: Bearer {{ states("input_text.my_access_token") }}`. Quelle: https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).

### 3.4 rest_command

- Exponiert REST-Aufrufe als Aktionen (`rest_command.<name>`), aufrufbar aus Scripts/Automationen. Variablen: `url` (Template), `method` (get/patch/post/put/delete), `headers` (Map), `payload` (Template), `authentication` (basic/digest), `username`/`password`, `timeout` (Default 10), `content_type`, `verify_ssl`, `insecure_cipher`, `skip_url_encoding`. Reload-Aktion: `rest_command.reload`. Quelle: https://www.home-assistant.io/integrations/rest_command/ (abgerufen 2026-12-15).
- Response-Handling: mit `response_variable` bekommt die Automation ein Dict mit `status` (HTTP-Code), `content` (Body als Text/JSON) und `headers`. Quelle: https://www.home-assistant.io/integrations/rest_command/ (abgerufen 2026-12-15).
- Headers mit `!secret` möglich (offizielles Beispiel: `authorization: !secret rest_headers_secret`). Quellen: https://www.home-assistant.io/integrations/rest_command/ (abgerufen 2026-12-15).

### 3.5 Template-Sensoren

- Currente Syntax: `template:`-Integration mit Entity-Blöcken (`template: - sensor: - name: … state: >…`). **Das alte Format `sensor: - platform: template` wird nicht mehr unterstützt** (HA zeigt eine Repair-Meldung). Quelle: https://www.home-assistant.io/integrations/template/ (abgerufen 2026-12-15).
- State-based Template-Entities aktualisieren automatisch, sobald sich eine der referenzierten Daten ändert. Trigger-based Entities (`triggers:` im Automation-Format) aktualisieren nur bei Trigger; State, inkl. Attribute, wird bei Neustart wiederhergestellt (außer buttons/images/update). Quelle: https://www.home-assistant.io/integrations/template/ (abgerufen 2026-12-15).
- Für „einen Request, viele Sensoren" wird in der offiziellen Doku ausdrücklich dieses Muster empfohlen: „From that single request, multiple sensors can be created by using template sensors" (REST-Quelle als Template-Entity-Source). Quelle: https://www.home-assistant.io/integrations/sensor.rest/ (abgerufen 2026-12-15).
- UI-Helper „Template" verfügbar (benötigt `default_config:`). Quelle: https://www.home-assistant.io/integrations/template/ (abgerufen 2026-12-15).

### 3.6 YAML-Packages

- Packages bündeln Konfiguration mehrerer Integrationen; definiert unter `homeassistant: packages:` — inline oder per `!include` in eigene Dateien. Quelle: https://www.home-assistant.io/docs/configuration/packages/ (abgerufen 2026-12-15).
- Ordner-Muster: `homeassistant: packages: !include_dir_named packages` (Dateiname = Paketname, Dateinamen global eindeutig) oder `!include_dir_merge_named` (Paketname muss Top-Level-Key in der Datei sein). Quelle: https://www.home-assistant.io/docs/configuration/packages/ (abgerufen 2026-12-15).
- Merge-Regeln: plattformbasierte Integrationen mergen immer; Integrationen mit Entity-ID-Keys brauchen eindeutige Keys; `auth_providers` muss in `configuration.yaml` bleiben. Quelle: https://www.home-assistant.io/docs/configuration/packages/ (abgerufen 2026-12-15).
- **UNVERIFIED:** Ob/wie `!include`/Packages in UI verwaltete Konfiguration (`.storage`) funktionieren darf — die Docs beschreiben nur `configuration.yaml`-basierte Includes.

### 3.7 command_line-Sensor (Fallback)

- YAML-only-Integration (`command_line:` mit `sensor:`/`binary_sensor:`/`switch:`/`cover:`/`notify:`-Blöcke); Reload ohne Restart via `command_line.reload`. Quelle: https://www.home-assistant.io/integrations/command_line/ (abgerufen 2026-12-15).
- Wichtige Optionen: `command` (Template; Pflicht), `command_timeout` (Default 15 s), `scan_interval` (Default 30 s), `value_template`, `json_attributes` + `json_attributes_path`, `availability` (Template), `device_class`, `unit_of_measurement`. Quelle: https://www.home-assistant.io/integrations/command_line/ (abgerufen 2026-12-15).
- **Limitierungen (offiziell dokumentiert):** Command in einfache Quotes fassen (Single-Quote verdoppeln `''`); mit Templates läuft der Befehl in eingeschränkter Umgebung — **kein `~`-Expansion, keine Pipes `|`, keine Redirects `>`/`>>`; nur Inhalte NACH dem ersten Leerzeichen sind templatierbar, der Befehlsname selbst muss wörtlich stehen**. Quelle: https://www.home-assistant.io/integrations/command_line/ (abgerufen 2026-12-15).
- Return-Code: Für `switch` gilt dokumentiert: `command_on_state` — „Returning a result code `0` will indicate that the switch is on"; für `cover` analog (0 = geschlossen, 100 = offen). Für den reinen **Sensor** wird kein `return_code` als Attribut dokumentiert — **UNVERIFIED — Quelle nicht gefunden** (bei Fehlschlag wird der State typischerweise `unknown`; explizit nicht dokumentiert).
- JSON-Output wird wie bei REST ausgewertet (`value_json`), `json_attributes` + Pfad funktionieren similarly. Quelle: https://www.home-assistant.io/integrations/command_line/ (abgerufen 2026-12-15).

---

## 4. Recorder: große Attribute

- **16-KiB-Limit:** „The recorder stores every state change, including its attributes. It leaves out only a few, like `attribution` and `supported_features`, and **it drops all attributes of a state, with a warning in the log, when together they are larger than 16 KiB**." Quelle: https://contributors.home-assistant.io/core/entities/state-attributes/ (abgerufen 2026-12-15).
- Konsequenz für unsere Card-Datenquelle: Wenn der Hermes-Agent eine große Attributliste (z. B. lange Sessions-/Eventlisten) als Sensor-Attribute liefert, verwirft der Recorder **alle** Attributes dieses States bei >16 KiB — Historie/Graphen für diese Attribute bleiben leer; Log-Warnung „State attributes … exceed maximum size" (bestätigt durch Community-Quellen mit exaktem Limit 16.384 Bytes). Quelle: https://homelabfixlog.com/blog/home-assistant-recorder-database-too-large-sqlite-mariadb/ (Community; abgerufen 2026-12-15) — Primärquelle wie oben.
- Ausgeschlossen werden ohnehin nur wenige: `attribution`, `supported_features` u. a.; für Integrationen gibt es `_unrecorded_attributes` / `_entity_component_unrecorded_attributes` (class attributes). Für YAML-Sensoren gilt: `_unrecorded_attributes` ist ein Python-Class-Attribut und für YAML-Rest-Sensoren nicht setzbar — **UNVERIFIED — ob es für YAML-Sensoren eine Äquivalent-Option gibt, nicht gefunden**. Quelle: https://contributors.home-assistant.io/core/entities/state-attributes/ (abgerufen 2026-12-15).
- State-Limit: max. 255 Zeichen; längere States → Error-Log + `unknown`. Lange Texte gehören in Attribute (die aber dem 16-KiB-Limit unterliegen). Quelle: https://contributors.home-assistant.io/core/entities/state-attributes/ (abgerufen 2026-12-15).
- Best Practice (aus Contributor-Doku + Integrationen-Praxis): Große Listen nicht als Attribute mitschleppen, sondern getrennte Sensoren/Entities oder externen Cache verwenden; Attributes die sich nicht ändern, füllen nur die DB. Quellen: https://contributors.home-assistant.io/core/entities/state-attributes/ und https://github.com/linkian19/ha-hockey-tracker (Community-Beispiel; abgerufen 2026-12-15).

---

## 5. HA-Marketplace (ersetzt HACS seit 2026.11)

Bestätigt: **Seit HA 2026.11 ist HACS als „Marketplace"-Integration in Core eingebaut** (Panel Settings > Marketplace), standardmäßig eingerichtet; HACS als Custom-Integration wird blockiert und bei Migration entfernt. „The Marketplace is HACS, brought into Home Assistant with as few changes as possible" — gleicher Katalog (`hacs/default`), gleiches `hacs.json`, dieselbe HACS-Action. Quelle: https://contributors.home-assistant.io/marketplace/how-it-works/, https://www.home-assistant.io/blog/2026/11/04/release-202611/, https://hacs.xyz/docs/marketplace/ (abgerufen 2026-12-15).

### 5.1 Repo-Anforderungen (Dashboard-Plugin)

- Öffentliches GitHub-Repo, `hacs.json` im Root (**ohne das kann der Marketplace nicht installieren/aktualisieren**), `README.md` im Root. Für den Katalog zusätzlich: GitHub-Beschreibung, Topics, Issues aktiv, mindestens ein Release (für Templates Pflicht, empfohlen für alle). Quelle: https://contributors.home-assistant.io/marketplace/reference/repository-structure/ (abgerufen 2026-12-15).
- Der Katalog-Typ heißt `plugin` (Marketplace zeigt „Dashboard"). Quelle: https://contributors.home-assistant.io/marketplace/guides/dashboard/ (abgerufen 2026-12-15).
- Installationsorte: Marketplace lädt die JS-Datei (+ Nachbarfiles) nach `www/community/<repo-name>/` und registriert sie als Dashboard-Ressource Typ `module` unter `/local/community/<repo-name>/<file>` mit `?v=<id>-<version>`-Cache-Buster. Bei YAML-verwalteten Ressourcen zeigt der Install-Dialog nur an, was hinzugefügt werden muss. Quelle: https://contributors.home-assistant.io/marketplace/guides/dashboard/ (abgerufen 2026-12-15).

### 5.2 `hacs.json` (Reference)

Beispiel:

```json
{
  "name": "My awesome card",
  "filename": "my-awesome-card.js",
  "homeassistant": "2026.11.0"
}
```

Keys (Reference-Seite): `name` (von HACS und Katalog verlangt), `content_in_root` (Inhalt im Repo-Root statt Unterordner; für Plugins dann nur Root-Suche, kein ZIP), `filename` (Zu installierende Datei für Dashboard-Plugin/Template; bei `zip_release` der ZIP-Asset-Name), `zip_release` (Installation aus ZIP am Release; HACS kannte das nur für Integrationen, Marketplace verweigert es für Templates), `country`, `homeassistant` (Mindest-HA-Version). Quelle: https://contributors.home-assistant.io/marketplace/reference/hacs-json/ (abgerufen 2026-12-15).

- Dateinamen-Auflösung ohne `filename`: `<repo>.js` (mit `lovelace-`-Präfix abgeschnitten), `<repo>.js`, `<repo>.umd.js`, `<repo>-bundle.js` — zuerst in den Assets des letzten Releases, dann Repo-Root, dann `dist/`. **Der Build wird nicht vom Marketplace gemacht** — gebaute Datei committen (`dist/`) oder per GitHub-Action am Release anhängen; Dependencies (Lit!) ins Bundle einpacken, das Frontend teilt keine eigene Kopie. Quelle: https://contributors.home-assistant.io/marketplace/guides/dashboard/ (abgerufen 2026-12-15).
- **ZIP-Versand (seit 2026.12):** ZIP mit demselben Namen wie die JS-Datei (`.js`→`.zip`), JS-Datei im ZIP-Root oder in einem einzelnen Root-Ordner (`dist/`); bei beidem (JS + ZIP im Release) installiert der Marketplace das ZIP. Nur-ZIP → `"homeassistant": "2026.12.0"` in `hacs.json` setzen, damit ältere Versionen es nicht angeboten bekommen. Empfehlung derzeit: beide Dateien (ZIP + Single-File-Fallback) an jedes Release hängen. Quelle: https://contributors.home-assistant.io/blog/2026/11/24/dashboard-cards-zip-files/ und https://contributors.home-assistant.io/marketplace/guides/dashboard/ (abgerufen 2026-12-15).

### 5.3 Validierungs-Action/Workflow

- Offizielle GitHub Action `hacs/action@main` in `.github/workflows/validate.yaml` (on push/pull_request/schedule/workflow_dispatch), Input `category: "plugin"` (bzw. `integration`, `theme`, `template`). Checks u. a.: Repository nicht archiviert, README vorhanden, etc.; für Integrationen zusätzlich hassfest. Quelle: https://contributors.home-assistant.io/marketplace/reference/validation/ (abgerufen 2026-12-15).
- Marketplace-Checks bei Installation (vor/nach dem Schreiben der Dateien): `hacs.json` im Root; nicht archiviert/entfernt; Dateien an der richtigen Stelle; für Dashboards: **JavaScript-Datei muss vorhanden sein**; Download/ZIP entpackt ≤ 100 MiB und ≤ 50.000 Dateien. Bei Fehlschlag: Installation scheitert, Dateien werden zurückgerollt. Quelle: https://contributors.home-assistant.io/marketplace/reference/validation/ und https://contributors.home-assistant.io/marketplace/how-it-works/ (abgerufen 2026-12-15).
- Katalog-Aufnahme (PR zu `hacs/default`): automatisierte Checks — HACS-Validation, `hacs.json` mit mind. `name`, nicht archiviert, mindestens ein Release, Repo-Besitz, für Dashboard-Plugins/Themes **Bilder im README**, Beschreibung + Topics + Issues an, Lint (JSON valide/sortiert). Quelle: https://contributors.home-assistant.io/marketplace/guides/catalog/ (abgerufen 2026-12-15).

### 5.4 Release-Prozess

- Installationen „anderer Versionen" und Custom Repos laufen über die GitHub API; Custom Repos brauchen eine GitHub-Verbindung (Device Sign-in, liest nur öffentliche Infos). Quelle: https://contributors.home-assistant.io/marketplace/how-it-works/ und https://www.home-assistant.io/blog/2026/11/04/release-202611/ (abgerufen 2026-12-15).
- Repo ohne `hacs.json` bleibt installiert, kann aber nicht aktualisiert werden. Quelle: https://www.home-assistant.io/integrations/marketplace/ (abgerufen 2026-12-15).
- Zwei Cards dürfen sich keinen Install-Ordner teilen (Ordnername = Repo-Name ohne Owner → Kollisionsablehnung). Quelle: https://contributors.home-assistant.io/marketplace/guides/dashboard/ (abgerufen 2026-12-15).
- **UNVERIFIED:** Ob der Marketplace eigene „Validierungs-Workflows" im Repo vorschreibt oder nur die Doku-Empfehlung (HACS action) gilt — eine separate offizielle Marketplace-Action (statt `hacs/action`) wurde nicht gefunden.

---

## 6. Bonus: Struktur von github.com/strhwste/ha-openuv-card

- Minimal-Repo, **kein Build-System**: Root enthält nur `LICENSE`, `README.md`, `hacs.json` und eine einzige Kartei `uv-dashboard-card.js` (kein `src/`, kein `dist/`, kein package.json sichtbar) — Single-File-Card in Vanilla-JS. Quelle: https://github.com/strhwste/ha-openuv-card (Dateiliste; abgerufen 2026-12-15).
- `hacs.json`: `{"name": "UV Dashboard Card", "render_readme": true, "homeassistant": "2026.3.0", "content_in_root": true, "filename": "uv-dashboard-card.js"}` — registriert via `window.customCards`, HACS-Repo-Badge (`my.home-assistant.io/redirect/hacs_repository/?…&category=plugin`), Installation manuell per `/local/uv-dashboard-card.js`-Resource. Quelle: https://raw.githubusercontent.com/strhwste/ha-openuv-card/main/hacs.json und https://github.com/strhwste/ha-openuv-card (README; abgerufen 2026-12-15).
- Features laut README: automatische Entity-Erkennung, theming via HA-CSS-Variablen, visueller Editor, DE/EN-UI — d. h. klassisches `getConfigElement`/`getConfigForm`-Muster. **UNVERIFIED:** Welcher Editor-Mechanismus intern genutzt wird (nur aus README-Folgerung).
- Vergleich zu unserem Vorhaben: ha-openuv-card ist der einfache Single-File-Weg (content_in_root); für Lit/TypeScript mit Bundle ist der in 5.2 beschriebene Weg (`dist/`-Build + Release-Asset, ggf. ZIP) der dokumentierte.

---

## Offene Punkte / Risiken

1. **developers.home-assistant.io ist archiviert** (16.10.2026) — alle offiziellen Card-/Frontend-Links zeigen jetzt auf contributors.home-assistant.io; ältere Tutorials dort können veraltet sein.
2. **2026.9/2026.10:** keine dedizierten „Frontend component updates"-Posts gefunden (UNVERIFIED, ob keine_changes gab); relevante API-Verschiebungen („Drop hass from … cards") laufen über Frontend-Releases — bei Komponenten-Nutzung Risiken durch weitere `ha-*`-Änderungen (kaum zugesagte API).
3. **card-mod:** aktuelle Kompatibilitäts-Version für HA 2026.12 nicht offiziell bestätigt (UNVERIFIED); card-mod ist Community-Software mit Maintainern-Übergabe (UIX-Fork erwähnt). Unsere Card sollte ohne card-mod-Voraussetzungen funktionieren.
4. **REST-Fehlerverhalten:** nur Timeout→`unavailable` ist offiziell dokumentiert; exaktes Verhalten bei HTTP-Fehlercodes nicht belegt (UNVERIFIED).
5. **command_line `return_code`:** für den Sensor-Plattform-Typ ist kein Return-Code-Attribut dokumentiert (UNVERIFIED); nur für switch/cover gibt es dokumentierte Return-Code-Semantik.
6. **Recorder 16 KiB:** Primärquelle bestätigt 16 KiB inkl. Log-Warnung; die exakte Fehlermeldung/Byte-Zahl (16.384) stammt aus einer Community-Quelle. Ob es für YAML-Sensoren eine `_unrecorded_attributes`-Equivalent-Option gibt, ist nicht belegt (UNVERIFIED).
7. **`getEntitySuggestion`-Robustheit:** Community-Bericht, dass eine werfende Implementierung die ganze Community-Sektion im Picker killt — defensiv try/catchen (Community-Quelle, nicht offiziell).
8. **Helfer-Versionsabhängigkeit:** `computeCssColor`/`computeCssVariableName` erst ab 2026.12, `subscribeVisibility` noch neuer — Feature-Detection nötig, wenn die Card auch auf älteren Instanzen laufen soll.
9. **ZIP-Installation erst ab 2026.12** — bis dahin Single-File-Fallback mitliefern, sonst scheitert Installation auf <=2026.10 (dokumentiert).
10. **Marketplace-Validierung:** keine eigene „Marketplace Action" gefunden; offizieller Weg ist nach wie vor `hacs/action@main` mit `category: "plugin"` (Stand der Recherche).
