# Ausgabenrechner

Eine private Web-App, um die eigenen Ausgaben im Blick zu behalten.

Ausgaben lassen sich in wenigen Sekunden eintragen und nach Kategorien sortieren. Monats- und Jahresübersichten zeigen, wohin das Geld geht. Kontoauszüge von Sparkasse und PayPal können direkt als CSV-Datei importiert werden.

Die App ist ein Prototyp und läuft lokal auf dem eigenen Rechner.

## Technik

- **Frontend:** React mit TypeScript, Tailwind CSS, Recharts für die Diagramme
- **Backend:** Java 21 mit Spring Boot, REST-API mit Login per Token
- **Datenbank:** PostgreSQL, läuft in Docker

Der Browser spricht nur mit dem Backend, das Backend als Einziges mit der Datenbank.

## Starten und beenden

Einmalig installieren: [Docker Desktop](https://www.docker.com/products/docker-desktop/), [Java 21](https://adoptium.net/) und [Node.js 22](https://nodejs.org/).

**Starten:** `start.cmd` doppelklicken. Nach etwa einer Minute öffnet sich die App im Browser unter http://localhost:5173. Beim ersten Mal ein Konto registrieren.

**Beenden:** `stop.cmd` doppelklicken. Die Daten bleiben gespeichert.

**Zum Ausprobieren:** Bei laufender App `testdaten.cmd` doppelklicken. Das legt ein Testkonto mit erfundenen Ausgaben für 2025 an. Anmelden mit `test@ausgabenrechner.local` und dem Passwort `testdaten123`.

## Funktionen

**Ausgaben erfassen:** Über den Plus-Knopf Betrag eingeben, Kategorie antippen, speichern. Datum und Notiz sind optional.

**Übersicht:** Der Monat auf einen Blick, mit Vergleich zum Vormonat und Aufteilung nach Kategorien.

**Statistik:** Das ganze Jahr nach Monaten und Kategorien. Ein Klick auf einen Monat öffnet ihn in der Übersicht.

**Import:** Kontoauszug von Sparkasse oder PayPal als CSV hochladen, in der Vorschau prüfen und übernehmen. Die App merkt sich die Kategorie pro Empfänger, erkennt bereits importierte Buchungen und zählt PayPal-Zahlungen nicht doppelt.

**Kategorien:** In den Einstellungen anlegen, umbenennen und mit Farbe und Symbol versehen.

<table>
  <tr>
    <td><img src="docs/screenshots/erfassen.png" width="220" alt="Ausgabe erfassen"></td>
    <td><img src="docs/screenshots/uebersicht.png" width="220" alt="Monatsübersicht"></td>
    <td><img src="docs/screenshots/import.png" width="220" alt="CSV-Import"></td>
  </tr>
  <tr>
    <td align="center">Erfassen</td>
    <td align="center">Übersicht</td>
    <td align="center">Import</td>
  </tr>
</table>

<img src="docs/screenshots/statistik.png" width="680" alt="Jahresstatistik am Desktop">

## Für Entwickler

**Aufbau:** `backend/` (Spring Boot), `frontend/` (React), `docker-compose.yml` (Datenbank). Der Plan mit allen Etappen steht in `PLAN.md`, offene Aufgaben in den [Issues](https://github.com/Artak-Davtyan/ausgabenrechner/issues).

**Ohne die Skripte starten** (z. B. unter macOS oder Linux), in drei Terminals:

```bash
docker compose up -d
cd backend && ./mvnw spring-boot:run
cd frontend && npm install && npm run dev
```

**Tests:** `cd backend && ./mvnw verify` (braucht Docker) und `cd frontend && npm test`. Die GitHub-Actions-CI führt beide bei jedem Push aus.

**Daten und Sicherheit:**
- Jeder Nutzer sieht nur seine eigenen Daten. Passwörter werden gehasht gespeichert, die Anmeldung läuft über ein Token (30 Tage gültig).
- Beträge werden immer in Cent als Ganzzahl gespeichert, nie als Kommazahl.
- Änderungen an der Datenbank nur über Flyway-Migrationen in `backend/src/main/resources/db/migration/`.
- CSV-Dateien werden im Browser gelesen. Ans Backend gehen nur die erkannten Ausgaben, nicht die ganze Datei.

**Vor dem Betrieb auf einem Server:** `JWT_SECRET` setzen und das Datenbank-Passwort ändern. Die Standardwerte sind nur für die lokale Entwicklung gedacht. Hosting, HTTPS und Backups sind noch nicht umgesetzt (siehe Issues).

Alle Endpunkte und Einstellungen stehen in [docs/API.md](docs/API.md).
