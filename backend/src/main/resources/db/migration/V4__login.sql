-- Mit dem Login (Etappe 2) wird der Platzhalter-Nutzer aus V3 nicht mehr gebraucht.
-- Seine Kategorien und Ausgaben werden per ON DELETE CASCADE mit entfernt.
DELETE FROM users WHERE email = 'standard@ausgabenrechner.local';

-- Ab jetzt braucht jeder Nutzer ein Passwort.
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
