package de.ausgabenrechner.common;

/** Fachlich ungültige Anfrage (HTTP 400). */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
