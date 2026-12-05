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

## Konfiguration

| Variable       | Standard                        | Bedeutung                                                |
|----------------|---------------------------------|----------------------------------------------------------|
| `DB_URL`       | `jdbc:postgresql://localhost:5432/ausgabenrechner` | Datenbank                              |
| `DB_USER`      | `ausgabenrechner`               |                                                          |
| `DB_PASSWORD`  | `ausgabenrechner`               |                                                          |
| `JWT_SECRET`   | lokaler Entwicklungsschlüssel   | Schlüssel für die Tokens, mind. 32 Zeichen. **Auf dem Server unbedingt setzen.** |
| `JWT_VALIDITY` | `30d`                           | Gültigkeit eines Tokens                                  |
