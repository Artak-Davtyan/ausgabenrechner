package de.ausgabenrechner.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * @param color optional, Hex-Farbe wie "#16a34a"; ohne Angabe Standardfarbe bzw. unverändert
 * @param icon  optional, Icon-Name wie "shopping-cart"; ohne Angabe Standard-Icon bzw. unverändert
 */
public record CategoryRequest(
        @NotBlank(message = "Name darf nicht leer sein")
        @Size(max = 50, message = "Name darf höchstens 50 Zeichen lang sein")
        String name,

        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Farbe muss ein Hex-Wert wie #16a34a sein")
        String color,

        @Pattern(regexp = "^[a-z0-9-]{1,30}$", message = "Ungültiger Icon-Name")
        String icon) {

    public CategoryRequest(String name) {
        this(name, null, null);
    }
}
