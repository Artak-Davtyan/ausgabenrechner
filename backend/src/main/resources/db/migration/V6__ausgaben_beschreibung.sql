-- Ausgaben bekommen eine Pflicht-Beschreibung (z. B. "Rewe", "Netflix", "Miete").
-- Bisherige Einträge waren nur Testdaten und werden auf Wunsch gelöscht.
DELETE FROM expenses;

ALTER TABLE expenses ADD COLUMN description VARCHAR(100) NOT NULL;
