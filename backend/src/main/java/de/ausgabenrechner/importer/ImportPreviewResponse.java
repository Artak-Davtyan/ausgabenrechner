package de.ausgabenrechner.importer;

import java.time.LocalDate;
import java.util.List;

public record ImportPreviewResponse(List<Row> rows) {

    public enum Duplicate {
        /** Genau diese Buchung wurde schon importiert */
        IMPORTED,
        /** Dieselbe PayPal-Zahlung ist vermutlich schon aus dem anderen Export (Bank bzw. PayPal) vorhanden */
        PAYPAL
    }

    /** Die vorhandene Ausgabe, die vermutlich dieselbe Zahlung ist */
    public record Match(Long expenseId, String description, LocalDate date) {
    }

    /**
     * @param duplicate   null, wenn die Buchung neu ist
     * @param match       bei PAYPAL die passende vorhandene Ausgabe
     * @param description gelernte Beschreibung für diesen Zahlungsempfänger, sonst null
     * @param categoryId  vorgeschlagene Kategorie, null wenn unbekannt
     */
    public record Row(String key, Duplicate duplicate, Match match, String description, Long categoryId) {
    }
}
