-- Platzhalter-Nutzer, solange es noch keinen Login gibt (Etappe 2).
-- Ohne Passwort-Hash ist mit diesem Konto keine Anmeldung möglich.
INSERT INTO users (email) VALUES ('standard@ausgabenrechner.local');

INSERT INTO categories (user_id, name)
SELECT u.id, c.name
FROM users u
CROSS JOIN (VALUES
    ('Lebensmittel'),
    ('Abos'),
    ('Takeout'),
    ('Entertainment'),
    ('Wohnen'),
    ('Mobilität'),
    ('Sonstiges')
) AS c(name)
WHERE u.email = 'standard@ausgabenrechner.local';
