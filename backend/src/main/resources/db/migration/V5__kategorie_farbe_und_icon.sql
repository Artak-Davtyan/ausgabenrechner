ALTER TABLE categories
    ADD COLUMN color VARCHAR(7)  NOT NULL DEFAULT '#64748b',
    ADD COLUMN icon  VARCHAR(30) NOT NULL DEFAULT 'tag';

ALTER TABLE categories
    ADD CONSTRAINT ck_categories_color CHECK (color ~ '^#[0-9a-f]{6}$');

-- Standardkategorien bestehender Nutzer bekommen passende Farben und Icons
UPDATE categories SET color = '#16a34a', icon = 'shopping-cart'  WHERE name = 'Lebensmittel';
UPDATE categories SET color = '#7c3aed', icon = 'repeat'         WHERE name = 'Abos';
UPDATE categories SET color = '#ea580c', icon = 'utensils'       WHERE name = 'Takeout';
UPDATE categories SET color = '#db2777', icon = 'film'           WHERE name = 'Entertainment';
UPDATE categories SET color = '#2563eb', icon = 'house'          WHERE name = 'Wohnen';
UPDATE categories SET color = '#0891b2', icon = 'car'            WHERE name = 'Mobilität';
UPDATE categories SET color = '#64748b', icon = 'circle-ellipsis' WHERE name = 'Sonstiges';
