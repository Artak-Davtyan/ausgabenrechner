-- Herkunft importierter Ausgaben (CSV-Import):
-- import_key erkennt bereits importierte Buchungen, import_payee merkt sich Beschreibung und Kategorie
-- pro Zahlungsempfänger, via_paypal hilft, dieselbe PayPal-Zahlung aus Bank- und PayPal-Export zu erkennen.
ALTER TABLE expenses ADD COLUMN import_key VARCHAR(64);
ALTER TABLE expenses ADD COLUMN import_payee VARCHAR(100);
ALTER TABLE expenses ADD COLUMN via_paypal BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX ux_expenses_user_import_key ON expenses (user_id, import_key) WHERE import_key IS NOT NULL;
CREATE INDEX ix_expenses_user_import_payee ON expenses (user_id, lower(import_payee)) WHERE import_payee IS NOT NULL;
