# Ausgabenrechner

Private Web-App zum Erfassen und Auswerten von Ausgaben: Ausgaben schnell eintragen, nach Kategorien
sortieren, Monats- und Jahresübersicht mit Diagrammen ansehen und Kontoauszüge von Sparkasse und PayPal
per CSV importieren. Läuft aktuell als lokaler Prototyp auf dem eigenen Rechner.

## Kurzanleitung (Windows)

Einmalig installieren: [Docker Desktop](https://www.docker.com/products/docker-desktop/), Java 21 und Node.js 22.

| Was        | Wie                                                                  |
|------------|----------------------------------------------------------------------|
| Starten    | `start.cmd` doppelklicken, nach etwa einer Minute öffnet sich der Browser |
| Benutzen   | http://localhost:5173, beim ersten Mal ein Konto registrieren         |
| Beenden    | `stop.cmd` doppelklicken, die Daten bleiben erhalten                  |
| Testdaten  | bei laufender App `testdaten.cmd`, Anmeldung `test@ausgabenrechner.local` / `testdaten123` |

Offene Aufgaben stehen in den [Issues](https://github.com/Artak-Davtyan/ausgabenrechner/issues), der Gesamtplan in `PLAN.md`.

## Lokal starten (Details)

Voraussetzungen: Java 21, Node.js 22, Docker

**Windows, mit einem Klick:** `start.cmd` doppelklicken. Das Skript startet bei Bedarf Docker Desktop,
die Datenbank, Backend und Frontend (je ein eigenes Fenster), installiert fehlende Frontend-Pakete
und öffnet den Browser. `stop.cmd` beendet alles wieder, die Daten bleiben erhalten.

Von Hand, in drei Terminals:

```bash
docker compose up -d                       # 1. PostgreSQL starten
cd backend && ./mvnw spring-boot:run       # 2. Backend auf http://localhost:8080
cd frontend && npm install && npm run dev  # 3. Frontend auf http://localhost:5173
```

Die App läuft dann unter http://localhost:5173. Das Frontend leitet alle Anfragen an `/api`
im Entwicklungsmodus an das Backend weiter.

### Testdaten

Während der Entwicklung gibt es ein eigenes Testkonto mit erfundenen Beispielausgaben für 2025 (2026 bleibt leer für eigene CSV-Importe)
(Miete, Einkäufe, Abos, Urlaub im August, Geschenke im Dezember, eine Werkstattrechnung als Ausreißer).
Das Backend muss laufen, dann `testdaten.cmd` doppelklicken (oder `node scripts/testdaten.mjs`).

- Anmelden mit `test@ausgabenrechner.local` / `testdaten123`
- Erneutes Ausführen ersetzt die Testausgaben, es entstehen keine doppelten Einträge
- `testdaten.cmd --loeschen` leert das Testkonto wieder
- Echte Konten werden nicht verändert

Tests:

```bash
cd backend && ./mvnw verify   # Backend, braucht Docker für Testcontainers
cd frontend && npm test       # Frontend
```

## API

Alle Endpunkte außer Registrierung und Login brauchen ein Token im Header
`Authorization: Bearer <token>`. Ohne gültiges Token antwortet die API mit 401.
Jeder Nutzer sieht nur seine eigenen Kategorien und Ausgaben.
Beträge werden immer in Cent übergeben (`1299` = 12,99 €).

### Anmeldung

| Methode | Pfad                 | Beschreibung                                                     |
|---------|----------------------|------------------------------------------------------------------|
| POST    | `/api/auth/register` | Konto anlegen: `{"email": "...", "password": "..."}` (mind. 8 Zeichen), liefert ein Token |
| POST    | `/api/auth/login`    | Anmelden, gleicher Body, liefert ein Token                       |
| GET     | `/api/auth/me`       | Angemeldeter Nutzer (`id`, `email`)                              |

Antwort von Registrierung und Login:

```json
{"token": "eyJhbGciOi...", "tokenType": "Bearer", "expiresAt": "2027-01-04T17:00:00Z"}
```

Neue Konten bekommen automatisch die Standardkategorien. Ein Token ist 30 Tage gültig.

### Kategorien und Ausgaben

| Methode | Pfad                   | Beschreibung                                        |
|---------|------------------------|-----------------------------------------------------|
| GET     | `/api/categories`      | Alle Kategorien                                     |
| GET     | `/api/categories/{id}` | Eine Kategorie                                      |
| POST    | `/api/categories`      | Anlegen: `{"name": "Sport", "color": "#dc2626", "icon": "dumbbell"}` (Farbe und Icon optional) |
| PUT     | `/api/categories/{id}` | Ändern, gleicher Body (ohne Farbe/Icon bleiben diese unverändert) |
| DELETE  | `/api/categories/{id}` | Löschen (409, wenn noch Ausgaben darauf verweisen)  |
| GET     | `/api/expenses`        | Ausgaben, neueste zuerst. Optional gefiltert: `?month=2026-12&categoryId=3` |
| GET     | `/api/expenses/{id}`   | Eine Ausgabe                                        |
| POST    | `/api/expenses`        | Anlegen (siehe Beispiel)                            |
| PUT     | `/api/expenses/{id}`   | Ändern (gleicher Body wie beim Anlegen)             |
| DELETE  | `/api/expenses/{id}`   | Löschen                                             |

Beispiel für eine Ausgabe (`note` ist optional):

```json
{"amountCents": 1299, "description": "Rewe", "categoryId": 1, "date": "2026-12-05", "note": "Wocheneinkauf"}
```

### Auswertungen

| Methode | Pfad                              | Beschreibung                                                   |
|---------|-----------------------------------|----------------------------------------------------------------|
| GET     | `/api/stats/month?month=2026-12`  | Summe des Monats, Summe des Vormonats, Summen pro Kategorie (größte zuerst) |
| GET     | `/api/stats/year?year=2026`       | Summe des Jahres, Summen pro Monat (12 Werte, Index 0 = Januar) und pro Kategorie und Monat |

### Import

Die CSV-Datei wird im Browser gelesen (Sparkasse „CSV-CAMT“, PayPal-Aktivitätsdownload), an das Backend gehen nur die erkannten Ausgaben.

| Methode | Pfad                  | Beschreibung                                                                |
|---------|-----------------------|-----------------------------------------------------------------------------|
| POST    | `/api/import/preview` | Prüft Buchungen (`key`, `date`, `amountCents`, `payee`, `viaPaypal`): schon importiert, vermutlich doppelte PayPal-Zahlung, Vorschlag für Beschreibung und Kategorie. Speichert nichts |
| POST    | `/api/import`         | Speichert Buchungen als Ausgaben (zusätzlich `description`, `categoryId`, `note`). Bereits importierte Kennungen werden übersprungen |

Fehler kommen als Problem Details (`status`, `detail`, bei Validierungsfehlern zusätzlich `errors` pro Feld).

## Konfiguration

| Variable       | Standard                        | Bedeutung                                                |
|----------------|---------------------------------|----------------------------------------------------------|
| `DB_URL`       | `jdbc:postgresql://localhost:5432/ausgabenrechner` | Datenbank                              |
| `DB_USER`      | `ausgabenrechner`               |                                                          |
| `DB_PASSWORD`  | `ausgabenrechner`               |                                                          |
| `JWT_SECRET`   | lokaler Entwicklungsschlüssel   | Schlüssel für die Tokens, mind. 32 Zeichen. **Auf dem Server unbedingt setzen.** |
| `JWT_VALIDITY` | `30d`                           | Gültigkeit eines Tokens                                  |
