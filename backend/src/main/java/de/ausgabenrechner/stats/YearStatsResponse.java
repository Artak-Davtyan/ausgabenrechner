package de.ausgabenrechner.stats;

import java.util.List;

/**
 * Auswertung eines Kalenderjahres.
 *
 * @param monthlyTotalCents Summen pro Monat, Index 0 = Januar (immer 12 Einträge)
 * @param categories        Kategorien mit Ausgaben in diesem Jahr, größte Summe zuerst
 */
public record YearStatsResponse(int year,
                                long totalCents,
                                List<Long> monthlyTotalCents,
                                List<Category> categories) {

    /**
     * @param monthlyCents Summen dieser Kategorie pro Monat, Index 0 = Januar (immer 12 Einträge)
     */
    public record Category(Long categoryId,
                           String name,
                           String color,
                           String icon,
                           long totalCents,
                           List<Long> monthlyCents) {
    }
}
