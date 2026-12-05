package de.ausgabenrechner.common;

/** Konflikt mit dem aktuellen Datenstand (HTTP 409). */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
