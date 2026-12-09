package de.ausgabenrechner.importer;

/**
 * @param imported neu gespeicherte Ausgaben
 * @param skipped  übersprungene Buchungen, weil sie schon importiert waren
 */
public record ImportResponse(int imported, int skipped) {
}
