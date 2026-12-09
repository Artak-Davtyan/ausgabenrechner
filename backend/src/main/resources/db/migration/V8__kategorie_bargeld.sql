-- Neue Standardkategorie für abgehobenes Bargeld (CSV-Import), auch für bestehende Nutzer
INSERT INTO categories (user_id, name, color, icon)
SELECT u.id, 'Bargeld', '#ca8a04', 'banknote'
FROM users u
WHERE NOT EXISTS (
    SELECT 1 FROM categories c WHERE c.user_id = u.id AND lower(c.name) = 'bargeld'
);
