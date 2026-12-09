# Plan

## Etappe 0: Setup
- [x] Spring-Boot-Projekt in `backend/` (Web, JPA, Security, Validation, PostgreSQL, Flyway)
- [x] `docker-compose.yml` mit PostgreSQL
- [x] GitHub Actions: Build und Tests bei jedem Push
- [x] `.gitignore`
- **Fertig, wenn:** `docker compose up` die DB startet, das Backend sich verbindet und die CI grün ist

## Etappe 1: Datenmodell und Backend-Grundgerüst
- [x] Entities: `User`, `Category`, `Expense` (Betrag in Cent, Datum, Kategorie, Notiz), `RecurringExpense`
- [x] Flyway-Migrationen, Standardkategorien als Seed (Lebensmittel, Abos, Takeout, Entertainment, Wohnen, Mobilität, Sonstiges)
- [x] REST-CRUD für Ausgaben und Kategorien mit Validierung
- [x] Tests (JUnit/Mockito, Testcontainers)
- **Fertig, wenn:** Ausgaben per Postman angelegt, geändert, gelöscht und abgefragt werden können

## Etappe 2: Login
- [x] Registrierung und Login mit Spring Security und JWT
- [x] Daten pro Nutzer getrennt
- **Fertig, wenn:** Endpunkte ohne Token gesperrt sind und Nutzer A keine Daten von Nutzer B sieht

## Etappe 3: Frontend-Grundgerüst
- [x] Vite + React + TypeScript, Tailwind, shadcn/ui
- [x] Routing, API-Client mit TanStack Query, Token-Handling
- [x] Login-Seite, mobile-first Layout (Übersicht, Ausgaben, Statistik, Einstellungen)
- **Fertig, wenn:** man sich im Browser einloggen kann und die leere App sieht

## Etappe 4: Ausgaben erfassen
- [x] Schnelleingabe: Betrag, Kategorie per Klick, Datum (Standard heute), optional Notiz
- [x] Liste mit Filter nach Monat und Kategorie, Bearbeiten, Löschen
- [x] Kategorien verwalten (Name, Farbe, Icon)
- **Fertig, wenn:** eine Ausgabe in unter 10 Sekunden eingetragen ist

## Etappe 5: Auswertungen
- [x] Backend: Summen pro Kategorie und Monat bzw. Jahr
- [x] Monatsansicht: Donut nach Kategorie, Gesamtsumme, Vergleich zum Vormonat
- [x] Jahresansicht: gestapelte Balken pro Monat, Linie pro Kategorie
- **Fertig, wenn:** man auf einen Blick sieht, wohin das Geld gegangen ist

## Etappe 6: CSV-Import (Bank und PayPal)
- [x] Format automatisch erkennen: Sparkasse „CSV-CAMT“ und PayPal-Aktivitätsdownload
- [x] Deutsche Formate verstehen (`;`, `-12,99`, `09.12.26`, Windows-Zeichensatz), Gutschriften, vorgemerkte und PayPal-interne Buchungen überspringen
- [x] Vorschau vor dem Import: Beschreibung und Kategorie pro Empfänger anpassen, Zeilen abwählbar, Sammelzuweisung
- [x] Beschreibung und Kategorie pro Empfänger für den nächsten Import merken
- [x] Doppelte Einträge erkennen, damit ein Export mehrfach importiert werden kann
- [x] Bargeld (Geldautomat und an der Kasse) als eigene Ausgabe in der neuen Standardkategorie „Bargeld“
- [x] PayPal-Zahlungen nicht doppelt zählen, wenn sie auch im Bank-Export auftauchen (gleicher Betrag, bis 7 Tage Abstand)
- **Fertig, wenn:** ein Kontoauszug-Export in unter einer Minute ohne doppelte Einträge übernommen ist

## Etappe 7: Ausreißer
- [ ] Median pro Kategorie über die letzten 6–12 Monate
- [ ] Markierung ab ±30 % Abweichung, aktiv erst ab 3 Monaten Daten
- [ ] UI-Hinweise und Band im Liniendiagramm
- [ ] Unit-Tests mit konstruierten Daten
- **Fertig, wenn:** ein bewusst ungewöhnlicher Testmonat korrekt markiert wird

## Etappe 8: Abos und wiederkehrende Ausgaben
- [ ] Abo mit Betrag, Intervall, Startdatum; `@Scheduled`-Job bucht automatisch
- [ ] Abo-Übersicht mit Kosten pro Monat und Jahr
- **Fertig, wenn:** Abos automatisch in der Monatsübersicht auftauchen

## Etappe 9: Extras
- [ ] Budgets pro Kategorie
- [ ] CSV-Export
- [ ] Auto-Kategorisierung (erst Regeln, später LLM)
- [ ] Dark Mode, Offline-Eingabe mit Sync

## Später (nach der Prototyp-Phase)
Die App bleibt vorerst ein lokaler Prototyp, der sich mit `start.cmd` starten und mit `stop.cmd` beenden lässt.
Diese Punkte sind bewusst verschoben:
- [ ] PWA: Manifest, Icons, Service Worker
- [ ] Hosting mit HTTPS: Raspberry Pi zuhause (Zugriff über Tailscale) oder VPS mit Caddy
- [ ] Tägliches Backup per `pg_dump`, eine Kopie außerhalb des Servers, Wiederherstellung getestet
- [ ] Excel-Import (.xlsx), baut auf dem CSV-Import auf
- [ ] Weitere Banken: freie Zuordnung der Spalten für unbekannte CSV-Formate
- [ ] PDF-Import (Kontoauszüge, Kassenbons), voraussichtlich per KI-Auswertung
- **Fertig, wenn:** die App auf Handy, Tablet und Desktop installiert ist und überall dieselben Daten zeigt

## Zum Projektende
- [ ] Testdaten entfernen: `testdaten.cmd --loeschen`, danach `testdaten.cmd` und `scripts/testdaten.mjs` löschen
