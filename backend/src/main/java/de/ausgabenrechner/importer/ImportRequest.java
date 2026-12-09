package de.ausgabenrechner.importer;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/** Ausgewählte Buchungen, die als Ausgaben gespeichert werden. */
public record ImportRequest(
        @NotEmpty @Size(max = ImportService.MAX_ROWS, message = "Höchstens " + ImportService.MAX_ROWS + " Buchungen pro Import")
        @Valid List<Row> rows) {

    public record Row(
            @NotBlank @Size(max = 64) String key,
            @NotNull LocalDate date,
            @Positive long amountCents,
            @NotBlank(message = "Beschreibung fehlt") @Size(max = 100) String description,
            @NotBlank @Size(max = 100) String payee,
            @NotNull(message = "Kategorie fehlt") Long categoryId,
            @Size(max = 500) String note,
            boolean viaPaypal) {
    }
}
