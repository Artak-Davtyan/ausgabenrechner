# API und Konfiguration

## Endpunkte

So funktioniert die Anmeldung: Registrierung und Login sind offen, man schickt E-Mail und Passwort
und bekommt ein Token zurück. Alle anderen Endpunkte brauchen dieses Token im Header
`Authorization: Bearer <token>`, ohne gültiges Token antwortet die API mit 401.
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
| DELETE  | `/api/expenses`        | Alle eigenen Ausgaben löschen, liefert `{"deleted": 12}`. Kategorien bleiben |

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

## Hinweise

- Beträge werden immer in Cent als Ganzzahl gespeichert, nie als Kommazahl.
- Änderungen an der Datenbank nur über Flyway-Migrationen in `backend/src/main/resources/db/migration/`.
- CSV-Dateien werden im Browser gelesen, ans Backend gehen nur die erkannten Ausgaben.
- Vor dem Betrieb auf einem Server `JWT_SECRET` und das Datenbank-Passwort ändern.
