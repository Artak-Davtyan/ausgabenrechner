# Ausgabenrechner

[![CI](https://github.com/Artak-Davtyan/ausgabenrechner/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Artak-Davtyan/ausgabenrechner/actions/workflows/ci.yml)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-blue.svg)](LICENSE)

Eine private Web-App (Prototyp), um die eigenen Ausgaben im Blick zu behalten: Ausgaben schnell eintragen, Kontoauszüge importieren und sehen, wohin das Geld jeden Monat geht.

## Starten und beenden

Einmalig installieren: [Docker Desktop](https://www.docker.com/products/docker-desktop/), [Java 21](https://adoptium.net/) und [Node.js 22](https://nodejs.org/).

### Per Skript (Windows)

**Starten:** `start.cmd` doppelklicken. Nach etwa einer Minute öffnet sich die App im Browser unter http://localhost:5173. Beim ersten Mal ein Konto registrieren.

**Beenden:** `stop.cmd` doppelklicken. Die Daten bleiben gespeichert.

### Manuell (alle Systeme)

Docker Desktop muss laufen. Dann in drei Terminals im Projektordner:

```bash
docker compose up -d
```
```bash
cd backend && ./mvnw spring-boot:run
```
```bash
cd frontend && npm install && npm run dev
```

Der erste Befehl startet die Datenbank, der zweite das Backend, der dritte das Frontend. Danach die App unter http://localhost:5173 öffnen.

**Beenden:** Backend und Frontend mit `Strg+C` stoppen, dann `docker compose stop` für die Datenbank.

### Testdaten

Bei laufender App `testdaten.cmd` doppelklicken (oder `node scripts/testdaten.mjs`). Das legt ein Testkonto mit erfundenen Ausgaben für 2025 an. Anmelden mit `test@ausgabenrechner.local` und dem Passwort `testdaten123`.

## Technik

- **Frontend:** React, TypeScript, Tailwind CSS
- **Backend:** Java 21, Spring Boot, REST-API
- **Datenbank:** PostgreSQL in Docker
- **Tests:** JUnit und Vitest, automatisch bei jedem Push über GitHub Actions

Die Schnittstelle ist in [docs/API.md](docs/API.md) beschrieben, der Plan mit allen Etappen in `PLAN.md`.

## Funktionen

**Konto anlegen und anmelden:** Mit E-Mail und Passwort. Jeder sieht nur seine eigenen Ausgaben.

**Ausgaben eintragen:** Über den Plus-Knopf Betrag eingeben, Kategorie antippen, speichern. Beschreibung, Datum und Notiz sind optional.

**Ausgaben durchsehen:** Alle Ausgaben eines Monats als Liste, filterbar nach Kategorie. Jeder Eintrag lässt sich bearbeiten oder löschen.

**Monat ansehen:** Wie viel diesen Monat ausgegeben wurde, ob mehr oder weniger als im Vormonat, und welche Kategorie wie viel ausmacht.

**Jahr ansehen:** Die Ausgaben aller Monate im Vergleich und der Verlauf jeder Kategorie übers Jahr. Ein Klick auf einen Monat öffnet ihn.

**Kontoauszüge importieren:** Den CSV-Export von Sparkasse oder PayPal hochladen, in der Vorschau Beschreibung und Kategorie anpassen und übernehmen. Die App merkt sich die Kategorie pro Empfänger, überspringt bereits importierte Buchungen und zählt PayPal-Zahlungen nicht doppelt.

**Kategorien verwalten:** In den Einstellungen eigene Kategorien anlegen, umbenennen und mit Farbe und Symbol versehen.

**Daten löschen:** In den Einstellungen lassen sich alle eigenen Ausgaben auf einmal löschen, z. B. um einen Import neu zu beginnen.

<table>
  <tr>
    <td><img src="docs/screenshots/erfassen.png" width="220" alt="Ausgabe eintragen"></td>
    <td><img src="docs/screenshots/uebersicht.png" width="220" alt="Monat ansehen"></td>
    <td><img src="docs/screenshots/import.png" width="220" alt="Kontoauszug importieren"></td>
  </tr>
  <tr>
    <td align="center">Ausgabe eintragen</td>
    <td align="center">Monat ansehen</td>
    <td align="center">Kontoauszug importieren</td>
  </tr>
</table>

<img src="docs/screenshots/statistik.png" width="680" alt="Jahr ansehen am Desktop">

## Lizenz

[MIT](LICENSE)
