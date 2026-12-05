package de.ausgabenrechner.stats;

import java.util.List;

/**
 * Auswertung eines Monats.
 *
 * @param month              z. B. "2026-12"
 * @param previousTotalCents Gesamtsumme des Vormonats zum Vergleich
 * @param categories         Kategorien mit Ausgaben in diesem Monat, größte Summe zuerst
 */
public record MonthStatsResponse(String month,
                                 long totalCents,
                                 long previousTotalCents,
                                 List<Category> categories) {

    public record Category(Long categoryId,
                           String name,
                           String color,
                           String icon,
                           long totalCents,
                           long count,
                           long previousTotalCents) {
    }
}
