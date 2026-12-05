# ausgabenrechner
Einfacher Ausgabenrechner für den privaten Nutzen

## Lokal starten

Voraussetzungen: Java 21, Docker

```bash
docker compose up -d          # PostgreSQL starten
cd backend && ./mvnw spring-boot:run
```

Tests (brauchen Docker für Testcontainers):

```bash
cd backend && ./mvnw verify
```

## API (Stand Etappe 1)

Bis zum Login (Etappe 2) ist die API ohne Anmeldung erreichbar, alle Daten gehören einem Standardnutzer.
Beträge werden immer in Cent übergeben (`1299` = 12,99 €).

| Methode | Pfad                   | Beschreibung                                        |
|---------|------------------------|-----------------------------------------------------|
| GET     | `/api/categories`      | Alle Kategorien                                     |
| GET     | `/api/categories/{id}` | Eine Kategorie                                      |
| POST    | `/api/categories`      | Anlegen: `{"name": "Hobby"}`                        |
| PUT     | `/api/categories/{id}` | Umbenennen: `{"name": "Freizeit"}`                  |
| DELETE  | `/api/categories/{id}` | Löschen (409, wenn noch Ausgaben darauf verweisen)  |
| GET     | `/api/expenses`        | Alle Ausgaben, neueste zuerst                       |
| GET     | `/api/expenses/{id}`   | Eine Ausgabe                                        |
| POST    | `/api/expenses`        | Anlegen (siehe Beispiel)                            |
| PUT     | `/api/expenses/{id}`   | Ändern (gleicher Body wie beim Anlegen)             |
| DELETE  | `/api/expenses/{id}`   | Löschen                                             |

Beispiel für eine Ausgabe (`note` ist optional):

```json
{"amountCents": 1299, "categoryId": 1, "date": "2026-12-05", "note": "Wocheneinkauf"}
```

Fehler kommen als Problem Details (`status`, `detail`, bei Validierungsfehlern zusätzlich `errors` pro Feld).
