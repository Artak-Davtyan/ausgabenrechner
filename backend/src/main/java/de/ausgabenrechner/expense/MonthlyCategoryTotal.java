package de.ausgabenrechner.expense;

/** Summe der Ausgaben einer Kategorie in einem Monat (1 = Januar). */
public record MonthlyCategoryTotal(Integer month, Long categoryId, Long totalCents) {
}
