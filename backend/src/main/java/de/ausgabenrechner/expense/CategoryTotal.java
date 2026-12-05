package de.ausgabenrechner.expense;

/** Summe der Ausgaben einer Kategorie in einem Zeitraum. */
public record CategoryTotal(Long categoryId, Long totalCents, Long count) {
}
