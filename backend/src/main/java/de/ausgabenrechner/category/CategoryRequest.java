package de.ausgabenrechner.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank(message = "Name darf nicht leer sein")
        @Size(max = 50, message = "Name darf höchstens 50 Zeichen lang sein")
        String name) {
}
