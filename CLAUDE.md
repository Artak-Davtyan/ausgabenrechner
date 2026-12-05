# Ausgabenrechner

Webanwendung zum Erfassen und Auswerten privater Ausgaben. Läuft als PWA auf Desktop, Handy und Tablet, alle Daten liegen zentral in PostgreSQL.

## Stack
- Backend: Java 21, Spring Boot (Web, Data JPA, Security, Validation), Maven, Flyway, PostgreSQL
- Frontend: React + TypeScript + Vite, Tailwind CSS, shadcn/ui, TanStack Query, Recharts, vite-plugin-pwa
- Infrastruktur: Docker Compose (lokal und auf dem Server), Caddy als Reverse Proxy, GitHub Actions als CI

## Struktur
- `backend/`: Spring-Boot-Anwendung
- `frontend/`: React-App
- `docker-compose.yml`: PostgreSQL für die lokale Entwicklung
- `PLAN.md`: Etappenplan mit Checkboxen

## Regeln
- Beträge immer als Cent (`long`) speichern, nie als `double`
- DB-Änderungen nur über Flyway-Migrationen
- Jeder Nutzer sieht nur seine eigenen Daten
- Neue Backend-Logik bekommt Tests (JUnit/Mockito, Repositories mit Testcontainers)
- UI: minimalistisch, mobile first, Eingabe einer Ausgabe in unter 10 Sekunden
- Nur die aktuelle Etappe umsetzen, keine Features aus späteren Etappen vorziehen
- Am Ende einer Etappe: Tests laufen lassen, in `PLAN.md` abhaken, "Aktuelle Etappe" unten aktualisieren

## Aktuelle Etappe
Etappe 1: Datenmodell und Backend-Grundgerüst
