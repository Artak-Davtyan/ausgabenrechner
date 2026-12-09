package de.ausgabenrechner.importer;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/** Im Browser aus einer CSV-Datei gelesene Buchungen, die vor dem Import geprüft werden sollen. */
public record ImportPreviewRequest(
        @NotEmpty @Size(max = ImportService.MAX_ROWS, message = "Höchstens " + ImportService.MAX_ROWS + " Buchungen pro Import")
        @Valid List<Row> rows) {

    /**
     * @param key       eindeutige Kennung der Buchung, z. B. "paypal:3TH33957G7308033T"
     * @param payee     erkannter Zahlungsempfänger, z. B. "Rewe"
     * @param viaPaypal über PayPal bezahlt
     */
    public record Row(
            @NotBlank @Size(max = 64) String key,
            @NotNull LocalDate date,
            @Positive long amountCents,
            @NotBlank @Size(max = 100) String payee,
            boolean viaPaypal) {
    }
}
