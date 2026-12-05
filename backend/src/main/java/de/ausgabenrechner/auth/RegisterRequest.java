package de.ausgabenrechner.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "E-Mail fehlt")
        @Email(message = "Keine gültige E-Mail-Adresse")
        @Size(max = 255, message = "E-Mail darf höchstens 255 Zeichen lang sein")
        String email,

        @NotBlank(message = "Passwort fehlt")
        @Size(min = 8, max = 72, message = "Passwort muss 8 bis 72 Zeichen lang sein")
        String password) {
}
