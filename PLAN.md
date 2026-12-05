# Plan

## Etappe 0: Setup
- [x] Spring-Boot-Projekt in `backend/` (Web, JPA, Security, Validation, PostgreSQL, Flyway)
- [x] `docker-compose.yml` mit PostgreSQL
- [x] GitHub Actions: Build und Tests bei jedem Push
- [x] `.gitignore`
- **Fertig, wenn:** `docker compose up` die DB startet, das Backend sich verbindet und die CI grün ist

## Etappe 1: Datenmodell und Backend-Grundgerüst
- [ ] Entities: `User`, `Category`, `Expense` (Betrag in Cent, Datum, Kategorie, Notiz), `RecurringExpense`
- [ ] Flyway-Migrationen, Standardkategorien als Seed (Lebensmittel, Abos, Takeout, Entertainment, Wohnen, Mobilität, Sonstiges)
- [ ] REST-CRUD für Ausgaben und Kategorien mit Validierung
- [ ] Tests (JUnit/Mockito, Testcontainers)
- **Fertig, wenn:** Ausgaben per Postman angelegt, geändert, gelöscht und abgefragt werden können

## Etappe 2: Login
- [ ] Registrierung und Login mit Spring Security und JWT
- [ ] Daten pro Nutzer getrennt
- **Fertig, wenn:** Endpunkte ohne Token gesperrt sind und Nutzer A keine Daten von Nutzer B sieht

## Etappe 3: Frontend-Grundgerüst
- [ ] Vite + React + TypeScript, Tailwind, shadcn/ui
- [ ] Routing, API-Client mit TanStack Query, Token-Handling
- [ ] Login-Seite, mobile-first Layout (Übersicht, Ausgaben, Statistik, Einstellungen)
- **Fertig, wenn:** man sich im Browser einloggen kann und die leere App sieht

## Etappe 4: Ausgaben erfassen
- [ ] Schnelleingabe: Betrag, Kategorie per Klick, Datum (Standard heute), optional Notiz
- [ ] Liste mit Filter nach Monat und Kategorie, Bearbeiten, Löschen
- [ ] Kategorien verwalten (Name, Farbe, Icon)
- **Fertig, wenn:** eine Ausgabe in unter 10 Sekunden eingetragen ist

## Etappe 5: Auswertungen
- [ ] Backend: Summen pro Kategorie und Monat bzw. Jahr
- [ ] Monatsansicht: Donut nach Kategorie, Gesamtsumme, Vergleich zum Vormonat
- [ ] Jahresansicht: gestapelte Balken pro Monat, Linie pro Kategorie
- **Fertig, wenn:** man auf einen Blick sieht, wohin das Geld gegangen ist

## Etappe 6: Live gehen (MVP)
- [ ] PWA: Manifest, Icons, Service Worker
- [ ] Deployment auf VPS mit Docker Compose + Caddy (HTTPS)
- [ ] Tägliches Backup per `pg_dump`
- **Fertig, wenn:** die App auf Handy, Tablet und Desktop installiert ist und überall dieselben Daten zeigt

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
- [ ] CSV-Import und -Export
- [ ] Auto-Kategorisierung (erst Regeln, später LLM)
- [ ] Dark Mode, Offline-Eingabe mit Sync
