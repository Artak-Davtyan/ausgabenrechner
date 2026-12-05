package de.ausgabenrechner.expense;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * @param amountCents Betrag in Cent, z. B. 1299 für 12,99 €
 */
public record ExpenseRequest(
        @NotNull(message = "Betrag fehlt")
        @Positive(message = "Betrag muss größer als 0 sein")
        Long amountCents,

        @NotBlank(message = "Beschreibung fehlt")
        @Size(max = 100, message = "Beschreibung darf höchstens 100 Zeichen lang sein")
        String description,

        @NotNull(message = "Kategorie fehlt")
        Long categoryId,

        @NotNull(message = "Datum fehlt")
        LocalDate date,

        @Size(max = 500, message = "Notiz darf höchstens 500 Zeichen lang sein")
        String note) {
}
